/**
 * AnimationDemo — React Native port of the original HTML Canvas AnimationEngine.
 * Uses react-native-svg + requestAnimationFrame for a faithful FK stick figure.
 * Actions: IDLE, WALK, JUMP, WAG_TAIL with smooth sine-wave transitions.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Dimensions, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Circle, Line, Svg } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width: SCREEN_W } = Dimensions.get('window');
const SVG_SIZE = Math.min(SCREEN_W - 48, 300);
const CX = SVG_SIZE / 2;      // pelvis anchor X
const CY = SVG_SIZE * 0.62;   // pelvis anchor Y
const DEG = Math.PI / 180;

type Action = 'IDLE' | 'WALK' | 'JUMP' | 'WAG_TAIL';

interface LimbData {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  width: number;
}

interface HeadData {
  cx: number;
  cy: number;
  r: number;
}

interface FigureData {
  limbs: LimbData[];
  head: HeadData;
}

/** Compute full stick-figure geometry from time + action using FK + sine waves. */
function computeFigure(
  time: number,
  action: Action,
  intensity: number,
  speed: number,
): FigureData {
  const t = time * speed;
  const PI2 = Math.PI * 2;

  // --- body ---
  let bodyBob = 0;
  if (action === 'WALK') bodyBob = Math.sin(t * PI2 * 2) * 2.5 * intensity;
  else if (action === 'IDLE') bodyBob = Math.sin(t * PI2 * 0.5) * 1.5 * intensity;
  else if (action === 'JUMP') bodyBob = -Math.abs(Math.sin(t * PI2)) * 7 * intensity;

  const pelvisX = CX;
  const pelvisY = CY + bodyBob;
  const bodyLen = SVG_SIZE * 0.24;
  const bodyAngle = -Math.PI / 2; // pointing up in screen coords
  const bodyTipX = pelvisX + Math.cos(bodyAngle) * bodyLen;
  const bodyTipY = pelvisY + Math.sin(bodyAngle) * bodyLen;

  // --- head ---
  const headR = SVG_SIZE * 0.07;
  let headSway = 0;
  if (action === 'WAG_TAIL') headSway = Math.sin(t * PI2 * 0.5) * 0.15 * intensity;
  else if (action === 'IDLE') headSway = Math.sin(t * PI2 * 0.3) * 0.07 * intensity;
  const headX = bodyTipX + Math.cos(bodyAngle + headSway) * headR;
  const headY = bodyTipY + Math.sin(bodyAngle + headSway) * headR;

  // --- arms (attach 65% up body) ---
  const armFrac = 0.65;
  const armAttachX = pelvisX + Math.cos(bodyAngle) * bodyLen * armFrac;
  const armAttachY = pelvisY + Math.sin(bodyAngle) * bodyLen * armFrac;
  const armLen = SVG_SIZE * 0.13;

  let armSwing = 0;
  if (action === 'WALK') armSwing = Math.sin(t * PI2 + Math.PI) * 0.65 * intensity;
  else if (action === 'JUMP') armSwing = -Math.abs(Math.sin(t * PI2)) * 1.3 * intensity;
  else if (action === 'IDLE') armSwing = Math.sin(t * PI2 * 0.3) * 0.12 * intensity;

  // left arm: base 150°, right arm: base 30° (screen coords)
  const armLA = 150 * DEG + armSwing;
  const armRA = 30 * DEG - armSwing;
  const armLTipX = armAttachX + Math.cos(armLA) * armLen;
  const armLTipY = armAttachY + Math.sin(armLA) * armLen;
  const armRTipX = armAttachX + Math.cos(armRA) * armLen;
  const armRTipY = armAttachY + Math.sin(armRA) * armLen;

  // --- legs (from pelvis) ---
  const legLen = SVG_SIZE * 0.2;
  let legLSwing = 0;
  let legRSwing = 0;
  if (action === 'WALK') {
    legLSwing = Math.sin(t * PI2) * 0.65 * intensity;
    legRSwing = Math.sin(t * PI2 + Math.PI) * 0.65 * intensity;
  } else if (action === 'JUMP') {
    const p = Math.abs(Math.sin(t * PI2));
    legLSwing = p * 0.9 * intensity;
    legRSwing = p * 0.9 * intensity;
  } else if (action === 'IDLE') {
    legLSwing = Math.sin(t * PI2 * 0.5) * 0.07 * intensity;
    legRSwing = Math.sin(t * PI2 * 0.5 + 0.5) * 0.07 * intensity;
  }

  // left leg: base 135°, right leg: base 45°
  const legLA = 135 * DEG + legLSwing;
  const legRA = 45 * DEG - legRSwing;
  const legLTipX = pelvisX + Math.cos(legLA) * legLen;
  const legLTipY = pelvisY + Math.sin(legLA) * legLen;
  const legRTipX = pelvisX + Math.cos(legRA) * legLen;
  const legRTipY = pelvisY + Math.sin(legRA) * legLen;

  // --- tail (from pelvis going backward ≈ 175°) ---
  const tailLen = SVG_SIZE * 0.16;
  let tailWag = 0;
  if (action === 'WAG_TAIL') tailWag = Math.sin(t * PI2 * 2) * 1.2 * intensity;
  else if (action === 'IDLE') tailWag = Math.sin(t * PI2 * 0.75) * 0.15 * intensity;
  else if (action === 'WALK') tailWag = Math.sin(t * PI2) * 0.3 * intensity;

  const tailA = 175 * DEG + tailWag;
  const tailTipX = pelvisX + Math.cos(tailA) * tailLen;
  const tailTipY = pelvisY + Math.sin(tailA) * tailLen;

  const w = SVG_SIZE; // shorthand for stroke widths
  return {
    limbs: [
      // Drawn back-to-front: legs, tail, body, arms
      { x1: pelvisX, y1: pelvisY, x2: legLTipX, y2: legLTipY, color: '#a855f7', width: w * 0.044 },
      { x1: pelvisX, y1: pelvisY, x2: legRTipX, y2: legRTipY, color: '#a855f7', width: w * 0.044 },
      { x1: pelvisX, y1: pelvisY, x2: tailTipX, y2: tailTipY, color: '#d8b4fe', width: w * 0.027 },
      { x1: pelvisX, y1: pelvisY, x2: bodyTipX, y2: bodyTipY, color: '#9333ea', width: w * 0.054 },
      { x1: armAttachX, y1: armAttachY, x2: armLTipX, y2: armLTipY, color: '#c084fc', width: w * 0.036 },
      { x1: armAttachX, y1: armAttachY, x2: armRTipX, y2: armRTipY, color: '#c084fc', width: w * 0.036 },
    ],
    head: { cx: headX, cy: headY, r: headR },
  };
}

const CONTROLS: { action: Action; label: string; intensity: number; speed: number }[] = [
  { action: 'IDLE', label: 'Idle', intensity: 1.0, speed: 1.0 },
  { action: 'WALK', label: 'Walk', intensity: 1.2, speed: 1.5 },
  { action: 'JUMP', label: 'Jump', intensity: 1.5, speed: 1.2 },
  { action: 'WAG_TAIL', label: 'Wag Tail', intensity: 1.5, speed: 2.0 },
];

interface Props {
  onClose: () => void;
}

export default function AnimationDemo({ onClose }: Props) {
  const insets = useSafeAreaInsets();
  const [time, setTime] = useState(0);
  const [action, setAction] = useState<Action>('IDLE');
  const [intensity, setIntensity] = useState(1.0);
  const [speed, setSpeed] = useState(1.0);
  const lastTsRef = useRef<number | null>(null);
  const frameRef = useRef<number>(0);

  useEffect(() => {
    const loop = (ts: number) => {
      if (lastTsRef.current !== null) {
        const dt = (ts - lastTsRef.current) / 1000;
        setTime((prev) => prev + dt);
      }
      lastTsRef.current = ts;
      frameRef.current = requestAnimationFrame(loop);
    };
    frameRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameRef.current);
  }, []);

  const trigger = useCallback((ctrl: typeof CONTROLS[0]) => {
    setAction(ctrl.action);
    setIntensity(ctrl.intensity);
    setSpeed(ctrl.speed);
  }, []);

  const { limbs, head } = computeFigure(time, action, intensity, speed);

  return (
    <View style={[styles.container, { paddingTop: insets.top + 4 }]}>
      <TouchableOpacity onPress={onClose} style={styles.backBtn} activeOpacity={0.7}>
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Animation Engine</Text>
      <Text style={styles.subtitle}>Forward Kinematics · Sine Wave Deformation</Text>

      <View style={styles.canvas}>
        <Svg width={SVG_SIZE} height={SVG_SIZE}>
          {limbs.map((limb, i) => (
            <Line
              key={i}
              x1={limb.x1}
              y1={limb.y1}
              x2={limb.x2}
              y2={limb.y2}
              stroke={limb.color}
              strokeWidth={limb.width}
              strokeLinecap="round"
            />
          ))}
          <Circle
            cx={head.cx}
            cy={head.cy}
            r={head.r}
            fill="#ec4899"
            stroke="#f9a8d4"
            strokeWidth={SVG_SIZE * 0.01}
          />
        </Svg>
      </View>

      <Text style={styles.actionLabel}>
        {CONTROLS.find((c) => c.action === action)?.label ?? action}
      </Text>

      <View style={styles.controls}>
        {CONTROLS.map((ctrl) => (
          <TouchableOpacity
            key={ctrl.action}
            style={[
              styles.ctrlBtn,
              action === ctrl.action &&
                (ctrl.action === 'WAG_TAIL' ? styles.ctrlBtnPink : styles.ctrlBtnPurple),
            ]}
            onPress={() => trigger(ctrl)}
            activeOpacity={0.75}
          >
            <Text style={styles.ctrlBtnText}>{ctrl.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  backBtn: {
    alignSelf: 'flex-start',
    paddingVertical: 10,
    paddingRight: 20,
  },
  backText: {
    color: '#9ca3af',
    fontSize: 16,
  },
  title: {
    color: '#c084fc',
    fontSize: 22,
    fontWeight: '700',
    marginTop: 12,
  },
  subtitle: {
    color: '#4b5563',
    fontSize: 13,
    marginTop: 4,
    marginBottom: 20,
  },
  canvas: {
    backgroundColor: '#070710',
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#1f1f3a',
    overflow: 'hidden',
    shadowColor: '#9333ea',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  actionLabel: {
    color: '#d8b4fe',
    fontSize: 15,
    fontWeight: '600',
    marginTop: 22,
    marginBottom: 12,
  },
  controls: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },
  ctrlBtn: {
    backgroundColor: '#1a1a2e',
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#2a2a4a',
  },
  ctrlBtnPurple: {
    backgroundColor: '#7c3aed',
    borderColor: '#9333ea',
  },
  ctrlBtnPink: {
    backgroundColor: '#be185d',
    borderColor: '#ec4899',
  },
  ctrlBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
});
