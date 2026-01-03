// src/screens/chat/ChatScreen.js

import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
  Text,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { GiftedChat, Bubble, Send, Time } from 'react-native-gifted-chat';
import Icon from 'react-native-vector-icons/MaterialIcons';

import { useAuth } from '../../context/AuthContext';
import MessagingService from '../../services/messaging';
import WebSocketService from '../../api/websocket';

const PAGE_SIZE = 20;

const ChatScreen = () => {
  const { user } = useAuth();
  const route = useRoute();
  const navigation = useNavigation();

  const contactId = route.params?.contactId;
  const contactName = route.params?.contactName;

  const [messages, setMessages] = useState([]);
  const [page, setPage] = useState(0);
  const [hasEarlierMessages, setHasEarlierMessages] = useState(false);
  const [isLoadingEarlier, setIsLoadingEarlier] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);

  /* --------------------------------------------------
     Helpers
  -------------------------------------------------- */

  const sortMessages = msgs =>
    [...msgs].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  // 🔥 FIXED: defensive normalization
  const normalizeIncoming = signal => {
    const text = signal.content ?? signal.data?.content ?? '';

    if (!text) {
      console.warn('Dropped message with empty content', signal);
      return null;
    }

    return {
      _id:
        signal.messageId ||
        signal.localId ||
        `ws_${Date.now()}_${Math.random()}`,
      text,
      createdAt: new Date(signal.timestamp || Date.now()),
      user: {
        _id: signal.sender,
        name: signal.sender === user.userId ? 'You' : contactName,
      },
      sent: signal.sender === user.userId,
      received: signal.sender !== user.userId,
      pending: false,
    };
  };

  const formatFromDB = useCallback(
    rows =>
      rows.map(m => ({
        _id: m.local_id || m.message_id || m.id,
        text: m.content,
        createdAt: new Date(m.timestamp),
        user: {
          _id: m.sender_id,
          name: m.sender_id === user?.userId ? 'You' : contactName,
        },
        sent: m.status !== 'sending',
        received: m.status === 'read' || m.status === 'delivered',
        pending: m.status === 'sending',
      })),
    [user?.userId, contactName],
  );

  /* --------------------------------------------------
     Initial Load + Pagination
  -------------------------------------------------- */

  const loadMessages = useCallback(
    async (pageNumber = 0) => {
      if (!user || !contactId) return;

      try {
        const offset = pageNumber * PAGE_SIZE;

        const raw = await MessagingService.getMessages(
          user.userId,
          contactId,
          PAGE_SIZE,
          offset,
        );

        const formatted = formatFromDB(raw);

        setMessages(prev => {
          const map = new Map(prev.map(m => [m._id, m]));
          formatted.forEach(m => map.set(m._id, m));
          return sortMessages([...map.values()]);
        });

        setHasEarlierMessages(raw.length === PAGE_SIZE);
      } catch (e) {
        Alert.alert('Error', 'Failed to load messages');
        console.error(e);
      } finally {
        setIsLoading(false);
        setIsLoadingEarlier(false);
      }
    },
    [user, contactId, formatFromDB],
  );

  useEffect(() => {
    loadMessages(0);
    return () => WebSocketService.messageHandlers.delete('message');
  }, [loadMessages]);

  const onLoadEarlier = async () => {
    if (isLoadingEarlier || !hasEarlierMessages) return;
    setIsLoadingEarlier(true);
    const nextPage = page + 1;
    await loadMessages(nextPage);
    setPage(nextPage);
  };

  /* --------------------------------------------------
     REAL-TIME WebSocket (FIXED)
  -------------------------------------------------- */

  useEffect(() => {
    if (!user || !contactId) return;

    const handler = async signal => {
      const isForThisChat =
        (signal.sender === contactId && signal.receiver === user.userId) ||
        (signal.sender === user.userId && signal.receiver === contactId);

      if (!isForThisChat) return;

      const incoming = normalizeIncoming(signal);
      if (!incoming) return; // 🔥 CRITICAL GUARD

      // UI update FIRST (real-time)
      setMessages(prev => {
        if (prev.some(m => m._id === incoming._id)) return prev;
        return sortMessages([...prev, incoming]);
      });

      // Save to DB after UI update
      await MessagingService.saveMessage(signal);
    };

    WebSocketService.registerHandler('message', handler);
    return () => WebSocketService.messageHandlers.delete('message');
  }, [user, contactId]);

  /* --------------------------------------------------
     SEND MESSAGE (OPTIMISTIC)
  -------------------------------------------------- */

  const onSend = useCallback(
    async (newMessages = []) => {
      if (!newMessages.length || !user || !contactId) return;

      const localId = `local_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2)}`;

      const optimistic = {
        ...newMessages[0],
        _id: localId,
        local_id: localId,
        createdAt: new Date(),
        sent: false,
        received: false,
        pending: true,
      };

      setMessages(prev => sortMessages([...prev, optimistic]));
      setIsSending(true);

      try {
        await MessagingService.sendMessage(
          user.userId,
          contactId,
          optimistic.text,
        );

        WebSocketService.sendMessage(contactId, optimistic.text);

        setMessages(prev =>
          sortMessages(
            prev.map(m =>
              m._id === localId
                ? { ...m, sent: true, received: true, pending: false }
                : m,
            ),
          ),
        );
      } catch (e) {
        Alert.alert('Error', 'Message failed to send');
        setMessages(prev =>
          sortMessages(
            prev.map(m => (m._id === localId ? { ...m, pending: false } : m)),
          ),
        );
      } finally {
        setIsSending(false);
      }
    },
    [user, contactId],
  );

  /* --------------------------------------------------
     UI
  -------------------------------------------------- */

  const renderBubble = props => (
    <Bubble
      {...props}
      wrapperStyle={{
        left: { backgroundColor: '#fff', borderWidth: 1 },
        right: { backgroundColor: '#007AFF' },
      }}
    />
  );

  const renderSend = props => (
    <Send {...props} disabled={!props.text || isSending}>
      <Icon name="send" size={24} color="#007AFF" />
    </Send>
  );

  const renderTime = props => (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Time {...props} />
      {props.currentMessage.user._id === user.userId &&
        props.currentMessage.sent && (
          <Icon
            name={props.currentMessage.received ? 'done-all' : 'done'}
            size={14}
            style={{ marginLeft: 4 }}
          />
        )}
    </View>
  );

  const renderHeader = () => (
    <View style={styles.header}>
      <TouchableOpacity onPress={navigation.goBack}>
        <Icon name="arrow-back" size={24} />
      </TouchableOpacity>
      <View style={{ marginLeft: 12 }}>
        <Text style={styles.headerName}>{contactName}</Text>
        <Text style={styles.headerId}>{contactId}</Text>
      </View>
    </View>
  );

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {renderHeader()}
      <GiftedChat
        messages={messages}
        onSend={onSend}
        user={{ _id: user.userId }}
        renderBubble={renderBubble}
        renderSend={renderSend}
        renderTime={renderTime}
        loadEarlier={hasEarlierMessages}
        onLoadEarlier={onLoadEarlier}
        isLoadingEarlier={isLoadingEarlier}
        infiniteScroll
        scrollToBottom
      />
    </View>
  );
};

export default ChatScreen;

/* -------------------------------------------------- */

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    backgroundColor: '#fff',
  },
  headerName: { fontSize: 18, fontWeight: '600' },
  headerId: { fontSize: 14, color: '#6C757D' },
});
