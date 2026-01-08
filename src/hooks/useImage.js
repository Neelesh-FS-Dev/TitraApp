import { useCallback, useState } from 'react';
import { pickMultipleImageMediaData } from '../permissions';

export const useImage = () => {
  const [selectedData, setSelectedData] = useState([]);

  const pickImageData = useCallback(async () => {
    pickMultipleImageMediaData(
      data => setSelectedData(data),
      () => {},
    );
  }, []);

  const addMoreImages = useCallback(async () => {
    pickMultipleImageMediaData(
      newData => {
        setSelectedData(prev => [...prev, ...newData]);
      },
      () => {},
    );
  }, []);

  const removeImage = useCallback(index => {
    setSelectedData(prev => prev.filter((_, i) => i !== index));
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedData([]);
  }, []);

  return {
    selectedData,
    pickImageData,
    addMoreImages,
    removeImage,
    clearSelection,
    setSelectedData,
  };
};
