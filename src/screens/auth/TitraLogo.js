import React, { useMemo } from 'react';
import { useImage, Image, Group } from '@shopify/react-native-skia';

const SIZE = 60;
const IMAGE_SIZE = 160;

export const ReactNativeLogo = ({ canvasSize }) => {
  const image = useImage(require('@src/assets/images/TitraLogo.png'));

  const rotatedImages = useMemo(() => {
    if (!image) return null;

    const angles = [0];
    return angles.map((angle, index) => (
      <Group key={index} transform={[{ rotate: angle }]}>
        <Image
          fit="contain"
          image={image}
          x={-SIZE - 20}
          y={-SIZE - 20}
          width={IMAGE_SIZE}
          height={IMAGE_SIZE}
        />
      </Group>
    ));
  }, [image]);

  if (!image) return null;

  return (
    <Group>
      <Group
        transform={[
          { translateX: canvasSize.width / 2 },
          { translateY: canvasSize.height / 2 },
        ]}
      >
        {rotatedImages}
      </Group>
    </Group>
  );
};
