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
import type { StoryResult } from '@workspace/api-client-react';

const { height: SCREEN_H } = Dimensions.get('window');
/** Image occupies the top two-thirds of the screen */
const IMAGE_H = Math.round(SCREEN_H * (2 / 3));
const TOTAL_SCENES = 6;

interface Props {
  originalImage: string;
  storyData: StoryResult | null;
  isGenerating: boolean;
  themeColor: string;
  onNewStory: () => void;
  onStartOver: () => void;
}

export default function StoryPlayer({
  originalImage,
  storyData,
  isGenerating,
  themeColor,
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

  const currentScene = scenes[currentIndex];
  const canPlay = scenes.length === TOTAL_SCENES;

  // AI-generated image for the current scene
  const generatedImage = sceneImages[currentIndex];
  const hasGeneratedImage =
    typeof generatedImage === 'string' && generatedImage.startsWith('data:');

  // ── TTS ──────────────────────────────────────────────────────────────────

  const stopSpeech = useCallback(() => {
    Speech.stop();
    setIsPlaying(false);
  }, []);

  const speakFrom = useCallback((index: number) => {
    const s = scenesRef.current;
    if (index >= TOTAL_SCENES || !s[index]) {
      setIsPlaying(false);
      setHasEnded(true);
      return;
    }
    setCurrentIndex(index);
    Speech.speak(s[index].sentence, {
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
    <View style={[styles.container, { backgroundColor: themeColor }]}>

      {/* ══ Image area — top 2/3 ══════════════════════════════════════════ */}
      <View style={[styles.imageArea, { height: IMAGE_H }]}>

        {hasGeneratedImage ? (
          <Image
            source={{ uri: generatedImage }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />
        ) : (
          <>
            {/* Static theme-colored background for the drawing */}
            <View style={[StyleSheet.absoluteFill, { backgroundColor: themeColor }]} />
            <Image
              source={{ uri: originalImage }}
              style={StyleSheet.absoluteFill}
              resizeMode="contain"
            />
          </>
        )}

        {/* Top vignette — keeps the scene label legible */}
        <LinearGradient
          colors={['rgba(0,0,0,0.55)', 'transparent']}
          style={styles.topVignette}
          pointerEvents="none"
        />

        {/* Bottom fade — image dissolves seamlessly into the text panel */}
        <LinearGradient
          colors={['transparent', themeColor]}
          style={styles.bottomFade}
          pointerEvents="none"
        />

        {/* Scene setting label (top-centre) */}
        {currentScene?.setting ? (
          <View style={[styles.settingLabel, { top: insets.top + 14 }]} pointerEvents="none">
            <Text style={styles.settingText} numberOfLines={1}>
              {currentScene.setting}
            </Text>
          </View>
        ) : null}

        {/* Scene dot navigator (bottom of image, above the fade) */}
        <View style={styles.dotsRow}>
          {Array.from({ length: TOTAL_SCENES }).map((_, i) => (
            <TouchableOpacity key={i} onPress={() => goToScene(i)} hitSlop={10}>
              <View
                style={[
                  styles.dot,
                  i === currentIndex ? styles.dotActive : styles.dotInactive,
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

      {/* ══ Text panel — bottom 1/3 ══════════════════════════════════════ */}
      <View style={[styles.panel, { paddingBottom: insets.bottom + 16 }]}>

        {/* Sentence / loading indicator */}
        <View style={styles.sentenceBox}>
          {isGenerating ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color="#a855f7" size="small" />
              <Text style={styles.loadingText}>
                Creating your story and illustrations…
              </Text>
            </View>
          ) : (
            <Text style={styles.sentenceText} numberOfLines={3}>
              {currentScene?.sentence ?? '—'}
            </Text>
          )}
        </View>

        {/* Playback controls */}
        <View style={styles.controlsRow}>
          <TouchableOpacity
            style={[styles.playBtn, (!canPlay || isGenerating) && styles.disabled]}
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
            style={[styles.actionBtn, styles.actionPurple, isGenerating && styles.disabled]}
            onPress={onNewStory}
            disabled={isGenerating}
            activeOpacity={0.8}
          >
            <Text style={styles.actionBtnText}>New Story</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, styles.actionGray]}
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
  },

  // ── Image area ────────────────────────────────────────────────────────────
  imageArea: {
    width: '100%',
    overflow: 'hidden',
  },
  topVignette: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 110,
  },
  /** Covers the bottom ~30 % of the image frame and fades to themeColor */
  bottomFade: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: Math.round(IMAGE_H * 0.32),
  },
  settingLabel: {
    position: 'absolute',
    left: 20,
    right: 20,
    alignItems: 'center',
  },
  settingText: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  dotsRow: {
    position: 'absolute',
    bottom: 20,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    height: 7,
    borderRadius: 3.5,
  },
  dotActive: {
    width: 22,
    backgroundColor: 'rgba(255,255,255,0.95)',
  },
  dotInactive: {
    width: 7,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  illustratingBadge: {
    position: 'absolute',
    bottom: 44,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
  },
  illustratingText: {
    color: '#c084fc',
    fontSize: 12,
    fontWeight: '600',
  },

  // ── Text panel ────────────────────────────────────────────────────────────
  panel: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 12,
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
  controlsRow: {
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
  },
  disabled: {
    opacity: 0.35,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionPurple: {
    backgroundColor: '#7c3aed',
  },
  actionGray: {
    backgroundColor: '#1f2937',
  },
  actionBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
});
