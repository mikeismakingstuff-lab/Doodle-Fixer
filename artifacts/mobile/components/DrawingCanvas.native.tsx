import React, { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import WebView, { WebViewMessageEvent } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface Props {
  onDone: (dataUrl: string) => void;
  onCancel: () => void;
}

// ── Inline HTML page ──────────────────────────────────────────────────────────
// Self-contained HTML5 canvas drawing surface. Communicates back via postMessage:
//   • data URL string  → user tapped Done
//   • 'CANCEL'         → user tapped Cancel
const CANVAS_HTML = `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:100%;height:100%;overflow:hidden;background:#111;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif}
body{display:flex;flex-direction:column}

/* Top bar */
#top{display:flex;align-items:center;justify-content:space-between;padding:10px 14px;
  background:#1a1a2e;border-bottom:1px solid #2a2a4a;flex-shrink:0;gap:8px}
#cancelBtn{background:none;border:1px solid #374151;color:#9ca3af;font-size:13px;
  font-weight:600;padding:8px 14px;border-radius:10px;cursor:pointer;flex-shrink:0}
#cancelBtn:active{background:#1f2937}
#title{color:#e9d5ff;font-size:14px;font-weight:700;text-align:center;flex:1}
#doneBtn{background:#9333ea;border:none;color:#fff;font-size:13px;font-weight:700;
  padding:8px 16px;border-radius:10px;cursor:pointer;flex-shrink:0;
  box-shadow:0 0 14px #9333ea88}
#doneBtn:active{background:#7c3aed}

/* Canvas area */
#canvasWrap{flex:1;position:relative;overflow:hidden;background:#fff}
canvas{position:absolute;top:0;left:0;touch-action:none;cursor:crosshair}

/* Toolbar */
#toolbar{background:#111827;border-top:1px solid #1f2937;padding:10px 14px 14px;
  display:flex;flex-direction:column;gap:10px;flex-shrink:0}
.row{display:flex;align-items:center;gap:8px}
.swatch{width:28px;height:28px;border-radius:50%;border:2px solid transparent;
  cursor:pointer;flex-shrink:0;transition:transform 0.1s,border-color 0.1s}
.swatch.active{border-color:#c084fc;transform:scale(1.25)}
.btn{background:#1f2937;border:1px solid #374151;color:#d1d5db;font-size:12px;
  font-weight:600;padding:6px 11px;border-radius:8px;cursor:pointer;flex-shrink:0;
  white-space:nowrap}
.btn:active{background:#374151}
.btn.active{border-color:#c084fc;color:#e9d5ff}
#sizeSlider{flex:1;accent-color:#9333ea;cursor:pointer;height:4px}
.size-label{color:#6b7280;font-size:12px;min-width:18px;text-align:right}
.spacer{flex:1}
</style>
</head>
<body>

<div id="top">
  <button id="cancelBtn">✕ Cancel</button>
  <span id="title">✏️ Draw Your Character</span>
  <button id="doneBtn">Done ✓</button>
</div>

<div id="canvasWrap">
  <canvas id="c"></canvas>
</div>

<div id="toolbar">
  <!-- Row 1: colour swatches + undo -->
  <div class="row">
    <div class="swatch active" data-color="#1a1a1a" style="background:#1a1a1a" title="Black"></div>
    <div class="swatch" data-color="#dc2626" style="background:#dc2626" title="Red"></div>
    <div class="swatch" data-color="#2563eb" style="background:#2563eb" title="Blue"></div>
    <div class="swatch" data-color="#16a34a" style="background:#16a34a" title="Green"></div>
    <div class="swatch" data-color="#ea580c" style="background:#ea580c" title="Orange"></div>
    <div class="swatch" data-color="#9333ea" style="background:#9333ea" title="Purple"></div>
    <div class="spacer"></div>
    <button class="btn" id="undoBtn">↩ Undo</button>
  </div>
  <!-- Row 2: size slider + eraser + clear -->
  <div class="row">
    <span style="color:#6b7280;font-size:12px;flex-shrink:0">Size</span>
    <input type="range" id="sizeSlider" min="2" max="24" value="6">
    <span class="size-label" id="sizeLabel">6</span>
    <button class="btn" id="eraserBtn">⬜ Erase</button>
    <button class="btn" id="clearBtn">🗑 Clear</button>
  </div>
</div>

<script>
const canvas = document.getElementById('c');
const wrap   = document.getElementById('canvasWrap');
const ctx    = canvas.getContext('2d');
const DPR    = window.devicePixelRatio || 1;

let color     = '#1a1a1a';
let brushSize = 6;
let isEraser  = false;
let isDrawing = false;
let lastX = 0, lastY = 0;
let history = [];   // ImageData snapshots (up to 20)

// ── Canvas sizing ─────────────────────────────────────────────────────────────
function resize() {
  const w = wrap.clientWidth;
  const h = wrap.clientHeight;
  if (!w || !h) return;

  // Snapshot current pixels before resize
  const tmp = document.createElement('canvas');
  tmp.width  = canvas.width;
  tmp.height = canvas.height;
  if (canvas.width > 0 && canvas.height > 0) {
    tmp.getContext('2d').drawImage(canvas, 0, 0);
  }

  canvas.width  = Math.round(w * DPR);
  canvas.height = Math.round(h * DPR);
  canvas.style.width  = w + 'px';
  canvas.style.height = h + 'px';

  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  if (tmp.width > 0 && tmp.height > 0) {
    ctx.drawImage(tmp, 0, 0, w, h);
  }

  applyCtxStyle();
}

function applyCtxStyle() {
  ctx.lineCap    = 'round';
  ctx.lineJoin   = 'round';
  ctx.strokeStyle = isEraser ? '#ffffff' : color;
  ctx.lineWidth  = brushSize;
}

// ── Pointer helpers ───────────────────────────────────────────────────────────
function getPos(e) {
  const rect = canvas.getBoundingClientRect();
  const src  = e.touches ? e.touches[0] : e;
  return { x: src.clientX - rect.left, y: src.clientY - rect.top };
}

function saveSnapshot() {
  history.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
  if (history.length > 20) history.shift();
}

// ── Drawing ───────────────────────────────────────────────────────────────────
function onStart(e) {
  e.preventDefault();
  isDrawing = true;
  const { x, y } = getPos(e);
  lastX = x; lastY = y;
  // Draw a dot on tap with no drag
  ctx.beginPath();
  ctx.arc(x, y, ctx.lineWidth / 2, 0, Math.PI * 2);
  ctx.fillStyle = ctx.strokeStyle;
  ctx.fill();
}

function onMove(e) {
  if (!isDrawing) return;
  e.preventDefault();
  const { x, y } = getPos(e);
  ctx.beginPath();
  ctx.moveTo(lastX, lastY);
  ctx.lineTo(x, y);
  ctx.stroke();
  lastX = x; lastY = y;
}

function onEnd(e) {
  if (!isDrawing) return;
  e.preventDefault();
  isDrawing = false;
  saveSnapshot();
}

// Touch
canvas.addEventListener('touchstart',  onStart, { passive: false });
canvas.addEventListener('touchmove',   onMove,  { passive: false });
canvas.addEventListener('touchend',    onEnd,   { passive: false });
canvas.addEventListener('touchcancel', onEnd,   { passive: false });

// Mouse
canvas.addEventListener('mousedown',  onStart);
canvas.addEventListener('mousemove',  onMove);
canvas.addEventListener('mouseup',    onEnd);
canvas.addEventListener('mouseleave', onEnd);

// ── Colour swatches ───────────────────────────────────────────────────────────
document.querySelectorAll('.swatch[data-color]').forEach(el => {
  el.addEventListener('click', () => {
    document.querySelectorAll('.swatch').forEach(s => s.classList.remove('active'));
    el.classList.add('active');
    color    = el.dataset.color;
    isEraser = false;
    document.getElementById('eraserBtn').classList.remove('active');
    applyCtxStyle();
  });
});

// ── Brush size ────────────────────────────────────────────────────────────────
const slider    = document.getElementById('sizeSlider');
const sizeLabel = document.getElementById('sizeLabel');
slider.addEventListener('input', () => {
  brushSize = parseInt(slider.value, 10);
  sizeLabel.textContent = brushSize;
  applyCtxStyle();
});

// ── Eraser ────────────────────────────────────────────────────────────────────
document.getElementById('eraserBtn').addEventListener('click', function () {
  isEraser = !isEraser;
  if (isEraser) {
    document.querySelectorAll('.swatch').forEach(s => s.classList.remove('active'));
    this.classList.add('active');
  } else {
    this.classList.remove('active');
    // re-select first swatch (black)
    const first = document.querySelector('.swatch[data-color]');
    if (first) { first.classList.add('active'); color = first.dataset.color; }
  }
  applyCtxStyle();
});

// ── Clear ─────────────────────────────────────────────────────────────────────
document.getElementById('clearBtn').addEventListener('click', () => {
  const w = wrap.clientWidth;
  const h = wrap.clientHeight;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  history = [];
});

// ── Undo ──────────────────────────────────────────────────────────────────────
document.getElementById('undoBtn').addEventListener('click', () => {
  if (!history.length) return;
  ctx.putImageData(history.pop(), 0, 0);
});

// ── Done / Cancel ─────────────────────────────────────────────────────────────
function postMsg(data) {
  if (window.ReactNativeWebView) {
    window.ReactNativeWebView.postMessage(data);
  } else {
    // Expo web: the WebView renders as an iframe; parent listens via onMessage bridge
    window.parent.postMessage(data, '*');
  }
}

document.getElementById('doneBtn').addEventListener('click', () => {
  postMsg(canvas.toDataURL('image/png'));
});

document.getElementById('cancelBtn').addEventListener('click', () => {
  postMsg('CANCEL');
});

// ── Init ──────────────────────────────────────────────────────────────────────
window.addEventListener('resize', resize);
resize();
</script>
</body>
</html>`;

export default function DrawingCanvas({ onDone, onCancel }: Props) {
  const webviewRef = useRef(null);
  const insets = useSafeAreaInsets();

  const handleMessage = (event: WebViewMessageEvent) => {
    const data = event.nativeEvent.data;
    if (data === 'CANCEL') {
      onCancel();
    } else if (data.startsWith('data:image/')) {
      onDone(data);
    }
  };

  return (
    // paddingBottom pushes the WebView above the Android system nav bar.
    // Background matches the toolbar so no colour gap is visible.
    <View style={[StyleSheet.absoluteFill, styles.container, { paddingBottom: insets.bottom }]}>
      <WebView
        ref={webviewRef}
        source={{ html: CANVAS_HTML }}
        onMessage={handleMessage}
        style={styles.webview}
        scrollEnabled={false}
        javaScriptEnabled
        originWhitelist={['*']}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#111827', // matches toolbar background; fills the nav-bar gap
  },
  webview: {
    flex: 1,
    backgroundColor: '#111827',
  },
});
