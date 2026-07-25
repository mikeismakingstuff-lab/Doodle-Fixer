export interface ThemeColor {
  color: string;
  label: string;
}

/** Dark background presets for the story player. */
export const THEME_COLORS: ThemeColor[] = [
  { color: '#0a0a0a', label: 'Night' },
  { color: '#0d0a1e', label: 'Twilight' },
  { color: '#080f1e', label: 'Ocean' },
  { color: '#0a1a0f', label: 'Forest' },
  { color: '#1c0a06', label: 'Ember' },
  { color: '#061a1a', label: 'Teal' },
  { color: '#1a1506', label: 'Amber' },
  { color: '#12081a', label: 'Grape' },
];

export const DEFAULT_THEME_COLOR = THEME_COLORS[0].color;
