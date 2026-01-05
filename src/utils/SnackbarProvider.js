import React, { createContext, useContext, useRef, useState } from 'react';
import {
  Animated,
  Text,
  TouchableOpacity,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Entypo from 'react-native-vector-icons/Entypo';
import useCustomTheme from '../hooks/useCustomTheme';

const SnackbarContext = createContext(null);

export const useSnackbar = () => {
  const context = useContext(SnackbarContext);
  if (!context) {
    throw new Error('useSnackbar must be used within a SnackbarProvider');
  }
  return context;
};

export const SnackbarProvider = ({ children }) => {
  const insets = useSafeAreaInsets();
  const { colors } = useCustomTheme();

  const [isVisible, setIsVisible] = useState(false);
  const [message, setMessage] = useState('');
  const [onActionPress, setOnActionPress] = useState(null);

  const translateY = useRef(new Animated.Value(-100)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const hideTimeoutRef = useRef(null);

  const show = (msg, actionCallback = null) => {
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
    }

    setMessage(msg);
    setOnActionPress(() => actionCallback);
    setIsVisible(true);

    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        speed: 15,
        bounciness: 10,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start();

    hideTimeoutRef.current = setTimeout(hide, 3000);
  };

  const hide = () => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -100,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setIsVisible(false);
      setMessage('');
      setOnActionPress(null);
    });
  };

  return (
    <SnackbarContext.Provider value={{ show }}>
      {children}

      {isVisible && (
        <Animated.View
          style={[
            styles.container,
            {
              backgroundColor: colors.primary,
              top: insets.top + 8,
              transform: [{ translateY }],
              opacity,
            },
          ]}
        >
          <Text style={styles.messageText}>{message}</Text>

          <TouchableOpacity
            onPress={() => {
              if (onActionPress) onActionPress();
              hide();
            }}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Entypo name="cross" size={20} color="#FFF" />
          </TouchableOpacity>
        </Animated.View>
      )}
    </SnackbarContext.Provider>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 12,
    right: 12,
    padding: 16,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 6,
  },
  messageText: {
    flex: 1,
    marginRight: 12,
    fontSize: 16,
    color: '#FFF',
  },
});
