import axios from 'axios';
import NetInfo from '@react-native-community/netinfo';
import { BASE_URL } from '@src/constants';
import { storage, Token_KEY } from '../utils/storage';

const axiosInstance = axios.create({
  baseURL: BASE_URL,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'multipart/form-data',
  },
});

axiosInstance.interceptors.request.use(
  async config => {
    const state = await NetInfo.fetch();
    if (!state.isConnected) {
      const error = {
        response: {
          data: {
            message: 'No internet connection',
          },
        },
      };
      return Promise.reject(error);
    }
    const token = await storage.getItem(Token_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  error => {
    return Promise.reject(error);
  },
);

axiosInstance.interceptors.response.use(
  response => response,
  async error => {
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
