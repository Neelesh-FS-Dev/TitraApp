import { createNativeStackNavigator } from '@react-navigation/native-stack';
import CallListScreen from '../screens/call/CallListScreen';
import AudioCallScreen from '../screens/call/AudioCallScreen';
import VideoCallScreen from '../screens/call/VideoCallScreen';
const Stack = createNativeStackNavigator();
const CallStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="CallList" component={CallListScreen} />
      <Stack.Screen name="AudioCall" component={AudioCallScreen} />
      <Stack.Screen name="VideoCall" component={VideoCallScreen} />
    </Stack.Navigator>
  );
};

export default CallStack; 
