// src/screens/contacts/AddContactScreen.js
import React, { useState, useEffect } from 'react';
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
  ActivityIndicator,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useNavigation, useRoute } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import ContactsService from '../../services/contacts';

const AddContactScreen = () => {
  const [name, setName] = useState('');
  const [contactId, setContactId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const { user } = useAuth();
  const navigation = useNavigation();
  const route = useRoute();

  useEffect(() => {
    if (route.params?.contactId && route.params?.contactName) {
      setName(route.params.contactName);
      setContactId(route.params.contactId);
      setIsEditing(true);
    }
  }, [route.params]);

  const validateInputs = () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter contact name');
      return false;
    }

    if (!contactId.trim()) {
      Alert.alert('Error', 'Please enter User ID');
      return false;
    }

    const userIdRegex = /^\+0\d{10}$/;
    if (!userIdRegex.test(contactId)) {
      Alert.alert('Error', 'Invalid User ID format. Format: +0XXXXXXXXXX');
      return false;
    }

    if (contactId === user?.userId) {
      Alert.alert('Error', 'You cannot add yourself as a contact');
      return false;
    }

    return true;
  };

  const handleSave = async () => {
    console.log('Saving contact...', { name, contactId, user: user?.userId });

    if (!validateInputs()) return;

    setIsLoading(true);
    try {
      if (isEditing) {
        console.log('Updating contact...');
        await ContactsService.updateContact(user.userId, contactId, name);
        console.log('Contact updated successfully');
        navigation.goBack();
      } else {
        console.log('Adding contact...');
        const result = await ContactsService.addContact(
          user.userId,
          contactId,
          name,
        );
        console.log('Contact add result:', result);
        navigation.goBack();
      }
    } catch (error) {
      console.error('Error saving contact:', error);
      Alert.alert('Error', error.message || 'Failed to save contact');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.formContainer}>
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Contact Name</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter contact name"
              value={name}
              onChangeText={setName}
              editable={!isLoading}
              maxLength={50}
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>User ID</Text>
            <TextInput
              style={[styles.input, isEditing && styles.disabledInput]}
              placeholder="+0XXXXXXXXXX"
              value={contactId}
              onChangeText={setContactId}
              editable={!isEditing && !isLoading}
              keyboardType="phone-pad"
              maxLength={12}
              autoCapitalize="none"
            />
            {isEditing && (
              <Text style={styles.hint}>User ID cannot be changed</Text>
            )}
          </View>

          <TouchableOpacity
            style={[styles.saveButton, isLoading && styles.buttonDisabled]}
            onPress={handleSave}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveButtonText}>
                {isEditing ? 'Update Contact' : 'Add Contact'}
              </Text>
            )}
          </TouchableOpacity>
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
  },
  formContainer: {
    padding: 24,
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
  disabledInput: {
    backgroundColor: '#F1F3F5',
    color: '#6C757D',
  },
  hint: {
    fontSize: 14,
    color: '#6C757D',
    marginTop: 4,
    marginLeft: 4,
  },
  saveButton: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: {
    backgroundColor: '#6C757D',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
});

export default AddContactScreen;
