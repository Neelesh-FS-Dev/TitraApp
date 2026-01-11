import { btoa } from 'buffer';
import React, { Component } from 'react';
import { Text, TouchableOpacity, View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default class ErrorBoundary extends Component {
  state = {
    error: null,
    errorInfo: null,
  };

  sendEmail = error => {
    const emailData = {
      service_id: 'service_br2m9rc',
      template_id: 'template_8zv8rjr',
      user_id: 'F6wp8iF4flCrQuJW5',
      template_params: {
        from_name: 'Abdul Rehman Arain',
        from_email: 'a@gmail.com',
        message: error,
      },
      accessToken: '0fqYL7T9dF99-oVm9GLCd',
    };

    const base64EncodedAuth = btoa('F6wp8iF4flCrQuJW5:0fqYL7T9dF99-oVm9GLCd');

    fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Basic ' + base64EncodedAuth,
      },
      body: JSON.stringify(emailData),
    })
      .then(response => response.text())
      .then(text => {
        console.log('Response:', text);
      })
      .catch(err => {
        console.error('Failed to send email:', err);
      });
  };

  componentDidCatch(error, errorInfo) {
    console.log('Here I have caught an error', error);
    this.setState({ error, errorInfo });
    // this.sendEmail(error.toString());
  }

  resetError = () => {
    this.setState({ error: null, errorInfo: null });
  };

  shouldComponentUpdate(_, nextState) {
    return nextState.error !== this.state.error;
  }

  render() {
    if (this.state.error) {
      return (
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.header}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={this.resetError}
            >
              <Text style={styles.backText}>Back</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.container}>
            <View style={styles.card}>
              <Text style={styles.title}>Oops!</Text>

              <Text style={styles.paragraph}>
                We apologize for the inconvenience.
              </Text>

              <Text style={styles.paragraph}>
                Our team has been notified, and we’re actively working to
                resolve the issue.
              </Text>

              <Text style={styles.paragraph}>
                Thank you for using our app, and we appreciate your patience
                while we address this issue.
              </Text>

              <TouchableOpacity style={styles.button} onPress={this.resetError}>
                <Text style={styles.buttonText}>Go Back</Text>
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    height: 36,
    padding: 5,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backText: {
    color: '#000000',
    fontSize: 22,
    fontFamily: 'Montserrat-SemiBold',
    marginLeft: 5,
  },
  container: {
    flex: 1,
    marginHorizontal: 16,
    justifyContent: 'center',
  },
  card: {
    backgroundColor: '#EFE9E9',
    borderRadius: 40,
    padding: 30,
  },
  title: {
    color: '#000000',
    fontSize: 28,
    fontFamily: 'Montserrat-BoldItalic',
  },
  paragraph: {
    color: '#000000',
    fontSize: 18,
    fontFamily: 'Montserrat-LightItalic',
    marginTop: 15,
  },
  button: {
    marginTop: 50,
    height: 48,
    backgroundColor: '#FE6E43',
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: 'Montserrat-LightItalic',
  },
});
