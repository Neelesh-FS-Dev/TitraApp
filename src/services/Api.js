import rawAxiosInstance from './RawApiHandler';
import axiosInstance from './ApiHandler';
import { Routes } from './Routes';

export const API = {
  registerUser: body => {
    console.log('➡️ registerUser:', body);
    return rawAxiosInstance.post(Routes.register, body);
  },

  loginUser: body => {
    console.log('➡️ loginUser:', body);
    return rawAxiosInstance.post(Routes.login, body);
  },

  generateNumber: body => {
    console.log('➡️ generateNumber:', body);
    return rawAxiosInstance.get(Routes.generateFormattedNumber, body);
  },

  updateUserProfile: body => {
    console.log('➡️ updateUserProfile:', body);
    return rawAxiosInstance.put(Routes.updateUser, body);
  },

  uploadProfilePicture: body => {
    console.log('➡️ uploadProfilePicture:', body);
    return axiosInstance.post(Routes.uploadImage, body);
  },

  getContactsData: () => {
    console.log('➡️ getContactsData');
    return rawAxiosInstance.get(Routes.getUsers);
  },

  searchUserInDb: body => {
    console.log('➡️ searchUserInDb:', body);
    return rawAxiosInstance.post(Routes.findUser, body);
  },

  deleteMyAccount: () => {
    console.log('➡️ deleteMyAccount');
    return rawAxiosInstance.delete(Routes.deleteAccount);
  },

  logoutUser: () => {
    console.log('➡️ logoutUser');
    return rawAxiosInstance.post(Routes.logout);
  },

  block_User: body => {
    console.log('➡️ block_User:', body);
    return rawAxiosInstance.post(Routes.blockUser, body);
  },

  unblock_User: body => {
    console.log('➡️ unblock_User:', body);
    return rawAxiosInstance.post(Routes.unblockUser, body);
  },

  callTerminate_Notification: body => {
    console.log('➡️ callTerminate_Notification:', body);
    return rawAxiosInstance.post(Routes.callTerminateNotification, body);
  },
};
