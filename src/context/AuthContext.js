// src/context/AuthContext.js
import React, { createContext, useState, useContext, useEffect } from 'react';
import Database from '../database/db';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkSession();
  }, []);

  const checkSession = async () => {
    try {
      const session = await AsyncStorage.getItem('@user_session');
      if (session) {
        const userData = JSON.parse(session);
        setUser(userData);
      }
    } catch (error) {
      console.error('Session check failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const generateUserId = () => {
    const randomNum = Math.floor(1000000000 + Math.random() * 9000000000);
    return `+0${randomNum}`;
  };

  const register = async name => {
    try {
      const userId = generateUserId();

      await Database.executeQuery(
        'INSERT INTO users (user_id, name) VALUES (?, ?)',
        [userId, name],
      );

      const userData = { userId, name };
      await AsyncStorage.setItem('@user_session', JSON.stringify(userData));
      setUser(userData);

      return { success: true, user: userData };
    } catch (error) {
      console.error('Registration failed:', error);
      throw error;
    }
  };

  const login = async userId => {
    try {
      const results = await Database.executeQuery(
        'SELECT * FROM users WHERE user_id = ?',
        [userId],
      );

      if (results.rows.length > 0) {
        const userData = {
          userId: results.rows.item(0).user_id,
          name: results.rows.item(0).name,
        };

        await AsyncStorage.setItem('@user_session', JSON.stringify(userData));
        setUser(userData);

        return { success: true, user: userData };
      } else {
        return { success: false, error: 'User not found' };
      }
    } catch (error) {
      console.error('Login failed:', error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      await AsyncStorage.removeItem('@user_session');
      setUser(null);
    } catch (error) {
      console.error('Logout failed:', error);
      throw error;
    }
  };

  const value = {
    user,
    isLoading,
    register,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
