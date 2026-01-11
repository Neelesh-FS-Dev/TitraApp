// src/components/ConnectionMonitor.js
import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import WSService from '../api/websocket';
import { useSocket } from '../context/SocketContext';

const ConnectionMonitor = () => {
  const { isConnected } = useSocket();
  const [status, setStatus] = useState({});
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      const connectionStatus = WSService.getConnectionStatus();
      setStatus(connectionStatus);
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  const reconnect = () => {
    console.log('🔄 Manual reconnect triggered');
    WSService.connect();
  };

  if (!visible) return null;

  return (
    <TouchableOpacity
      style={[
        styles.container,
        { backgroundColor: isConnected ? '#4CAF50' : '#F44336' },
      ]}
      onPress={reconnect}
      onLongPress={() => setVisible(false)}
    >
      <Text style={styles.text}>
        {isConnected ? '✅ Connected' : '❌ Disconnected'}
      </Text>
      {status.socketId && (
        <Text style={styles.smallText}>ID: {status.socketId}</Text>
      )}
      {status.transport && (
        <Text style={styles.smallText}>Via: {status.transport}</Text>
      )}
      {!isConnected && (
        <Text style={styles.reconnectText}>
          Tap to reconnect • Long press to hide
        </Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 50,
    left: 10,
    right: 10,
    padding: 10,
    borderRadius: 5,
    zIndex: 1000,
    alignItems: 'center',
  },
  text: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  smallText: {
    color: 'white',
    fontSize: 10,
    opacity: 0.8,
  },
  reconnectText: {
    color: 'white',
    fontSize: 10,
    marginTop: 4,
    fontStyle: 'italic',
  },
});

export default ConnectionMonitor;
