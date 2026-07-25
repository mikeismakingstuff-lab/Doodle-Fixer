import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useGenerateStory } from '@workspace/api-client-react';
import type { StoryResult } from '@workspace/api-client-react';
import AnimationDemo from '@/components/AnimationDemo';
import CaptureScreen from '@/components/CaptureScreen';
import StoryPlayer from '@/components/StoryPlayer';

type AppScreen = 'home' | 'story' | 'demo';

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('home');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [storyData, setStoryData] = useState<StoryResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { mutateAsync: generateStory, isPending: isGenerating } =
    useGenerateStory();

  const runGenerate = async (imageBase64: string) => {
    setStoryData(null);
    setError(null);
    try {
      const result = await generateStory({ data: { image: imageBase64 } });
      setStoryData(result);
    } catch (e: unknown) {
      const msg =
        e instanceof Error ? e.message : 'Could not generate story — try again.';
      setError(msg);
    }
  };

  const handleCapture = (imageBase64: string) => {
    setCapturedImage(imageBase64);
    setScreen('story');
    void runGenerate(imageBase64);
  };

  const handleNewStory = () => {
    if (capturedImage) void runGenerate(capturedImage);
  };

  const handleStartOver = () => {
    setCapturedImage(null);
    setStoryData(null);
    setError(null);
    setScreen('home');
  };

  return (
    <View style={styles.root}>
      {screen === 'home' && (
        <CaptureScreen
          onCapture={handleCapture}
          onShowDemo={() => setScreen('demo')}
        />
      )}

      {screen === 'story' && capturedImage && (
        <StoryPlayer
          originalImage={capturedImage}
          storyData={storyData}
          isGenerating={isGenerating}
          onNewStory={handleNewStory}
          onStartOver={handleStartOver}
        />
      )}

      {screen === 'demo' && (
        <AnimationDemo onClose={() => setScreen('home')} />
      )}

      {error ? (
        <TouchableOpacity
          style={styles.errorBanner}
          onPress={() => setError(null)}
          activeOpacity={0.85}
        >
          <Text style={styles.errorText} numberOfLines={2}>
            {error}
          </Text>
          <Text style={styles.errorClose}>✕</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  errorBanner: {
    position: 'absolute',
    top: 64,
    left: 16,
    right: 16,
    backgroundColor: '#dc2626',
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 100,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  errorText: {
    color: '#fff',
    fontSize: 14,
    flex: 1,
    lineHeight: 20,
  },
  errorClose: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 8,
  },
});
