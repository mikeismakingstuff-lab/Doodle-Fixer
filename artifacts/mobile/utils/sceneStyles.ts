/**
 * Scene color themes — ported from CanvasRenderer.js.
 * Used to create 6 distinct visual moods for the story scenes.
 */

export interface SceneStyle {
  label: string;
  gradientColors: [string, string];
  overlayColor: string;
  /** 0-1, how much to dim the image overlay for mood */
  imageDim: number;
}

export const SCENE_STYLES: SceneStyle[] = [
  {
    label: 'Once upon a time...',
    gradientColors: ['#1a0533', '#3b1278'],
    overlayColor: 'rgba(60,20,100,0.3)',
    imageDim: 0.15,
  },
  {
    label: 'The adventure begins',
    gradientColors: ['#0c2340', '#1a5276'],
    overlayColor: 'rgba(10,40,100,0.25)',
    imageDim: 0.1,
  },
  {
    label: 'Into the unknown',
    gradientColors: ['#0d3320', '#1e8449'],
    overlayColor: 'rgba(10,80,30,0.25)',
    imageDim: 0.1,
  },
  {
    label: 'The big moment',
    gradientColors: ['#4a1000', '#c0392b'],
    overlayColor: 'rgba(150,30,10,0.25)',
    imageDim: 0.15,
  },
  {
    label: 'A twist!',
    gradientColors: ['#1a1050', '#7d3c98'],
    overlayColor: 'rgba(80,20,120,0.3)',
    imageDim: 0.2,
  },
  {
    label: 'Happily ever after',
    gradientColors: ['#5d4037', '#ef6c00'],
    overlayColor: 'rgba(220,120,0,0.2)',
    imageDim: 0.1,
  },
];

export const SEG_COLORS = [
  '#f87171',
  '#fb923c',
  '#facc15',
  '#4ade80',
  '#60a5fa',
  '#c084fc',
] as const;
