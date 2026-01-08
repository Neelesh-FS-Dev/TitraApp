import { images } from '../assets/images';

/**
 * Generic function to handle different message types and return appropriate icon and text
 * @param messageType - The type of message (image, video, audio, file, etc.)
 * @param fileName - Optional filename for file messages
 * @param total - Optional file size or duration info
 * @returns Object with icon, text, and other display properties
 */
export const getMessageTypeInfo = (messageType, fileName, total) => {
  // Normalize message type to lowercase for comparison
  const normalizedType = messageType?.toLowerCase() || '';

  // Handle different message types
  switch (normalizedType) {
    case 'image':
    case 'image/jpeg':
    case 'image/jpg':
    case 'image/png':
    case 'image/gif':
    case 'image/webp':
      return {
        icon: require('../assets/images/Photo.png'),
        text: 'Photo',
        showPreview: true,
      };

    case 'video':
    case 'video/mp4':
    case 'video/avi':
    case 'video/mov':
    case 'video/wmv':
    case 'video/webm':
      return {
        icon: require('../assets/images/Video.png'),
        text: 'Video',
        showPreview: true,
      };

    case 'audio':
    case 'audio/mpeg':
    case 'audio/mp3':
    case 'audio/wav':
    case 'audio/aac':
    case 'audio/ogg':
    case 'audio/m4a':
      return {
        icon: images.voice,
        text: 'Audio',
        showPreview: false,
      };

    case 'location':
      return {
        icon: require('../assets/images/location.png'),
        text: 'Location',
        showPreview: false,
      };

    case 'call':
      return {
        icon: images.OutgoingCall,
        text: 'Call',
        showPreview: false,
      };

    // Handle file types
    case 'file':
    case 'application/pdf':
    case 'application/msword':
    case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
    case 'application/vnd.ms-excel':
    case 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
    case 'application/vnd.ms-powerpoint':
    case 'application/vnd.openxmlformats-officedocument.presentationml.presentation':
    case 'text/plain':
    default:
      // Check if it's actually an audio, video, or image type
      if (normalizedType.includes('audio')) {
        return {
          icon: images.voice,
          text: 'Audio',
          showPreview: false,
        };
      } else if (normalizedType.includes('video')) {
        return {
          icon: require('../assets/images/Video.png'),
          text: 'Video',
          showPreview: true,
        };
      } else if (normalizedType.includes('image')) {
        return {
          icon: require('../assets/images/Photo.png'),
          text: 'Photo',
          showPreview: true,
        };
      }

      // For file messages, show filename or generic document icon
      if (fileName) {
        return {
          icon: getFileIcon(fileName),
          text: fileName,
          showPreview: false,
        };
      } else {
        return {
          icon: images.docIcon,
          text: 'Document',
          showPreview: false,
        };
      }
  }
};

/**
 * Get appropriate file icon based on file extension
 * @param fileName - The filename to determine icon
 * @returns The appropriate icon for the file type
 */
export const getFileIcon = fileName => {
  // Always return docIcon for all file types
  return images.docIcon;
};

/**
 * Format file size from bytes to human readable format
 * @param total - File size in bytes as string
 * @param fileName - Optional filename for context
 * @returns Formatted file size string
 */
export const formatFileInfo = (total, fileName) => {
  if (!total) return '';

  const num = parseInt(total);
  if (isNaN(num)) return '';

  if (num <= 100) {
    return `${num} page${num !== 1 ? 's' : ''}`;
  }

  const kb = num / 1024;
  const mb = kb / 1024;

  if (mb >= 1) {
    return `${mb.toFixed(1)} MB`;
  } else if (kb >= 1) {
    return `${kb.toFixed(1)} KB`;
  } else {
    return `${num} bytes`;
  }
};

/**
 * Format duration from seconds to MM:SS format
 * @param seconds - Duration in seconds
 * @returns Formatted duration string
 */
export const formatDuration = seconds => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};
