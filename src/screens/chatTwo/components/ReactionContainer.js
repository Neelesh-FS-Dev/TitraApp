import React from 'react';
import {
  View,
  Image,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import SoundPlayer from 'react-native-sound-player';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import { useAppSelector } from '../../../redux/store/hooks';

const reactions = [
  {
    id: 'Angry',
    source: require('../../../assets/reactionGifs/angry.gif'),
    image: require('../../../assets/reactionImages/angry.png'),
  },
  {
    id: 'Care',
    source: require('../../../assets/reactionGifs/care.gif'),
    image: require('../../../assets/reactionImages/care.png'),
  },
  {
    id: 'Cry',
    source: require('../../../assets/reactionGifs/cry.gif'),
    image: require('../../../assets/reactionImages/cry.png'),
  },
  {
    id: 'Heart',
    source: require('../../../assets/reactionGifs/heart.gif'),
    image: require('../../../assets/reactionImages/heart.png'),
  },
  {
    id: 'Laugh',
    source: require('../../../assets/reactionGifs/laugh.gif'),
    image: require('../../../assets/reactionImages/laugh.png'),
  },
  {
    id: 'Like',
    source: require('../../../assets/reactionGifs/like.gif'),
    image: require('../../../assets/reactionImages/like.png'),
  },
  {
    id: 'Wow',
    source: require('../../../assets/reactionGifs/wow.gif'),
    image: require('../../../assets/reactionImages/wow.png'),
  },
];

const hapticOptions = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

const ReactionContainer = ({ position, onSelectReaction }) => {
  const MESSAGE_HEIGHT_ESTIMATE = 60;
  const translateY = Math.max(position.y - MESSAGE_HEIGHT_ESTIMATE - 116, 20);

  const { user } = useAppSelector(state => state.auth);

  const playSound = () => {
    try {
      SoundPlayer.playAsset(
        require('../../../assets/reactionAudios/toggleLikeSoundEffect.mp3'),
      );
    } catch (e) {
      console.log('Cannot play sound', e);
    }
  };

  const handleReaction = reactionImage => {
    if (user?.isReactionSound) {
      ReactNativeHapticFeedback.trigger('impactLight', hapticOptions);
      playSound();
    }
    onSelectReaction(reactionImage);
  };

  return (
    <View style={StyleSheet.absoluteFill}>
      <View
        style={[styles.container, { top: translateY }, styles.mgHorizontal]}
      >
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {reactions.map(reaction => (
            <TouchableOpacity
              key={reaction.id}
              onPress={() => handleReaction(reaction.image)}
              style={styles.emojiButton}
              activeOpacity={0.7}
            >
              <Image source={reaction.source} style={styles.gif} />
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    </View>
  );
};

export default ReactionContainer;

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 24,
    paddingVertical: 8,
    paddingHorizontal: 5,
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  emojiButton: {
    marginHorizontal: 6,
  },
  gif: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  mgHorizontal: {
    marginHorizontal: 10,
  },
});
