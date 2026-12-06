import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useEventListener } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';

export default function StartupVideoSplash() {
  if (Platform.OS === 'web') return null;

  return <NativeStartupVideoSplash />;
}

function NativeStartupVideoSplash() {
  const [visible, setVisible] = useState(true);
  const player = useVideoPlayer(require('../../assets/videos/splashscreen_animation_1.mp4'), (videoPlayer) => {
    videoPlayer.muted = true;
    videoPlayer.play();
  });

  useEventListener(player, 'playToEnd', () => setVisible(false));
  useEventListener(player, 'statusChange', ({ status }) => {
    if (status === 'error') setVisible(false);
  });

  if (!visible) return null;

  return (
    <View style={styles.overlay} pointerEvents="none">
      <VideoView
        player={player}
        style={styles.video}
        contentFit="cover"
        nativeControls={false}
        surfaceType="textureView"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#000',
    elevation: 100,
    zIndex: 100,
  },
  video: {
    width: '100%',
    height: '100%',
  },
});
