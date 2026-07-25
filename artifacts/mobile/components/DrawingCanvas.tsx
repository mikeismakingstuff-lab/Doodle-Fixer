/**
 * DrawingCanvas — web platform (Expo web / React Native Web)
 *
 * Uses a real HTML5 <canvas> element directly. React Native Web renders View as
 * a <div>, so DOM children created with React.createElement work fine here.
 * Metro resolves this file preferentially on web over DrawingCanvas.tsx.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  LayoutChangeEvent,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface Props {
  onDone: (dataUrl: string) => void;
  onCancel: () => void;
}

const SWATCH_COLORS = ['#1a1a1a', '#dc2626', '#2563eb', '#16a34a', '#ea580c', '#9333ea'];
const DPR = typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1;

// ── Helpers ───────────────────────────────────────────────────────────────────

function applyCtxStyle(
  ctx: CanvasRenderingContext2D,
  color: string,
  brushSize: number,
  isEraser: boolean,
) {
  ctx.lineCap    = 'round';
  ctx.lineJoin   = 'round';
  ctx.strokeStyle = isEraser ? '#ffffff' : color;
  ctx.fillStyle   = isEraser ? '#ffffff' : color;
  ctx.lineWidth  = brushSize;
}

function getEventPos(
  canvas: HTMLCanvasElement,
  e: MouseEvent | TouchEvent,
): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  const src  = 'touches' in e ? e.touches[0] : e;
  return { x: src.clientX - rect.left, y: src.clientY - rect.top };
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function DrawingCanvas({ onDone, onCancel }: Props) {
  const insets = useSafeAreaInsets();

  const canvasRef  = useRef<HTMLCanvasElement | null>(null);
  const isDrawing  = useRef(false);
  const lastPos    = useRef({ x: 0, y: 0 });
  const history    = useRef<ImageData[]>([]);
  // Mirror current tool state in refs so DOM event listeners always see fresh values
  const colorRef     = useRef('#1a1a1a');
  const brushSizeRef = useRef(6);
  const isEraserRef  = useRef(false);

  const [color,     setColor]     = useState('#1a1a1a');
  const [brushSize, setBrushSize] = useState(6);
  const [isEraser,  setIsEraser]  = useState(false);

  // Keep refs in sync with state (used by DOM event handlers)
  useEffect(() => { colorRef.current     = color;     }, [color]);
  useEffect(() => { brushSizeRef.current = brushSize; }, [brushSize]);
  useEffect(() => { isEraserRef.current  = isEraser;  }, [isEraser]);

  // Update canvas context style whenever tool state changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    applyCtxStyle(ctx, color, brushSize, isEraser);
  }, [color, brushSize, isEraser]);

  // ── Canvas size → init drawing surface ─────────────────────────────────────
  const initCanvas = useCallback((w: number, h: number) => {
    const canvas = canvasRef.current;
    if (!canvas || w === 0 || h === 0) return;

    // Snapshot existing content before resizing
    const tmp = document.createElement('canvas');
    tmp.width  = canvas.width;
    tmp.height = canvas.height;
    if (canvas.width > 0 && canvas.height > 0) {
      tmp.getContext('2d')?.drawImage(canvas, 0, 0);
    }

    canvas.width  = Math.round(w * DPR);
    canvas.height = Math.round(h * DPR);

    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);

    if (tmp.width > 0 && tmp.height > 0) {
      ctx.drawImage(tmp, 0, 0, w, h);
    }

    applyCtxStyle(ctx, colorRef.current, brushSizeRef.current, isEraserRef.current);
  }, []);

  const handleLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    initCanvas(width, height);
  }, [initCanvas]);

  // ── DOM event listeners (attached once, read from refs for current tool) ───
  const attachListeners = useCallback((canvas: HTMLCanvasElement) => {
    const startDraw = (e: MouseEvent | TouchEvent) => {
      e.preventDefault();
      isDrawing.current = true;
      const pos = getEventPos(canvas, e);
      lastPos.current = pos;

      const ctx = canvas.getContext('2d')!;
      applyCtxStyle(ctx, colorRef.current, brushSizeRef.current, isEraserRef.current);
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
    };

    const moveDraw = (e: MouseEvent | TouchEvent) => {
      if (!isDrawing.current) return;
      e.preventDefault();
      const pos = getEventPos(canvas, e);
      const ctx = canvas.getContext('2d')!;
      applyCtxStyle(ctx, colorRef.current, brushSizeRef.current, isEraserRef.current);
      ctx.beginPath();
      ctx.moveTo(lastPos.current.x, lastPos.current.y);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      lastPos.current = pos;
    };

    const endDraw = (e: Event) => {
      if (!isDrawing.current) return;
      e.preventDefault();
      isDrawing.current = false;
      const ctx = canvas.getContext('2d')!;
      const snap = ctx.getImageData(0, 0, canvas.width, canvas.height);
      history.current.push(snap);
      if (history.current.length > 20) history.current.shift();
    };

    canvas.addEventListener('mousedown',  startDraw);
    canvas.addEventListener('mousemove',  moveDraw);
    canvas.addEventListener('mouseup',    endDraw);
    canvas.addEventListener('mouseleave', endDraw);
    canvas.addEventListener('touchstart',  startDraw as EventListener, { passive: false });
    canvas.addEventListener('touchmove',   moveDraw  as EventListener, { passive: false });
    canvas.addEventListener('touchend',    endDraw,                    { passive: false });
    canvas.addEventListener('touchcancel', endDraw);

    return () => {
      canvas.removeEventListener('mousedown',  startDraw);
      canvas.removeEventListener('mousemove',  moveDraw);
      canvas.removeEventListener('mouseup',    endDraw);
      canvas.removeEventListener('mouseleave', endDraw);
      canvas.removeEventListener('touchstart',  startDraw as EventListener);
      canvas.removeEventListener('touchmove',   moveDraw  as EventListener);
      canvas.removeEventListener('touchend',    endDraw);
      canvas.removeEventListener('touchcancel', endDraw);
    };
  }, []);

  // Callback ref — fires when the canvas DOM element is mounted/unmounted
  const setCanvasRef = useCallback((el: HTMLCanvasElement | null) => {
    canvasRef.current = el;
    if (el) return attachListeners(el);
  }, [attachListeners]);

  // ── Toolbar actions ─────────────────────────────────────────────────────────
  const handleUndo = () => {
    const canvas = canvasRef.current;
    if (!canvas || history.current.length === 0) return;
    const ctx = canvas.getContext('2d')!;
    ctx.putImageData(history.current.pop()!, 0, 0);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width / DPR, canvas.height / DPR);
    history.current = [];
  };

  const handleDone = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    onDone(canvas.toDataURL('image/png'));
  };

  const selectColor = (c: string) => {
    setColor(c);
    setIsEraser(false);
  };

  const toggleEraser = () => setIsEraser((v) => !v);

  // ── Render ──────────────────────────────────────────────────────────────────
  // Use React.createElement('canvas') so React Native Web doesn't complain about
  // an unrecognised component.  This renders a real <canvas> DOM element.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const CanvasEl = 'canvas' as any;

  return (
    <View style={[StyleSheet.absoluteFill, styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>

      {/* ── Top bar ── */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.cancelBtn} onPress={onCancel} activeOpacity={0.8}>
          <Text style={styles.cancelText}>✕ Cancel</Text>
        </TouchableOpacity>

        <Text style={styles.title} numberOfLines={1}>✏️ Draw Your Character</Text>

        <TouchableOpacity onPress={handleDone} activeOpacity={0.85}>
          <LinearGradient colors={['#9333ea', '#7c3aed']} style={styles.doneBtn}>
            <Text style={styles.doneText}>Done ✓</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* ── Canvas area ── */}
      <View style={styles.canvasArea} onLayout={handleLayout}>
        <CanvasEl
          ref={setCanvasRef}
          style={{
            position: 'absolute',
            top: 0, left: 0, right: 0, bottom: 0,
            width: '100%',
            height: '100%',
            display: 'block',
            cursor: isEraser ? 'cell' : 'crosshair',
            touchAction: 'none',
            background: '#ffffff',
          }}
        />
      </View>

      {/* ── Toolbar ── */}
      <View style={[styles.toolbar, { paddingBottom: 8 }]}>
        {/* Row 1: colour swatches + undo */}
        <View style={styles.row}>
          {SWATCH_COLORS.map((c) => (
            <TouchableOpacity
              key={c}
              style={[
                styles.swatch,
                { backgroundColor: c },
                !isEraser && color === c && styles.swatchActive,
              ]}
              onPress={() => selectColor(c)}
              activeOpacity={0.8}
            />
          ))}
          <View style={{ flex: 1 }} />
          <TouchableOpacity style={styles.toolBtn} onPress={handleUndo} activeOpacity={0.8}>
            <Text style={styles.toolBtnText}>↩ Undo</Text>
          </TouchableOpacity>
        </View>

        {/* Row 2: brush size + eraser + clear */}
        <View style={styles.row}>
          <Text style={styles.sizeLabel}>Size</Text>
          {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
          {React.createElement('input' as any, {
            type: 'range',
            min: 2,
            max: 24,
            value: brushSize,
            onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
              setBrushSize(Number(e.target.value)),
            style: {
              flex: 1,
              margin: '0 8px',
              accentColor: '#9333ea',
              cursor: 'pointer',
            },
          })}
          <Text style={styles.sizeLabelVal}>{brushSize}</Text>
          <TouchableOpacity
            style={[styles.toolBtn, isEraser && styles.toolBtnActive]}
            onPress={toggleEraser}
            activeOpacity={0.8}
          >
            <Text style={[styles.toolBtnText, isEraser && styles.toolBtnActiveText]}>
              ⬜ Erase
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.toolBtn} onPress={handleClear} activeOpacity={0.8}>
            <Text style={styles.toolBtnText}>🗑 Clear</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#111827',
    flexDirection: 'column',
  },

  // Top bar
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#1a1a2e',
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a4a',
    gap: 8,
  },
  cancelBtn: {
    borderWidth: 1,
    borderColor: '#374151',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  cancelText: { color: '#9ca3af', fontSize: 13, fontWeight: '600' },
  title:      { color: '#e9d5ff', fontSize: 14, fontWeight: '700', flex: 1, textAlign: 'center' },
  doneBtn:    { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10 },
  doneText:   { color: '#fff', fontSize: 13, fontWeight: '700' },

  // Canvas
  canvasArea: {
    flex: 1,
    backgroundColor: '#ffffff',
    position: 'relative',
  },

  // Toolbar
  toolbar: {
    backgroundColor: '#111827',
    borderTopWidth: 1,
    borderTopColor: '#1f2937',
    paddingHorizontal: 14,
    paddingTop: 10,
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  // Colour swatches
  swatch: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  swatchActive: {
    borderColor: '#c084fc',
    transform: [{ scale: 1.2 }],
  },

  // Tool buttons
  toolBtn: {
    backgroundColor: '#1f2937',
    borderWidth: 1,
    borderColor: '#374151',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  toolBtnActive:     { borderColor: '#9333ea', backgroundColor: '#1a0f2e' },
  toolBtnText:       { color: '#d1d5db', fontSize: 12, fontWeight: '600' },
  toolBtnActiveText: { color: '#e9d5ff' },

  // Brush size
  sizeLabel:    { color: '#6b7280', fontSize: 12, flexShrink: 0 },
  sizeLabelVal: { color: '#6b7280', fontSize: 12, minWidth: 18, textAlign: 'right', flexShrink: 0 },
});
