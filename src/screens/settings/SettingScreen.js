import React, { useState } from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import useCustomTheme from '../../hooks/useCustomTheme';
import FlatListComponent from './components/SettingList.js';
import { DeleteAccountSheet, LogOutSheet } from '../../components/sheets';
import helper from '../../utils/helpers';

const SettingScreen = () => {
  const { colors } = useCustomTheme();
  const [modalVisibleForLogout, setModalVisibleForLogout] = useState(false);
  const [modalVisibleForDelete, setModalVisibleForDelete] = useState(false);

  return (
    <View style={styles.container}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="light-content"
      />
      <View style={[styles.topView, { backgroundColor: colors.Primary }]} />
      <View style={styles.bottomView}>
        <FlatListComponent
          onLogoutPress={() => {
            setModalVisibleForLogout(true);
          }}
          onDeletePress={() => {
            setModalVisibleForDelete(true);
          }}
        />
      </View>
      <DeleteAccountSheet
        visible={modalVisibleForDelete}
        onClose={() => {
          setModalVisibleForDelete(false);
        }}
        onConfirm={() => {
          setModalVisibleForDelete(false);
          helper.deleteAccount();
        }}
      />
      <LogOutSheet
        visible={modalVisibleForLogout}
        onClose={() => {
          setModalVisibleForLogout(false);
        }}
        onConfirm={() => {
          setModalVisibleForLogout(false);
          helper.logout();
        }}
      />
    </View>
  );
};

export default SettingScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topView: {
    height: 125,
    borderBottomLeftRadius: 15,
    borderBottomRightRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 40,
  },
  bottomView: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 20,
  },
});
