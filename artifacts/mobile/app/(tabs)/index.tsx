import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useGenerateStory } from '@workspace/api-client-react';
import type { StoryResult } from '@workspace/api-client-react';
import { DEFAULT_THEME_COLOR } from '@/constants/themeColors';
import AnimationDemo from '@/components/AnimationDemo';
import CaptureScreen from '@/components/CaptureScreen';
import ClarificationScreen from '@/components/ClarificationScreen';
import StoryPlayer from '@/components/StoryPlayer';

/**
 * Screen state machine:
 *   home       → user selects / photographs drawing
 *   clarifying → AI asked a multiple-choice question (confidence < 50 %)
 *   story      → story is generating or ready for playback
 *   demo       → FK animation engine demo
 */
type AppScreen = 'home' | 'clarifying' | 'story' | 'demo';

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('home');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [themeColor, setThemeColor] = useState(DEFAULT_THEME_COLOR);
  const [storyData, setStoryData] = useState<StoryResult | null>(null);
  const [clarification, setClarification] = useState<StoryResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { mutateAsync: generateStory, isPending: isGenerating } = useGenerateStory();

  /** Core generation call — handles the clarification branch automatically. */
  const runGenerate = async (image: string, answer?: string) => {
    setStoryData(null);
    setError(null);
    try {
      const result = await generateStory({
        data: { image, ...(answer ? { clarification: answer } : {}) },
      });

      if (result.needsClarification) {
        // Route has determined it can't confidently identify the character
        setClarification(result);
        setScreen('clarifying');
      } else {
        setStoryData(result);
        setScreen('story');
      }
    } catch (e: unknown) {
      const msg =
        e instanceof Error ? e.message : 'Could not generate story — try again.';
      setError(msg);
      setScreen('story'); // stay on story screen to show the error banner
    }
  };

  const handleCapture = (imageBase64: string, color: string) => {
    setCapturedImage(imageBase64);
    setThemeColor(color);
    setScreen('story'); // shows loading state while request is in-flight
    void runGenerate(imageBase64);
  };

  /** Called when the user picks an answer from the clarification screen. */
  const handleClarificationAnswer = (answer: string) => {
    if (!capturedImage) return;
    setClarification(null);
    setScreen('story');
    void runGenerate(capturedImage, answer);
  };

  /** Skip clarification — proceed with whatever the AI guessed. */
  const handleClarificationSkip = () => {
    if (!capturedImage) return;
    setClarification(null);
    setScreen('story');
    // Re-run without a clarification answer; backend will pass through confidently
    void runGenerate(capturedImage, 'unknown character — use your best guess');
  };

  const handleNewStory = () => {
    if (capturedImage) {
      setScreen('story');
      void runGenerate(capturedImage);
    }
  };

  const handleStartOver = () => {
    setCapturedImage(null);
    setStoryData(null);
    setClarification(null);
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

      {screen === 'clarifying' && capturedImage && clarification && (
        <ClarificationScreen
          image={capturedImage}
          question={clarification.clarificationQuestion ?? 'What kind of character is in your drawing?'}
          options={clarification.clarificationOptions ?? []}
          onAnswer={handleClarificationAnswer}
          onSkip={handleClarificationSkip}
        />
      )}

      {screen === 'story' && capturedImage && (
        <StoryPlayer
          originalImage={capturedImage}
          storyData={storyData}
          isGenerating={isGenerating}
          themeColor={themeColor}
          onNewStory={handleNewStory}
          onStartOver={handleStartOver}
        />
      )}

      {screen === 'demo' && (
        <AnimationDemo onClose={() => setScreen('home')} />
      )}

      {/* Error banner (dismissible) */}
      {error ? (
        <TouchableOpacity
          style={styles.errorBanner}
          onPress={() => setError(null)}
          activeOpacity={0.85}
        >
          <Text style={styles.errorText} numberOfLines={2}>{error}</Text>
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
