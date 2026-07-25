import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useGenerateStory } from '@workspace/api-client-react';
import type { StoryResult } from '@workspace/api-client-react';
import { DEFAULT_THEME_COLOR } from '@/constants/themeColors';
import {
  handleLowConfidenceClassification,
  incrementHistoricalWeight,
} from '@/utils/weightedClassification';
import type { WeightedCandidate } from '@/utils/weightedClassification';
import AnimationDemo from '@/components/AnimationDemo';
import CaptureScreen from '@/components/CaptureScreen';
import ClarificationScreen from '@/components/ClarificationScreen';
import StoryPlayer from '@/components/StoryPlayer';

/**
 * Screen state machine:
 *   home       → user selects / photographs / draws their character
 *   clarifying → AI confidence < 40 % → guessing-game UI
 *   story      → story is generating or ready for playback
 *   demo       → FK animation engine demo
 */
type AppScreen = 'home' | 'clarifying' | 'story' | 'demo';

export default function App() {
  const [screen, setScreen]         = useState<AppScreen>('home');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [themeColor, setThemeColor] = useState(DEFAULT_THEME_COLOR);
  const [storyData, setStoryData]   = useState<StoryResult | null>(null);
  const [clarification, setClarification] = useState<StoryResult | null>(null);
  const [error, setError]           = useState<string | null>(null);

  // ── Weighted classification state ──────────────────────────────────────────
  /** Accumulated per-label selection counts; incremented on every confirmed pick. */
  const [historicalWeights, setHistoricalWeights] = useState<Record<string, number>>({});
  /** Weighted candidates shown in ClarificationScreen. */
  const [weightedCandidates, setWeightedCandidates] = useState<WeightedCandidate[]>([]);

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
        // Build deterministically weighted candidates from raw server scores
        const weighted = handleLowConfidenceClassification(
          result.clarificationOptions ?? [],
          result.clarificationScores  ?? [],
          historicalWeights,
        );
        setWeightedCandidates(weighted);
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
      setScreen('story');
    }
  };

  const handleCapture = (imageBase64: string, color: string) => {
    setCapturedImage(imageBase64);
    setThemeColor(color);
    setScreen('story');
    void runGenerate(imageBase64);
  };

  /** Called when the user confirms a label in the guessing-game screen. */
  const handleClarificationAnswer = (answer: string) => {
    if (!capturedImage) return;
    // Increment historical weight (not for custom "None of these" free-text)
    const isKnownCandidate = weightedCandidates.some(
      (c) => c.label.toLowerCase() === answer.toLowerCase(),
    );
    if (isKnownCandidate) {
      setHistoricalWeights((prev) => incrementHistoricalWeight(prev, answer));
    }
    setClarification(null);
    setWeightedCandidates([]);
    setScreen('story');
    void runGenerate(capturedImage, answer);
  };

  /** Skip clarification — proceed with whatever the AI guessed. */
  const handleClarificationSkip = () => {
    if (!capturedImage) return;
    setClarification(null);
    setWeightedCandidates([]);
    setScreen('story');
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
    setWeightedCandidates([]);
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
          question={
            clarification.clarificationQuestion ??
            'What kind of character is in your drawing?'
          }
          candidates={weightedCandidates}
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

      {/* Dismissible error banner */}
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
  errorText:  { color: '#fff', fontSize: 14, flex: 1, lineHeight: 20 },
  errorClose: { color: '#fff', fontSize: 16, fontWeight: '700', marginLeft: 8 },
});
