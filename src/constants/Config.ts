import { getApp } from '@react-native-firebase/app';
import { getMessaging } from '@react-native-firebase/messaging';


export const SERVER_URL = 'http://16.171.152.187:3009';
export const SERVER_WS_URL = 'ws://16.171.152.187:3009/ws';

export const BASE_URL = `${SERVER_URL}/api/titra/`;
const app = getApp();
export const messaging = getMessaging(app);
export const aws_options = {
	keyPrefix: 'uploads/',
	bucket: 'titra-bucket',
	region: 'eu-north-1',
	accessKey: 'AKIASYF6MF4HBCK4BCNM',
	secretKey: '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',
	successActionStatus: 201
};

// Google API Configuration
export const GOOGLE_PLACES_API_KEY = 'AIzaSyDK6xDsgrab0VzbnLeEVT1rJHsz2k1mA1c'; // Replace with your actual Google API key
