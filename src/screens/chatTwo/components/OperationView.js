import React from 'react';
import { StyleSheet, TouchableOpacity, View, Text, Image } from 'react-native';
import useCustomTheme from '../../../hooks/useCustomTheme';
import { useAppSelector } from '../../../redux/store/hooks';
import { images } from '../../../assets/images';

const ProfileView = ({ onBackPress, onDeletePress, length }) => {
  const { colors } = useCustomTheme();
  const { theme } = useAppSelector(state => state.theme);

  return (
    <View style={styles.profileView}>
      <TouchableOpacity
        hitSlop={styles.hitSlop}
        style={styles.backButton}
        onPress={onBackPress}
      >
        <Image source={images.Back} style={{ width: 25, height: 25 }} />{' '}
      </TouchableOpacity>

      <View style={styles.messageContainer}>
        <Text style={styles.count}>{length}</Text>
      </View>

      <View style={styles.callView}>
        <TouchableOpacity
          hitSlop={styles.hitSlop}
          style={styles.backButton}
          onPress={onDeletePress}
        >
          <Image
            source={images.Trash}
            tintColor={theme === 'light' ? colors.White : colors.Black}
            style={styles.trashIcon}
          />
        </TouchableOpacity>

        <TouchableOpacity
          hitSlop={styles.hitSlop}
          style={styles.rightButton}
          onPress={() => {}}
        >
          <Image
            source={images.More}
            tintColor={theme === 'light' ? colors.White : colors.Black}
            style={styles.moreIcon}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default ProfileView;

const styles = StyleSheet.create({
  profileView: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    borderRadius: 8,
  },
  backButton: {
    marginRight: 10,
  },
  rightButton: {
    marginLeft: 5,
  },
  hitSlop: {
    top: 5,
    bottom: 5,
    left: 5,
    right: 5,
  },
  count: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFF',
  },
  callView: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  messageContainer: {
    flex: 1,
  },
  trashIcon: {
    height: 25,
    width: 20,
  },
  moreIcon: {
    height: 27,
    width: 20,
  },
});
