import React from 'react';
import {
  View,
  Text,
  SectionList,
  TouchableOpacity,
  StyleSheet,
  Image,
  ActivityIndicator,
} from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut } from 'react-native-reanimated';
import useCustomTheme from '../../../hooks/useCustomTheme';
import helper from '../../../utils/helpers';
import { FastImage, Skelton } from '../../../components';
import { images } from '../../../assets/images/index';
import { FONTS } from '../../../theme/GlobalStyle';

const ContactsList = ({
  isLoadingMore,
  sections,
  onAudioCall,
  onVideoCall,
  loadMoreContacts,
  isLoading,
}) => {
  const isEmpty = sections.length === 0;
  const { colors } = useCustomTheme();

  const handleSendInvitation = () => {
    helper.onShare();
  };

  const renderSkeleton = () => {
    return (
      <>
        {Array.from({ length: 6 }).map((_, index) => (
          <View style={styles.skeletonContainer} key={index}>
            <Skelton width={54} height={54} borderRadius={27} />

            <View style={styles.nameContainer}>
              <Skelton width={140} height={16} borderRadius={0} />
              <Skelton width={100} height={14} borderRadius={0} />
            </View>

            <View style={styles.iconsContainer}>
              <Skelton width={62} height={30} borderRadius={0} />
            </View>
          </View>
        ))}
      </>
    );
  };

  const renderFooter = () =>
    isLoadingMore ? (
      <View style={styles.footer}>
        <ActivityIndicator size="small" color={colors.Primary} />
      </View>
    ) : null;

  const renderItem = ({ item, index }) => (
    <Animated.View
      style={styles.contactItem}
      entering={FadeInDown.delay((index % 20) * 100).springify()}
      exiting={FadeOut}
    >
      <View style={styles.contactInfo}>
        <FastImage uri={item.image || ''} style={styles.contactImage} />
        <View>
          <Text style={[styles.contactName, { color: colors.Primary }]}>
            {item.firstName} {item.lastName}
          </Text>
          <Text style={[styles.contactNumber, { color: colors.BlackA }]}>
            {item.phoneNumber}
          </Text>
        </View>
      </View>
      {!item?.isSaved ? (
        <View style={styles.callIcons}>
          <TouchableOpacity
            style={styles.callIcon}
            onPress={() => onAudioCall(item)}
          >
            <Image
              source={images.AudioCall}
              style={{ width: 32, height: 32 }}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.callIcon}
            onPress={() => onVideoCall(item)}
          >
            <Image
              source={images.VideoCallGreen}
              style={{ width: 32, height: 32 }}
            />
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity onPress={handleSendInvitation}>
          <Image
            source={images.Share}
            style={[styles.shareImage, { tintColor: colors.Primary }]}
          />
        </TouchableOpacity>
      )}
    </Animated.View>
  );

  const renderSectionHeader = ({ section }) => (
    <Text style={styles.sectionHeader}>{section.title}</Text>
  );

  const ListEmptyComponent = () => (
    <Animated.View
      style={styles.emptyContainer}
      entering={FadeIn.duration(300)}
    >
      <Image source={images.ContactsNotFound} style={styles.emptyImage} />
      <Text style={[FONTS.h18, { color: colors.Primary }, styles.heading]}>
        No Contacts found
      </Text>
      <Text style={[FONTS.h12_, { color: colors.Primary }]}>
        There are no contacts in your list
      </Text>
    </Animated.View>
  );

  return (
    <View style={styles.container}>
      {isLoading ? (
        renderSkeleton()
      ) : (
        <SectionList
          sections={sections}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={
            isEmpty ? styles.emptyContentContainer : undefined
          }
          renderItem={renderItem}
          renderSectionHeader={renderSectionHeader}
          keyExtractor={item => item.id || `${item.firstName}-${item.lastName}`}
          ListEmptyComponent={ListEmptyComponent}
          onEndReached={loadMoreContacts}
          onEndReachedThreshold={0.1}
          ListFooterComponent={renderFooter}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contactItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
    alignItems: 'center',
  },
  contactInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  contactImage: {
    height: 54,
    width: 54,
    borderRadius: 27,
    marginRight: 10,
    resizeMode: 'cover',
    overflow: 'hidden',
  },
  contactName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  contactNumber: {
    fontSize: 14,
    color: '#333',
    marginTop: 5,
  },
  callIcons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  callIcon: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
  sectionHeader: {
    fontSize: 18,
    fontWeight: 'bold',
    backgroundColor: '#F0F0F0',
    paddingVertical: 10,
    paddingLeft: 15,
    color: '#333',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyImage: {
    height: 140,
    width: 300,
    resizeMode: 'contain',
    tintColor: '#D3D3D3',
  },
  emptyContentContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
  },
  shareImage: {
    height: 20,
    width: 20,
  },
  footer: {
    padding: 12,
    alignItems: 'center',
  },
  skeletonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  nameContainer: {
    marginLeft: 10,
    flex: 1,
    justifyContent: 'center',
  },
  iconsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heading: {
    marginTop: 20,
    marginBottom: 5,
  },
});

export default ContactsList;
