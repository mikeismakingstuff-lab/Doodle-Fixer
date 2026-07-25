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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { tts } from '@/utils/tts';
import type { StoryResult } from '@workspace/api-client-react';
import StoryEndSheet from '@/components/StoryEndSheet';

const { height: SCREEN_H } = Dimensions.get('window');
/** Image occupies the top two-thirds of the screen */
const IMAGE_H = Math.round(SCREEN_H * (2 / 3));
const TOTAL_SCENES = 6;

// ── Ken Burns fallback transforms ─────────────────────────────────────────────
// When no AI-generated image is available the original drawing is shown, but
// each scene zooms/pans to a different area so the display isn't static.
// `flip: true` mirrors the image left↔right (scaleX: -1) for extra variety.
const FALLBACK_TRANSFORMS = [
  { scale: 1.0,  tx: 0,   ty: 0,   flip: false }, // 0: full character, normal
  { scale: 1.28, tx: -28, ty: -42, flip: true  }, // 1: upper-left, mirrored
  { scale: 1.22, tx: 32,  ty: 32,  flip: false }, // 2: lower-right, normal
  { scale: 1.35, tx: 0,   ty: -48, flip: true  }, // 3: top-centre, mirrored
  { scale: 1.20, tx: -38, ty: 12,  flip: false }, // 4: left-side, normal
  { scale: 1.15, tx: 26,  ty: -18, flip: true  }, // 5: upper-right, mirrored
] as const;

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
  const [currentIndex,  setCurrentIndex]  = useState(0);
  const [isPlaying,     setIsPlaying]     = useState(false);
  const [hasEnded,      setHasEnded]      = useState(false);
  const [sheetVisible,  setSheetVisible]  = useState(false);

  const scenes = storyData?.beats?.scenes ?? [];
  const sceneImages = storyData?.sceneImages ?? [];
  const scenesRef = useRef(scenes);
  useEffect(() => { scenesRef.current = scenes; }, [scenes]);

  const currentScene = scenes[currentIndex];
  const canPlay = scenes.length === TOTAL_SCENES;

  // AI-generated image for the current scene (non-empty base64 = available)
  const generatedImage = sceneImages[currentIndex];
  const hasGeneratedImage =
    typeof generatedImage === 'string' && generatedImage.startsWith('data:');

  // Ken Burns transform for the fallback view
  const crop = FALLBACK_TRANSFORMS[currentIndex] ?? FALLBACK_TRANSFORMS[0];

  // ── TTS ──────────────────────────────────────────────────────────────────

  const stopSpeech = useCallback(() => {
    tts.stop();
    setIsPlaying(false);
  }, []);

  /** Speak one sentence then chain to the next scene automatically. */
  const speakFrom = useCallback((index: number) => {
    const s = scenesRef.current;
    if (index >= TOTAL_SCENES || !s[index]) {
      setIsPlaying(false);
      setHasEnded(true);
      return;
    }
    setCurrentIndex(index);
    tts.speak(s[index].sentence, {
      rate: 0.9,
      pitch: 1.05,
      onDone: () => {
        if (index + 1 >= TOTAL_SCENES) {
          // Story finished — show upload sheet after a short pause
          setTimeout(() => setSheetVisible(true), 600);
        }
        speakFrom(index + 1);
      },
      onError:   () => setIsPlaying(false),
      onStopped: () => setIsPlaying(false),
    });
  }, []);

  // Reset when a new story arrives
  useEffect(() => {
    tts.stop();
    setCurrentIndex(0);
    setIsPlaying(false);
    setHasEnded(false);
    setSheetVisible(false);
  }, [storyData]);

  // Clean up on unmount
  useEffect(() => () => { tts.stop(); }, []);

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
          /* ── AI-generated scene illustration ── */
          <Image
            key={`gen-${currentIndex}`}
            source={{ uri: generatedImage }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />
        ) : (
          /* ── Fallback: Ken Burns zoom/pan of original drawing ── */
          <Image
            key={`orig-${currentIndex}`}
            source={{ uri: originalImage }}
            style={[
              StyleSheet.absoluteFill,
              {
                transform: [
                  { scaleX: crop.flip ? -1 : 1 },
                  { scale: crop.scale },
                  { translateX: crop.tx },
                  { translateY: crop.ty },
                ],
              },
            ]}
            resizeMode="cover"
          />
        )}

        {/* Top vignette — keeps the setting label legible */}
        <LinearGradient
          colors={['rgba(0,0,0,0.55)', 'transparent']}
          style={styles.topVignette}
          pointerEvents="none"
        />

        {/* Bottom fade — image dissolves into the text panel */}
        <LinearGradient
          colors={['transparent', themeColor]}
          style={styles.bottomFade}
          pointerEvents="none"
        />

        {/* Setting label */}
        {currentScene?.setting ? (
          <View style={[styles.settingLabel, { top: insets.top + 14 }]} pointerEvents="none">
            <Text style={styles.settingText} numberOfLines={1}>
              {currentScene.setting}
            </Text>
          </View>
        ) : null}

        {/* Scene dot navigator */}
        <View style={styles.dotsRow}>
          {Array.from({ length: TOTAL_SCENES }).map((_, i) => (
            <TouchableOpacity key={i} onPress={() => goToScene(i)} hitSlop={10}>
              <View style={[styles.dot, i === currentIndex ? styles.dotActive : styles.dotInactive]} />
            </TouchableOpacity>
          ))}
        </View>

        {/* "Illustrating…" badge while images are still loading */}
        {isGenerating && (
          <View style={styles.illustratingBadge} pointerEvents="none">
            <ActivityIndicator size="small" color="#c084fc" />
            <Text style={styles.illustratingText}>Illustrating…</Text>
          </View>
        )}
      </View>

      {/* ══ Text panel — bottom 1/3 ══════════════════════════════════════ */}
      <View style={[styles.panel, { paddingBottom: insets.bottom + 16 }]}>

        <View style={styles.sentenceBox}>
          {isGenerating ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color="#a855f7" size="small" />
              <Text style={styles.loadingText}>Creating your story and illustrations…</Text>
            </View>
          ) : (
            <Text style={styles.sentenceText} numberOfLines={3}>
              {currentScene?.sentence ?? '—'}
            </Text>
          )}
        </View>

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

        {/* Share button — always visible once story is ready */}
        {canPlay && !isGenerating && (
          <TouchableOpacity
            style={styles.shareBtn}
            onPress={() => { stopSpeech(); setSheetVisible(true); }}
            activeOpacity={0.8}
          >
            <Ionicons name="cloud-upload-outline" size={16} color="#c084fc" />
            <Text style={styles.shareBtnText}>Share on ANI-DOODLES.com</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* ── End-of-story upload sheet ────────────────────────────────────── */}
      <StoryEndSheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        onUpload={() => { /* upload handled inside the sheet */ }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  // ── Image area ────────────────────────────────────────────────────────────
  imageArea: {
    width: '100%',
    overflow: 'hidden',
  },
  topVignette: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    height: 110,
  },
  bottomFade: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    height: Math.round(IMAGE_H * 0.32),
  },
  settingLabel: {
    position: 'absolute',
    left: 20, right: 20,
    alignItems: 'center',
  },
  settingText: {
    color:         'rgba(255,255,255,0.78)',
    fontSize:      11,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    fontFamily:    'Nunito_700Bold',
  },
  dotsRow: {
    position: 'absolute',
    bottom: 20,
    left: 0, right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    height: 7,
    borderRadius: 3.5,
  },
  dotActive:   { width: 22, backgroundColor: 'rgba(255,255,255,0.95)' },
  dotInactive: { width: 7,  backgroundColor: 'rgba(255,255,255,0.28)' },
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
    color:      '#a855f7',
    fontSize:   14,
    fontStyle:  'italic',
    flexShrink: 1,
    fontFamily: 'Nunito_600SemiBold',
  },
  sentenceText: {
    color:      '#e5e7eb',
    fontSize:   18,
    lineHeight: 28,
    textAlign:  'center',
    fontFamily: 'Nunito_700Bold',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  playBtn: {
    width: 50, height: 50,
    borderRadius: 25,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  disabled: { opacity: 0.35 },
  actionBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionPurple: { backgroundColor: '#7c3aed' },
  actionGray:   { backgroundColor: '#1f2937' },
  actionBtnText: {
    color:      '#ffffff',
    fontSize:   14,
    fontFamily: 'Nunito_700Bold',
  },
  shareBtn: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'center',
    gap:            6,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#1f2937',
    marginTop:      4,
  },
  shareBtnText: {
    fontFamily: 'Nunito_600SemiBold',
    fontSize:   13,
    color:      '#c084fc',
  },
});
