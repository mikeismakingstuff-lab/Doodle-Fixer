/**
 * WallpaperBackground
 * A repeating staggered grid of cute animal/creature emoji rendered at low
 * opacity — gives the home screen a playful, wholesome wallpaper texture.
 * Uses flexDirection rows so the layout engine handles tiling; no absolute
 * position math needed. pointerEvents="none" so it never blocks interaction.
 */
import React, { useMemo } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';

const AVATARS = [
  '🐱','🐶','🦊','🐸','🦄','🐰','🐼','🐨','🦋','🐲',
  '🦁','🐯','🦝','🐙','🐬','🦜','🐧','🦔','🦘','🐻',
  '🦀','🐳','🦆','🦉','🐺','🦓','🦒','🐘','🦏','🐊',
];

const CELL = 66; // px per cell
const EMOJI_SIZE = 26;

export default function WallpaperBackground() {
  const { width, height } = useWindowDimensions();

  const cols = Math.ceil(width  / CELL) + 2;
  const rows = Math.ceil(height / CELL) + 2;

  const grid = useMemo(() => {
    return Array.from({ length: rows }, (_, row) =>
      Array.from({ length: cols }, (_, col) => ({
        emoji: AVATARS[(row * cols + col) % AVATARS.length]!,
        key:   `${row}-${col}`,
      })),
    );
  }, [rows, cols]);

  return (
    <View style={[StyleSheet.absoluteFill, styles.wrap]} pointerEvents="none">
      {grid.map((rowItems, row) => (
        <View
          key={row}
          style={[styles.row, row % 2 === 1 && { marginLeft: CELL / 2 }]}
        >
          {rowItems.map(({ emoji, key }) => (
            <Text key={key} style={styles.emoji}>{emoji}</Text>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: 'hidden',
    opacity:  0.09,
  },
  row: {
    flexDirection: 'row',
    height: CELL,
    alignItems: 'center',
  },
  emoji: {
    width:    CELL,
    fontSize: EMOJI_SIZE,
    textAlign: 'center',
  },
});
