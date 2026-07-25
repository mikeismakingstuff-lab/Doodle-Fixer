import React, { useState } from 'react';
import {
  Dimensions,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { height: SCREEN_H } = Dimensions.get('window');
const IMAGE_H = Math.round(SCREEN_H * 0.42);

interface Props {
  /** Base64 data URL of the original drawing */
  image: string;
  /** Friendly question string, e.g. "What kind of animal is in your drawing?" */
  question: string;
  /** Multiple-choice answer strings */
  options: string[];
  /** Called with the chosen answer — triggers a follow-up story generation */
  onAnswer: (answer: string) => void;
  /** Skip clarification and let the AI guess */
  onSkip: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];

export default function ClarificationScreen({
  image,
  question,
  options,
  onAnswer,
  onSkip,
}: Props) {
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* ── Drawing preview ── */}
      <View style={[styles.imageArea, { height: IMAGE_H }]}>
        <Image source={{ uri: image }} style={styles.image} resizeMode="contain" />
        {/* Fade into background */}
        <LinearGradient
          colors={['transparent', '#0a0a0a']}
          style={styles.imageFade}
          pointerEvents="none"
        />
      </View>

      {/* ── Question + options ── */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 24 },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Preamble */}
        <Text style={styles.preamble}>
          🎨 Let&rsquo;s make sure your story is perfect!{'\n'}
          I want to play a guessing game…
        </Text>

        {/* Question */}
        <Text style={styles.question}>{question}</Text>

        {/* Radio options */}
        <View style={styles.optionList}>
          {options.map((option, i) => {
            const letter = OPTION_LETTERS[i] ?? String(i + 1);
            const isSelected = selected === option;
            return (
              <TouchableOpacity
                key={option}
                style={[styles.option, isSelected && styles.optionSelected]}
                onPress={() => setSelected(option)}
                activeOpacity={0.75}
              >
                {/* Radio circle */}
                <View
                  style={[
                    styles.radioRing,
                    isSelected && styles.radioRingSelected,
                  ]}
                >
                  {isSelected && <View style={styles.radioDot} />}
                </View>

                {/* Letter badge */}
                <View
                  style={[
                    styles.letterBadge,
                    isSelected && styles.letterBadgeSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.letterText,
                      isSelected && styles.letterTextSelected,
                    ]}
                  >
                    {letter}
                  </Text>
                </View>

                {/* Answer text */}
                <Text
                  style={[
                    styles.optionText,
                    isSelected && styles.optionTextSelected,
                  ]}
                >
                  {option}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Confirm */}
        <TouchableOpacity
          style={[styles.confirmWrap, !selected && styles.confirmWrapDisabled]}
          onPress={() => selected && onAnswer(selected)}
          disabled={!selected}
          activeOpacity={0.85}
        >
          <LinearGradient
            colors={['#9333ea', '#ec4899']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.confirmBtn}
          >
            <Text style={styles.confirmText}>That&rsquo;s it! ✨</Text>
          </LinearGradient>
        </TouchableOpacity>

        {/* Skip */}
        <TouchableOpacity style={styles.skipBtn} onPress={onSkip} activeOpacity={0.7}>
          <Text style={styles.skipText}>Skip — just make up the character</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },

  // Drawing preview
  imageArea: {
    width: '100%',
    backgroundColor: '#111',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageFade: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 100,
  },

  // Scroll content
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 20,
    gap: 0,
  },

  preamble: {
    color: '#c084fc',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 14,
  },
  question: {
    color: '#f3f4f6',
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 28,
    marginBottom: 22,
  },

  // Options
  optionList: {
    gap: 10,
    marginBottom: 28,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#16171f',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 12,
    borderWidth: 1.5,
    borderColor: '#2a2a3e',
  },
  optionSelected: {
    borderColor: '#9333ea',
    backgroundColor: '#1a0f2e',
  },

  radioRing: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#4b5563',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioRingSelected: {
    borderColor: '#9333ea',
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#9333ea',
  },

  letterBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#2a2a3e',
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterBadgeSelected: {
    backgroundColor: '#9333ea',
  },
  letterText: {
    color: '#9ca3af',
    fontSize: 13,
    fontWeight: '700',
  },
  letterTextSelected: {
    color: '#ffffff',
  },

  optionText: {
    flex: 1,
    color: '#d1d5db',
    fontSize: 16,
    fontWeight: '500',
  },
  optionTextSelected: {
    color: '#ffffff',
    fontWeight: '600',
  },

  // Confirm button
  confirmWrap: {
    borderRadius: 18,
    overflow: 'hidden',
    marginBottom: 14,
    shadowColor: '#9333ea',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 6,
  },
  confirmWrapDisabled: {
    opacity: 0.35,
  },
  confirmBtn: {
    paddingVertical: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmText: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '700',
  },

  // Skip
  skipBtn: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  skipText: {
    color: '#4b5563',
    fontSize: 14,
    textDecorationLine: 'underline',
  },
});
