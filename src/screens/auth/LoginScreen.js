// src/screens/auth/LoginScreen.js
import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Text,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';

const LoginScreen = ({ navigation }) => {
  const [userId, setUserId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();

  const handleLogin = async () => {
    if (!userId.trim()) {
      Alert.alert('Error', 'Please enter your User ID');
      return;
    }

    // Validate User ID format
    const userIdRegex = /^\+0\d{10}$/;
    if (!userIdRegex.test(userId)) {
      Alert.alert('Error', 'Invalid User ID format. Format: +0XXXXXXXXXX');
      return;
    }

    setIsLoading(true);
    try {
      const result = await login(userId);
      if (result.success) {
        navigation.replace('Main');
      } else {
        Alert.alert('Login Failed', result.error || 'Invalid User ID');
      }
    } catch (error) {
      Alert.alert('Login Failed', error.message || 'Something went wrong');
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotUserId = () => {
    Alert.alert(
      'Forgot User ID',
      'If you have forgotten your User ID, you will need to register again. Your contacts and messages are stored locally on your device.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Register', onPress: () => navigation.navigate('Register') },
      ],
    );
  };
  const checkAllUsers = async () => {
    try {
      const results = await Database.executeQuery(
        'SELECT user_id, name FROM users',
      );
      console.log('All registered users:');
      for (let i = 0; i < results.rows.length; i++) {
        console.log('User:', results.rows.item(i));
      }

      Alert.alert(
        'Registered Users',
        results.rows.length > 0
          ? `Found ${results.rows.length} user(s)\n\n` +
              Array.from(
                { length: results.rows.length },
                (_, i) =>
                  `${results.rows.item(i).name}: ${
                    results.rows.item(i).user_id
                  }`,
              ).join('\n')
          : 'No users found in database',
        [{ text: 'OK' }],
      );
    } catch (error) {
      console.error('Error checking users:', error);
    }
  };
  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.formContainer}>
          <Text style={styles.header}>Welcome Back</Text>
          <Text style={styles.subHeader}>Enter your User ID to login</Text>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>User ID</Text>
            <TextInput
              style={styles.input}
              placeholder="+0XXXXXXXXXX"
              value={userId}
              onChangeText={setUserId}
              editable={!isLoading}
              keyboardType="phone-pad"
              maxLength={12}
              autoCapitalize="none"
            />
            <Text style={styles.hint}>Format: +0 followed by 10 digits</Text>
          </View>

          <TouchableOpacity
            style={[styles.button, isLoading && styles.buttonDisabled]}
            onPress={handleLogin}
            disabled={isLoading}
          >
            <Text style={styles.buttonText}>
              {isLoading ? 'Logging in...' : 'Login'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.linkButton}
            onPress={() => navigation.navigate('Register')}
            disabled={isLoading}
          >
            <Text style={styles.linkText}>Don't have an account? Register</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.forgotButton}
            onPress={handleForgotUserId}
            disabled={isLoading}
          >
            <Text style={styles.forgotText}>Forgot User ID?</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            All data is stored locally on your device
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  formContainer: {
    padding: 24,
    marginTop: 60,
  },
  header: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#212529',
    marginBottom: 8,
  },
  subHeader: {
    fontSize: 16,
    color: '#6C757D',
    marginBottom: 32,
  },
  inputContainer: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    color: '#495057',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DEE2E6',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#212529',
  },
  hint: {
    fontSize: 14,
    color: '#6C757D',
    marginTop: 4,
    marginLeft: 4,
  },
  button: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: {
    backgroundColor: '#6C757D',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  linkButton: {
    marginTop: 24,
    alignItems: 'center',
  },
  linkText: {
    color: '#007AFF',
    fontSize: 16,
  },
  forgotButton: {
    marginTop: 16,
    alignItems: 'center',
  },
  forgotText: {
    color: '#6C757D',
    fontSize: 14,
  },
  footer: {
    padding: 24,
    alignItems: 'center',
  },
  footerText: {
    color: '#6C757D',
    fontSize: 14,
    textAlign: 'center',
  },
});

export default LoginScreen;
