// src/components/ConnectionMonitor.js
import React, { useState, useEffect } from 'react';
import { Text, TouchableOpacity, StyleSheet } from 'react-native';
import socketServices from '../services/socketService';

const ConnectionMonitor = () => {
  const [isConnected, setIsConnected] = useState(socketServices.isConnected());
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const handleConnect = () => {
      console.log('ConnectionMonitor: Connected');
      setIsConnected(true);
    };

    const handleDisconnect = () => {
      console.log('ConnectionMonitor: Disconnected');
      setIsConnected(false);
    };

    // Listen for connection events
    socketServices.on('connect', handleConnect);
    socketServices.on('disconnect', handleDisconnect);

    // Check status every 3 seconds
    const interval = setInterval(() => {
      setIsConnected(socketServices.isConnected());
    }, 3000);

    return () => {
      socketServices.off('connect', handleConnect);
      socketServices.off('disconnect', handleDisconnect);
      clearInterval(interval);
    };
  }, []);

  const handleReconnect = () => {
    console.log('Manual reconnect requested');
    socketServices.forceReconnect();
  };

  if (!visible || isConnected) return null;

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={handleReconnect}
      onLongPress={() => setVisible(false)}
    >
      <Text style={styles.text}>📡 Connection lost - Tap to reconnect</Text>
      <Text style={styles.subText}>Long press to hide</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 40,
    left: 20,
    right: 20,
    backgroundColor: '#FF3B30',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  text: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  subText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 11,
    marginTop: 2,
    fontStyle: 'italic',
  },
});

export default ConnectionMonitor;