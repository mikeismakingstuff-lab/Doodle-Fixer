/**
 * BrandTitle — "ANI-DOODLES" in the Chewy fairytale font.
 * Each letter has a unique colour and a fixed vertical offset so the word
 * bounces like classic cartoon lettering.
 */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface LetterDef {
  char:  string;
  color: string;
  dy:    number; // translateY offset (positive = down)
}

const LETTERS: LetterDef[] = [
  { char: 'A', color: '#ff6b9d', dy:  0 },
  { char: 'N', color: '#ffd93d', dy: -6 },
  { char: 'I', color: '#6bceff', dy:  4 },
  { char: '-', color: '#5c4f8a', dy:  0 },
  { char: 'D', color: '#6bff9e', dy: -4 },
  { char: 'O', color: '#ffb347', dy:  3 },
  { char: 'O', color: '#ff6b9d', dy: -5 },
  { char: 'D', color: '#ffd93d', dy:  4 },
  { char: 'L', color: '#6bceff', dy: -2 },
  { char: 'E', color: '#c084fc', dy:  5 },
  { char: 'S', color: '#ffb347', dy: -4 },
];

interface Props {
  /** Controls the font size of the letters. Default: 42. */
  fontSize?: number;
}

export default function BrandTitle({ fontSize = 42 }: Props) {
  return (
    <View style={styles.row}>
      {LETTERS.map(({ char, color, dy }, i) => (
        <Text
          key={i}
          style={[
            styles.letter,
            {
              fontSize,
              color,
              transform:         [{ translateY: dy }],
              textShadowColor:   `${color}55`,
              textShadowOffset:  { width: 0, height: 2 },
              textShadowRadius:  6,
            },
          ]}
        >
          {char}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems:    'center',
  },
  letter: {
    fontFamily:         'Chewy_400Regular',
    includeFontPadding: false,
    lineHeight:         undefined,
  },
});
