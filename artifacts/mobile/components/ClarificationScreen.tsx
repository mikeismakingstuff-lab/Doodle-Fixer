import React, { useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { WeightedCandidate } from '@/utils/weightedClassification';

const { height: SCREEN_H } = Dimensions.get('window');
const IMAGE_H = Math.round(SCREEN_H * 0.38);

const NONE_OPTION = 'None of these / Other';
const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

interface Props {
  /** Base64 data URL of the original drawing */
  image: string;
  /** Friendly question string, e.g. "What kind of animal is in your drawing?" */
  question: string;
  /** Weighted candidates, pre-sorted highest → lowest, max 4 */
  candidates: WeightedCandidate[];
  /** Called with the confirmed label — triggers follow-up story generation */
  onAnswer: (answer: string) => void;
  /** Skip clarification and let the AI guess */
  onSkip: () => void;
}

type Phase = 'picking' | 'confirmed';

export default function ClarificationScreen({
  image,
  question,
  candidates,
  onAnswer,
  onSkip,
}: Props) {
  const insets = useSafeAreaInsets();

  const [selected, setSelected]         = useState<string | null>(null);
  const [customText, setCustomText]     = useState('');
  const [phase, setPhase]               = useState<Phase>('picking');
  const [confirmedLabel, setConfirmedLabel] = useState('');
  const callbackFired = useRef(false);

  const isNone      = selected === NONE_OPTION;
  const canConfirm  = selected !== null && (!isNone || customText.trim().length > 0);
  const finalLabel  = isNone ? customText.trim() : (selected ?? '');

  // Fire onAnswer 1.5 s after confirmation overlay appears
  useEffect(() => {
    if (phase === 'confirmed' && !callbackFired.current) {
      callbackFired.current = true;
      const t = setTimeout(() => onAnswer(confirmedLabel), 1500);
      return () => clearTimeout(t);
    }
  }, [phase, confirmedLabel, onAnswer]);

  const handleConfirm = () => {
    if (!canConfirm) return;
    setConfirmedLabel(finalLabel);
    setPhase('confirmed');
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>

      {/* ── Drawing preview ── */}
      <View style={[styles.imageArea, { height: IMAGE_H }]}>
        <Image source={{ uri: image }} style={styles.image} resizeMode="contain" />
        <LinearGradient
          colors={['transparent', '#0a0a0a']}
          style={styles.imageFade}
          pointerEvents="none"
        />
      </View>

      {/* ── Scroll body ── */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 28 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Banner */}
        <View style={styles.bannerWrap}>
          <Text style={styles.bannerEmoji}>🤔</Text>
          <Text style={styles.bannerText}>
            We&apos;re not totally sure!{'\n'}Which of these best matches your image?
          </Text>
        </View>

        {/* Server question */}
        <Text style={styles.question}>{question}</Text>

        {/* Option cards */}
        <View style={styles.optionList}>
          {candidates.map((c, i) => {
            const letter     = OPTION_LETTERS[i] ?? String(i + 1);
            const isSelected = selected === c.label;
            return (
              <TouchableOpacity
                key={c.label}
                style={[styles.option, isSelected && styles.optionSelected]}
                onPress={() => setSelected(c.label)}
                activeOpacity={0.75}
              >
                {/* Radio */}
                <View style={[styles.radioRing, isSelected && styles.radioRingOn]}>
                  {isSelected && <View style={styles.radioDot} />}
                </View>

                {/* Letter badge */}
                <View style={[styles.badge, isSelected && styles.badgeOn]}>
                  <Text style={[styles.badgeText, isSelected && styles.badgeTextOn]}>
                    {letter}
                  </Text>
                </View>

                {/* Label */}
                <Text style={[styles.optionLabel, isSelected && styles.optionLabelOn]}
                  numberOfLines={1}>
                  {c.label}
                </Text>

                {/* Confidence % */}
                <Text style={[styles.pct, isSelected && styles.pctOn]}>{c.pct}</Text>
              </TouchableOpacity>
            );
          })}

          {/* None of these / Other */}
          {(() => {
            const isSelected = selected === NONE_OPTION;
            return (
              <TouchableOpacity
                key={NONE_OPTION}
                style={[styles.option, styles.optionNone, isSelected && styles.optionSelected]}
                onPress={() => setSelected(NONE_OPTION)}
                activeOpacity={0.75}
              >
                <View style={[styles.radioRing, isSelected && styles.radioRingOn]}>
                  {isSelected && <View style={styles.radioDot} />}
                </View>
                <View style={[styles.badge, styles.badgeNone, isSelected && styles.badgeOn]}>
                  <Text style={[styles.badgeText, isSelected && styles.badgeTextOn]}>?</Text>
                </View>
                <Text style={[styles.optionLabel, styles.optionLabelNone, isSelected && styles.optionLabelOn]}>
                  {NONE_OPTION}
                </Text>
              </TouchableOpacity>
            );
          })()}
        </View>

        {/* Custom-label input (visible when None of these is selected) */}
        {isNone && (
          <View style={styles.customWrap}>
            <TextInput
              style={styles.customInput}
              placeholder="Type the correct label…"
              placeholderTextColor="#4b5563"
              value={customText}
              onChangeText={setCustomText}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handleConfirm}
            />
          </View>
        )}

        {/* Confirm */}
        <TouchableOpacity
          style={[styles.confirmWrap, !canConfirm && styles.confirmWrapOff]}
          onPress={handleConfirm}
          disabled={!canConfirm}
          activeOpacity={0.85}
        >
          <LinearGradient
            colors={['#9333ea', '#ec4899']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.confirmBtn}
          >
            <Text style={styles.confirmText}>That&apos;s it! ✨</Text>
          </LinearGradient>
        </TouchableOpacity>

        {/* Skip */}
        <TouchableOpacity style={styles.skipBtn} onPress={onSkip} activeOpacity={0.7}>
          <Text style={styles.skipText}>Skip — just make up the character</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* ── Confirmation overlay ── */}
      {phase === 'confirmed' && (
        <View style={styles.overlay}>
          <LinearGradient
            colors={['#1a0533cc', '#0a0a0aee']}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.overlayCard}>
            <Text style={styles.overlayEmoji}>🎉</Text>
            <Text style={styles.overlayTitle}>Thanks for confirming!</Text>
            <Text style={styles.overlaySub}>
              Saved as{' '}
              <Text style={styles.overlayLabel}>&ldquo;{confirmedLabel}&rdquo;</Text>
            </Text>
            <Text style={styles.overlayHint}>Generating your story…</Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },

  // Image area
  imageArea: {
    width: '100%',
    backgroundColor: '#111',
    overflow: 'hidden',
  },
  image: { width: '100%', height: '100%' },
  imageFade: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    height: 90,
  },

  // Scroll
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 22,
    paddingTop: 18,
  },

  // Banner
  bannerWrap: {
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  bannerEmoji: { fontSize: 30 },
  bannerText: {
    color: '#c084fc',
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 22,
  },

  // Server question
  question: {
    color: '#f3f4f6',
    fontSize: 19,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 26,
    marginBottom: 18,
  },

  // Options
  optionList: { gap: 8, marginBottom: 14 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#16171f',
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 14,
    gap: 10,
    borderWidth: 1.5,
    borderColor: '#2a2a3e',
  },
  optionSelected: {
    borderColor: '#9333ea',
    backgroundColor: '#1a0f2e',
  },
  optionNone: { borderStyle: 'dashed' },

  // Radio
  radioRing: {
    width: 18, height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#4b5563',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioRingOn:  { borderColor: '#9333ea' },
  radioDot: {
    width: 8, height: 8,
    borderRadius: 4,
    backgroundColor: '#9333ea',
  },

  // Badge
  badge: {
    width: 26, height: 26,
    borderRadius: 7,
    backgroundColor: '#2a2a3e',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeOn:      { backgroundColor: '#9333ea' },
  badgeNone:    { backgroundColor: '#1f2937' },
  badgeText:    { color: '#9ca3af', fontSize: 12, fontWeight: '700' },
  badgeTextOn:  { color: '#fff' },

  // Option label
  optionLabel:      { flex: 1, color: '#d1d5db', fontSize: 15, fontWeight: '500' },
  optionLabelOn:    { color: '#fff', fontWeight: '600' },
  optionLabelNone:  { color: '#6b7280', fontStyle: 'italic' },

  // Confidence %
  pct:   { color: '#6b7280', fontSize: 12, fontWeight: '600', minWidth: 36, textAlign: 'right' },
  pctOn: { color: '#c084fc' },

  // Custom input
  customWrap: {
    marginBottom: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#9333ea',
    backgroundColor: '#16171f',
    overflow: 'hidden',
  },
  customInput: {
    color: '#f3f4f6',
    fontSize: 15,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },

  // Confirm
  confirmWrap: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 12,
    shadowColor: '#9333ea',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 6,
  },
  confirmWrapOff: { opacity: 0.32 },
  confirmBtn: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  confirmText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  // Skip
  skipBtn: { alignItems: 'center', paddingVertical: 10 },
  skipText: { color: '#4b5563', fontSize: 13, textDecorationLine: 'underline' },

  // Confirmation overlay
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 50,
  },
  overlayCard: {
    backgroundColor: '#1a0533',
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 32,
    borderWidth: 1,
    borderColor: '#7c3aed',
    shadowColor: '#9333ea',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 24,
    elevation: 12,
  },
  overlayEmoji:  { fontSize: 48 },
  overlayTitle:  { color: '#e9d5ff', fontSize: 20, fontWeight: '800', textAlign: 'center' },
  overlaySub:    { color: '#d1d5db', fontSize: 15, textAlign: 'center' },
  overlayLabel:  { color: '#c084fc', fontWeight: '700' },
  overlayHint:   { color: '#6b7280', fontSize: 13, marginTop: 4 },
});
