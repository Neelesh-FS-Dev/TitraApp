import { useState, useCallback } from 'react';
import { Alert } from 'react-native';
import { pick, types } from '@react-native-documents/picker';

export const useFile = () => {
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const pickDocuments = useCallback(async (allowMultiple = true) => {
    try {
      setIsLoading(true);

      const result = await pick({
        type: [types.pdf, types.doc, types.docx, types.xls, types.xlsx],
        allowMultiSelection: allowMultiple,
        copyTo: 'cachesDirectory',
      });

      if (result && result.length > 0) {
        const files = result.map(file => ({
          name: file.name || 'Unknown File',
          uri: file.uri,
          size: file.size || 0,
          type: file.type || 'application/octet-stream',
        }));

        setSelectedFiles(files);
        return files;
      }

      return [];
    } catch (error) {
      console.error('Error picking documents:', error);

      if (
        error &&
        typeof error === 'object' &&
        error.code === 'DOCUMENT_PICKER_CANCELED'
      ) {
        return [];
      }

      Alert.alert('Error', 'Failed to pick documents. Please try again.', [
        { text: 'OK' },
      ]);

      return [];
    } finally {
      setIsLoading(false);
    }
  }, []);

  const pickSingleDocument = useCallback(() => {
    return pickDocuments(false);
  }, [pickDocuments]);

  const pickAudioFiles = useCallback(async (allowMultiple = true) => {
    try {
      setIsLoading(true);

      const result = await pick({
        type: [types.audio],
        allowMultiSelection: allowMultiple,
        copyTo: 'cachesDirectory',
      });

      if (result && result.length > 0) {
        const files = result.map(file => ({
          name: file.name || 'Unknown Audio',
          uri: file.uri,
          size: file.size || 0,
          type: file.type || 'audio/mpeg',
        }));

        setSelectedFiles(files);
        return files;
      }

      return [];
    } catch (error) {
      console.error('Error picking audio files:', error);

      if (
        error &&
        typeof error === 'object' &&
        error.code === 'DOCUMENT_PICKER_CANCELED'
      ) {
        return [];
      }

      Alert.alert('Error', 'Failed to pick audio files. Please try again.', [
        { text: 'OK' },
      ]);

      return [];
    } finally {
      setIsLoading(false);
    }
  }, []);

  const pickSingleAudio = useCallback(() => {
    return pickAudioFiles(false);
  }, [pickAudioFiles]);

  const clearSelectedFiles = useCallback(() => {
    setSelectedFiles([]);
  }, []);

  const removeFileAtIndex = useCallback(index => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  }, []);

  const getFileTypeIcon = useCallback(fileName => {
    const extension = fileName.split('.').pop()?.toLowerCase();

    switch (extension) {
      case 'pdf':
        return '📄';
      case 'doc':
      case 'docx':
        return '📝';
      case 'xls':
      case 'xlsx':
        return '📊';
      default:
        return '📁';
    }
  }, []);

  const formatFileSize = useCallback(bytes => {
    if (bytes === 0) return '0 Bytes';

    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }, []);

  return {
    selectedFiles,
    isLoading,
    pickDocuments,
    pickSingleDocument,
    pickAudioFiles,
    pickSingleAudio,
    clearSelectedFiles,
    removeFileAtIndex,
    getFileTypeIcon,
    formatFileSize,
  };
};
