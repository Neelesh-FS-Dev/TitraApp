import axios from 'axios';
import NetInfo from '@react-native-community/netinfo';
import { storage, Token_KEY } from '../utils/storage';
import { BASE_URL } from '../constants';

const axiosInstance = axios.create({
  baseURL: BASE_URL,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

/* ===================== REQUEST INTERCEPTOR ===================== */
axiosInstance.interceptors.request.use(
  async config => {
    const state = await NetInfo.fetch();

    console.log('📡 API Request:', {
      url: config.url,
      method: config.method,
      data: config.data,
    });

    if (!state.isConnected) {
      console.log('❌ No Internet Connection');
      return Promise.reject({
        response: {
          data: { message: 'No internet connection' },
        },
      });
    }

    const token = await storage.getItem(Token_KEY);
    console.log(token, 'sdhbsdvbhv');
    console.log('🔑 Token:', token ? 'Available' : 'Not Found');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  error => {
    console.log('❌ Request Error:', error);
    return Promise.reject(error);
  },
);

/* ===================== RESPONSE INTERCEPTOR ===================== */
axiosInstance.interceptors.response.use(
  response => {
    console.log('✅ API Response:', {
      url: response.config.url,
      status: response.status,
      data: response.data,
    });
    return response;
  },
  error => {
    console.log(error?.response);
    // console.log('❌ API Error:', {
    //   url: error?.config?.url,
    //   status: error?.response?.status,
    //   message: error?.response?.data || error.message,
    // });
    return Promise.reject(error);
  },
);

export const getFormData = object => {
  const formData = new FormData();
  for (let key in object) {
    formData.append(key, object[key]);
  }
  return formData;
};

export default axiosInstance;
