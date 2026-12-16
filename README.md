# Titra app

React Native app with Firebase push messaging, local notifications (Notifee), network status and a WebSocket and signalling client.

## Stack

- React Native (CLI, JavaScript)
- Firebase messaging, Notifee, NetInfo
- Custom WebSocket and signalling modules in src/api/
- Montserrat fonts in src/assets/fonts

## Structure

```
src/api/      WebSocket and signalling clients
src/assets/   Fonts and images
android/app/google-services.json  Firebase config for Android
```

## Run it

```bash
npm install
cd ios && bundle exec pod install && cd ..   # iOS only
npm start
npm run android   # or: npm run ios
npm test
```
