import React, { useState } from 'react';
import {
  Alert,
  Dimensions,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { THEME_COLORS, DEFAULT_THEME_COLOR } from '@/constants/themeColors';
import DrawingCanvas from '@/components/DrawingCanvas';

const { height: SCREEN_H } = Dimensions.get('window');
const PREVIEW_H = Math.round(SCREEN_H * 0.46);

interface Props {
  onCapture: (imageBase64: string, themeColor: string) => void;
  onShowDemo: () => void;
}

export default function CaptureScreen({ onCapture, onShowDemo }: Props) {
  const insets = useSafeAreaInsets();
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [previewBase64, setPreviewBase64] = useState<string | null>(null);
  const [themeColor, setThemeColor] = useState(DEFAULT_THEME_COLOR);
  const [showDrawing, setShowDrawing] = useState(false);

  const openCamera = async () => {
    if (Platform.OS !== 'web') {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Camera Permission Needed',
          'Please allow camera access to photograph your drawing.',
        );
        return;
      }
    }
    const result = await ImagePicker.launchCameraAsync({
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      mediaTypes: ['images'] as any,
      quality: 0.8,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setPreviewUri(asset.uri);
      setPreviewBase64(`data:image/jpeg;base64,${asset.base64 ?? ''}`);
    }
  };

  const openLibrary = async () => {
    if (Platform.OS !== 'web') {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Library Permission Needed',
          'Please allow photo library access to select your drawing.',
        );
        return;
      }
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      mediaTypes: ['images'] as any,
      quality: 0.8,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setPreviewUri(asset.uri);
      setPreviewBase64(`data:image/jpeg;base64,${asset.base64 ?? ''}`);
    }
  };

  const handleDrawingDone = (dataUrl: string) => {
    // The canvas produces a complete data:image/png;base64,... URL
    setPreviewUri(dataUrl);
    setPreviewBase64(dataUrl);
    setShowDrawing(false);
  };

  const retake = () => {
    setPreviewUri(null);
    setPreviewBase64(null);
  };

  const submit = () => {
    if (previewBase64) onCapture(previewBase64, themeColor);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Ambient top glow */}
      <LinearGradient
        colors={['#2e0854', 'transparent']}
        style={styles.topGlow}
        pointerEvents="none"
      />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.titleLine1}>Once Upon</Text>
          <Text style={styles.titleLine2}>a Doodle</Text>
        </View>
        <TouchableOpacity style={styles.demoBtn} onPress={onShowDemo} activeOpacity={0.7}>
          <Text style={styles.demoBtnText}>Engine Demo</Text>
        </TouchableOpacity>
      </View>

      {!previewUri ? (
        /* ── Idle state ── */
        <View style={styles.content}>
          <View style={styles.heroArea}>
            <View style={styles.magicCircle}>
              <Text style={styles.magicEmoji}>✏️</Text>
            </View>
            <Text style={styles.subtitle}>
              Draw a character, then bring it to life with a whimsical story!
            </Text>
          </View>

          <View style={styles.buttonGroup}>
            <TouchableOpacity
              style={styles.primaryBtnWrap}
              onPress={openCamera}
              activeOpacity={0.85}
            >
              <LinearGradient colors={['#9333ea', '#7c3aed']} style={styles.primaryBtn}>
                <Ionicons name="camera" size={24} color="#fff" />
                <Text style={styles.primaryBtnText}>Take a Photo</Text>
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* ── Draw a Picture ── */}
            <TouchableOpacity
              style={styles.drawBtnWrap}
              onPress={() => setShowDrawing(true)}
              activeOpacity={0.85}
            >
              <LinearGradient colors={['#f59e0b', '#d97706']} style={styles.drawBtn}>
                <Text style={styles.drawBtnEmoji}>✏️</Text>
                <View>
                  <Text style={styles.drawBtnText}>Draw a Picture</Text>
                  <Text style={styles.drawBtnSub}>Use your finger!</Text>
                </View>
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.dividerLine} />
            </View>

            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={openLibrary}
              activeOpacity={0.85}
            >
              <Ionicons name="image-outline" size={20} color="#9ca3af" />
              <Text style={styles.secondaryBtnText}>Choose from Library</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.tip}>
            <Ionicons name="bulb-outline" size={14} color="#a855f7" />
            <Text style={styles.tipText}>Drawings on plain white paper work best!</Text>
          </View>
        </View>
      ) : (
        /* ── Preview state ── */
        <ScrollView
          style={styles.previewScroll}
          contentContainerStyle={[styles.previewContent, { paddingBottom: insets.bottom + 24 }]}
          showsVerticalScrollIndicator={false}
        >
          {/* Drawing preview */}
          <View style={[styles.previewImageWrap, { height: PREVIEW_H }]}>
            <Image source={{ uri: previewUri }} style={styles.previewImage} resizeMode="contain" />
          </View>

          {/* ── Story background colour picker ── */}
          <View style={styles.colorSection}>
            <Text style={styles.colorLabel}>Story background</Text>
            <View style={styles.colorRow}>
              {THEME_COLORS.map(({ color, label }) => {
                const isSelected = themeColor === color;
                return (
                  <TouchableOpacity
                    key={color}
                    onPress={() => setThemeColor(color)}
                    activeOpacity={0.8}
                    style={styles.swatchWrap}
                  >
                    <View
                      style={[
                        styles.swatch,
                        { backgroundColor: color },
                        isSelected && styles.swatchSelected,
                      ]}
                    />
                    {isSelected && (
                      <View style={styles.swatchCheck}>
                        <Ionicons name="checkmark" size={10} color="#fff" />
                      </View>
                    )}
                    <Text style={[styles.swatchLabel, isSelected && styles.swatchLabelSelected]}>
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Action buttons */}
          <View style={styles.previewActions}>
            <TouchableOpacity style={styles.retakeBtn} onPress={retake} activeOpacity={0.8}>
              <Ionicons name="arrow-back" size={18} color="#9ca3af" />
              <Text style={styles.retakeBtnText}>Retake</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.storyBtnWrap} onPress={submit} activeOpacity={0.85}>
              <LinearGradient
                colors={['#9333ea', '#ec4899']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.storyBtn}
              >
                <Text style={styles.storyBtnText}>Tell My Story</Text>
                <Ionicons name="sparkles" size={18} color="#fff" />
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}

      {/* ── Drawing canvas overlay (full-screen, above everything) ── */}
      {showDrawing && (
        <DrawingCanvas
          onDone={handleDrawingDone}
          onCancel={() => setShowDrawing(false)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  topGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 250,
    pointerEvents: 'none',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 8,
  },
  titleLine1: {
    fontSize: 34,
    fontWeight: '800',
    color: '#e9d5ff',
    letterSpacing: -0.5,
    lineHeight: 38,
  },
  titleLine2: {
    fontSize: 34,
    fontWeight: '800',
    color: '#c084fc',
    letterSpacing: -0.5,
    lineHeight: 38,
  },
  demoBtn: {
    marginTop: 8,
    backgroundColor: '#1f1f3a',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2a2a4a',
  },
  demoBtnText: {
    color: '#9ca3af',
    fontSize: 12,
    fontWeight: '500',
  },

  // ── Idle state ─────────────────────────────────────────────────────────────
  content: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingBottom: 32,
    paddingTop: 20,
  },
  heroArea: {
    alignItems: 'center',
    gap: 20,
    flex: 1,
    justifyContent: 'center',
  },
  magicCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#1a0533',
    borderWidth: 2,
    borderColor: '#4a1178',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#9333ea',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 20,
    elevation: 10,
  },
  magicEmoji: { fontSize: 42 },
  subtitle: {
    color: '#9ca3af',
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    maxWidth: 280,
  },
  buttonGroup: { gap: 10 },
  drawBtnWrap: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#f59e0b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  drawBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 12,
  },
  drawBtnEmoji: { fontSize: 26 },
  drawBtnText: { color: '#1c1917', fontSize: 17, fontWeight: '700' },
  drawBtnSub:  { color: '#44403c', fontSize: 12, fontWeight: '500', marginTop: 1 },
  primaryBtnWrap: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#9333ea',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 6,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 10,
  },
  primaryBtnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#2a2a3e' },
  dividerText: { color: '#6b7280', fontSize: 14 },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1a1a2e',
    borderRadius: 20,
    paddingVertical: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: '#2a2a3e',
  },
  secondaryBtnText: { color: '#9ca3af', fontSize: 16, fontWeight: '600' },
  tip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 8,
  },
  tipText: { color: '#4b5563', fontSize: 13 },

  // ── Preview state ──────────────────────────────────────────────────────────
  previewScroll: { flex: 1 },
  previewContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 20,
  },
  previewImageWrap: {
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#7c3aed',
    backgroundColor: '#ffffff',
    shadowColor: '#9333ea',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  previewImage: { width: '100%', height: '100%' },

  // ── Color picker ───────────────────────────────────────────────────────────
  colorSection: {
    gap: 10,
  },
  colorLabel: {
    color: '#9ca3af',
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  colorRow: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
  },
  swatchWrap: {
    alignItems: 'center',
    gap: 4,
  },
  swatch: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  swatchSelected: {
    borderColor: '#c084fc',
    shadowColor: '#9333ea',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 6,
    elevation: 4,
  },
  swatchCheck: {
    position: 'absolute',
    top: 10,
    left: 10,
  },
  swatchLabel: {
    color: '#4b5563',
    fontSize: 10,
    fontWeight: '500',
  },
  swatchLabelSelected: {
    color: '#c084fc',
    fontWeight: '700',
  },

  // ── Action buttons ─────────────────────────────────────────────────────────
  previewActions: {
    flexDirection: 'row',
    gap: 12,
  },
  retakeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1a1a2e',
    borderRadius: 18,
    paddingVertical: 16,
    gap: 6,
    borderWidth: 1,
    borderColor: '#2a2a3e',
  },
  retakeBtnText: { color: '#9ca3af', fontSize: 15, fontWeight: '600' },
  storyBtnWrap: {
    flex: 2,
    borderRadius: 18,
    overflow: 'hidden',
    shadowColor: '#ec4899',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 6,
  },
  storyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  storyBtnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
});
