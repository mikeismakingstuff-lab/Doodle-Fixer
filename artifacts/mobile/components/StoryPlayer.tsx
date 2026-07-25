import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Speech from 'expo-speech';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { SCENE_STYLES, SEG_COLORS } from '@/utils/sceneStyles';
import type { StoryResult } from '@workspace/api-client-react';

const { height: SCREEN_H } = Dimensions.get('window');
const TOTAL_SCENES = 6;
const SCENE_HEIGHT = Math.round(SCREEN_H * 0.62);

interface Props {
  originalImage: string;
  storyData: StoryResult | null;
  isGenerating: boolean;
  onNewStory: () => void;
  onStartOver: () => void;
}

export default function StoryPlayer({
  originalImage,
  storyData,
  isGenerating,
  onNewStory,
  onStartOver,
}: Props) {
  const insets = useSafeAreaInsets();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasEnded, setHasEnded] = useState(false);

  const scenes = storyData?.beats?.scenes ?? [];
  const sceneImages = storyData?.sceneImages ?? [];
  const scenesRef = useRef(scenes);
  useEffect(() => { scenesRef.current = scenes; }, [scenes]);

  const currentStyle = SCENE_STYLES[currentIndex] ?? SCENE_STYLES[0];

  // AI-generated image for the current scene (non-empty base64 = available)
  const generatedImage = sceneImages[currentIndex];
  const hasGeneratedImage = typeof generatedImage === 'string' && generatedImage.startsWith('data:');

  const canPlay = scenes.length === TOTAL_SCENES;
  const currentSentence =
    scenes[currentIndex]?.sentence ??
    storyData?.beats?.storyText?.split('.')[0] ??
    '';

  // ── TTS ──────────────────────────────────────────────────────────────────

  const stopSpeech = useCallback(() => {
    Speech.stop();
    setIsPlaying(false);
  }, []);

  /** Speak one sentence, then advance to the next scene automatically. */
  const speakFrom = useCallback((index: number) => {
    const currentScenes = scenesRef.current;
    if (index >= TOTAL_SCENES || !currentScenes[index]) {
      setIsPlaying(false);
      setHasEnded(true);
      return;
    }
    setCurrentIndex(index);
    Speech.speak(currentScenes[index].sentence, {
      rate: 0.92,
      pitch: 1.1,
      language: 'en-US',
      onDone: () => speakFrom(index + 1),
      onError: () => setIsPlaying(false),
      onStopped: () => setIsPlaying(false),
    });
  }, []);

  // Reset when a new story arrives
  useEffect(() => {
    Speech.stop();
    setCurrentIndex(0);
    setIsPlaying(false);
    setHasEnded(false);
  }, [storyData]);

  // Clean up on unmount
  useEffect(() => () => { Speech.stop(); }, []);

  const togglePlay = () => {
    if (isPlaying) {
      stopSpeech();
    } else {
      const startIndex = hasEnded ? 0 : currentIndex;
      if (hasEnded) setCurrentIndex(0);
      setIsPlaying(true);
      setHasEnded(false);
      speakFrom(startIndex);
    }
  };

  const goToScene = (i: number) => {
    stopSpeech();
    setCurrentIndex(i);
    setHasEnded(false);
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <View style={styles.container}>

      {/* ── Scene visual ── */}
      <View style={[styles.sceneWrapper, { height: SCENE_HEIGHT }]}>

        {hasGeneratedImage ? (
          /* ── AI-generated scene illustration ── */
          <>
            <Image
              source={{ uri: generatedImage }}
              style={styles.sceneImageFull}
              resizeMode="cover"
            />
            {/* Light vignette so labels stay legible */}
            <LinearGradient
              colors={['rgba(0,0,0,0.45)', 'transparent']}
              style={styles.topVignette}
              pointerEvents="none"
            />
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.65)']}
              style={styles.bottomVignette}
              pointerEvents="none"
            />
            {/* Subtle colour tint for mood continuity */}
            <View
              style={[StyleSheet.absoluteFill, { backgroundColor: currentStyle.overlayColor }]}
              pointerEvents="none"
            />
          </>
        ) : (
          /* ── Fallback: original drawing + gradient scene backdrop ── */
          <>
            <LinearGradient
              colors={currentStyle.gradientColors}
              style={StyleSheet.absoluteFill}
            />
            <Image
              source={{ uri: originalImage }}
              style={styles.drawingImage}
              resizeMode="contain"
            />
            <View
              style={[StyleSheet.absoluteFill, { backgroundColor: currentStyle.overlayColor }]}
              pointerEvents="none"
            />
            <LinearGradient
              colors={['rgba(0,0,0,0.55)', 'transparent']}
              style={styles.topVignette}
              pointerEvents="none"
            />
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.75)']}
              style={styles.bottomVignette}
              pointerEvents="none"
            />
          </>
        )}

        {/* Scene label */}
        <View style={[styles.sceneLabel, { top: insets.top + 14 }]} pointerEvents="none">
          <Text style={styles.sceneLabelText}>{currentStyle.label}</Text>
        </View>

        {/* Scene dot navigator */}
        <View style={styles.dotsRow}>
          {Array.from({ length: TOTAL_SCENES }).map((_, i) => (
            <TouchableOpacity key={i} onPress={() => goToScene(i)} hitSlop={8}>
              <View
                style={[
                  styles.dot,
                  { backgroundColor: SEG_COLORS[i] },
                  i === currentIndex && styles.dotActive,
                ]}
              />
            </TouchableOpacity>
          ))}
        </View>

        {/* "Illustrating…" badge while images are still being fetched */}
        {isGenerating && (
          <View style={styles.illustratingBadge} pointerEvents="none">
            <ActivityIndicator size="small" color="#c084fc" />
            <Text style={styles.illustratingText}>Illustrating…</Text>
          </View>
        )}
      </View>

      {/* ── Controls panel ── */}
      <View style={[styles.panel, { paddingBottom: insets.bottom + 16 }]}>

        {/* Sentence / loading */}
        <View style={styles.sentenceBox}>
          {isGenerating ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color="#a855f7" size="small" />
              <Text style={styles.loadingText}>Creating your story and illustrations…</Text>
            </View>
          ) : (
            <Text style={styles.sentenceText} numberOfLines={3}>
              {currentSentence || '—'}
            </Text>
          )}
        </View>

        {/* Playback row */}
        <View style={styles.playbackRow}>
          <TouchableOpacity
            style={[styles.playBtn, (!canPlay || isGenerating) && styles.btnDisabled]}
            onPress={togglePlay}
            disabled={!canPlay || isGenerating}
            activeOpacity={0.8}
          >
            <Ionicons
              name={hasEnded ? 'refresh' : isPlaying ? 'pause' : 'play'}
              size={24}
              color="#000"
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, styles.actionBtnPurple, isGenerating && styles.btnDisabled]}
            onPress={onNewStory}
            disabled={isGenerating}
            activeOpacity={0.8}
          >
            <Text style={styles.actionBtnText}>New Story</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, styles.actionBtnGray]}
            onPress={() => { stopSpeech(); onStartOver(); }}
            activeOpacity={0.8}
          >
            <Text style={styles.actionBtnText}>New Drawing</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  sceneWrapper: {
    overflow: 'hidden',
  },

  // Generated scene image — fills the frame
  sceneImageFull: {
    width: '100%',
    height: '100%',
  },

  // Fallback: original drawing centered on gradient
  drawingImage: {
    width: '100%',
    height: '100%',
  },

  topVignette: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 130,
  },
  bottomVignette: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 130,
  },
  sceneLabel: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  sceneLabelText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  dotsRow: {
    position: 'absolute',
    bottom: 18,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    opacity: 0.4,
  },
  dotActive: {
    width: 22,
    height: 7,
    borderRadius: 3.5,
    opacity: 1,
  },
  illustratingBadge: {
    position: 'absolute',
    bottom: 40,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
  },
  illustratingText: {
    color: '#c084fc',
    fontSize: 12,
    fontWeight: '600',
  },
  panel: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 18,
    gap: 14,
  },
  sentenceBox: {
    flex: 1,
    justifyContent: 'center',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: {
    color: '#a855f7',
    fontSize: 14,
    fontStyle: 'italic',
    flexShrink: 1,
  },
  sentenceText: {
    color: '#e5e7eb',
    fontSize: 17,
    lineHeight: 26,
    textAlign: 'center',
  },
  playbackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  playBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    shadowColor: '#fff',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  btnDisabled: {
    opacity: 0.35,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnPurple: {
    backgroundColor: '#7c3aed',
  },
  actionBtnGray: {
    backgroundColor: '#1f2937',
  },
  actionBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
});
