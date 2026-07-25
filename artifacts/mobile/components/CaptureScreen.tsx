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
import BrandTitle from '@/components/BrandTitle';
import WallpaperBackground from '@/components/WallpaperBackground';

const { height: SCREEN_H } = Dimensions.get('window');
const PREVIEW_H = Math.round(SCREEN_H * 0.46);

interface Props {
  onCapture: (imageBase64: string, themeColor: string) => void;
  onShowDemo: () => void;
}

export default function CaptureScreen({ onCapture, onShowDemo }: Props) {
  const insets = useSafeAreaInsets();
  const [previewUri,    setPreviewUri]    = useState<string | null>(null);
  const [previewBase64, setPreviewBase64] = useState<string | null>(null);
  const [themeColor,    setThemeColor]    = useState(DEFAULT_THEME_COLOR);
  const [showDrawing,   setShowDrawing]   = useState(false);

  // ── Image pickers ─────────────────────────────────────────────────────────

  const openCamera = async () => {
    if (Platform.OS !== 'web') {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Camera Permission Needed',
          'Please allow camera access to photograph your drawing.');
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
        Alert.alert('Library Permission Needed',
          'Please allow photo library access to select your drawing.');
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
    setPreviewUri(dataUrl);
    setPreviewBase64(dataUrl);
    setShowDrawing(false);
  };

  const retake  = () => { setPreviewUri(null); setPreviewBase64(null); };
  const submit  = () => { if (previewBase64) onCapture(previewBase64, themeColor); };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>

      {/* ── Wallpaper ── */}
      <WallpaperBackground />

      {/* ── Sky-glow overlay — rich purple→teal twilight ── */}
      <LinearGradient
        colors={['#3d1066cc', '#1a083388', 'transparent']}
        style={styles.topGlow}
        pointerEvents="none"
      />

      {/* ── Bottom vignette ── */}
      <LinearGradient
        colors={['transparent', '#080818cc']}
        style={styles.bottomVignette}
        pointerEvents="none"
      />

      {/* ── Brand title — centred just below the speaker port ── */}
      <View style={styles.brandRow}>
        <BrandTitle fontSize={36} />
      </View>

      {/* ── Demo button — pinned top-right ── */}
      <TouchableOpacity
        style={[styles.demoBtn, { top: insets.top + 44 }]}
        onPress={onShowDemo}
        activeOpacity={0.7}
      >
        <Text style={styles.demoBtnText}>Engine Demo</Text>
      </TouchableOpacity>

      {!previewUri ? (
        /* ── Idle state ── */
        <View style={styles.content}>

          {/* Hero orb + tagline */}
          <View style={styles.heroArea}>
            <View style={styles.magicCircle}>
              <Text style={styles.magicEmoji}>✨</Text>
            </View>
            <Text style={styles.subtitle}>
              Draw a creature and watch it star in its very own story!
            </Text>
          </View>

          {/* Action buttons */}
          <View style={styles.buttonGroup}>

            {/* Take a Photo */}
            <TouchableOpacity
              style={styles.primaryBtnWrap}
              onPress={openCamera}
              activeOpacity={0.85}
            >
              <LinearGradient colors={['#9333ea', '#7c3aed']} style={styles.primaryBtn}>
                <Ionicons name="camera" size={22} color="#fff" />
                <Text style={styles.primaryBtnText}>Take a Photo</Text>
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Draw a Picture */}
            <TouchableOpacity
              style={styles.drawBtnWrap}
              onPress={() => setShowDrawing(true)}
              activeOpacity={0.85}
            >
              <LinearGradient colors={['#f59e0b', '#d97706']} style={styles.drawBtn}>
                <Text style={styles.drawBtnEmoji}>🖍️</Text>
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

            {/* Choose from Library */}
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
            <Text style={styles.tipIcon}>💡</Text>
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
          {/* Preview image */}
          <View style={[styles.previewImageWrap, { height: PREVIEW_H }]}>
            <Image
              source={{ uri: previewUri }}
              style={styles.previewImage}
              resizeMode="contain"
            />
          </View>

          {/* Story background colour picker */}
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
                    <View style={[styles.swatch, { backgroundColor: color }, isSelected && styles.swatchSelected]} />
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
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={styles.storyBtn}
              >
                <Text style={styles.storyBtnText}>Tell My Story!</Text>
                <Ionicons name="sparkles" size={18} color="#fff" />
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}

      {/* ── Drawing canvas overlay ── */}
      {showDrawing && (
        <DrawingCanvas
          onDone={handleDrawingDone}
          onCancel={() => setShowDrawing(false)}
        />
      )}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080818',
  },

  // Atmosphere
  topGlow: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    height: 280,
  },
  bottomVignette: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    height: 160,
  },

  // Brand row — centred title below the speaker port with extra clearance
  brandRow: {
    alignItems:    'center',
    paddingTop:    44,
    paddingBottom: 4,
  },

  // Demo button — absolute top-right overlay
  demoBtn: {
    position:          'absolute',
    right:             16,
    backgroundColor:   '#1f1f3a',
    paddingHorizontal: 12,
    paddingVertical:   6,
    borderRadius:      12,
    borderWidth:       1,
    borderColor:       '#2a2a4a',
    zIndex:            10,
  },
  demoBtnText: {
    color: '#9ca3af',
    fontSize: 12,
    fontFamily: 'Nunito_600SemiBold',
  },

  // ── Idle state ──────────────────────────────────────────────────────────────
  content: {
    flex: 1,
    justifyContent:  'space-between',
    paddingHorizontal: 24,
    paddingBottom:   28,
    paddingTop:      16,
  },

  // Hero
  heroArea: {
    alignItems:      'center',
    gap:             18,
    flex:            1,
    justifyContent:  'center',
  },
  magicCircle: {
    width:  72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#140a2e',
    borderWidth: 2,
    borderColor:     '#5b21b6',
    alignItems:      'center',
    justifyContent:  'center',
    shadowColor:     '#9333ea',
    shadowOffset:    { width: 0, height: 0 },
    shadowOpacity:   0.7,
    shadowRadius:    18,
    elevation:       10,
  },
  magicEmoji: { fontSize: 30 },
  subtitle: {
    color:       '#c4b5fd',
    fontSize:    16,
    lineHeight:  24,
    textAlign:   'center',
    maxWidth:    280,
    fontFamily:  'Nunito_600SemiBold',
  },

  // Buttons
  buttonGroup: { gap: 10 },

  primaryBtnWrap: {
    borderRadius: 22,
    overflow: 'hidden',
    shadowColor: '#9333ea',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.45,
    shadowRadius:  14,
    elevation: 7,
  },
  primaryBtn: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'center',
    paddingVertical: 17,
    gap: 10,
  },
  primaryBtnText: {
    color:      '#fff',
    fontSize:   17,
    fontFamily: 'Nunito_800ExtraBold',
  },

  drawBtnWrap: {
    borderRadius: 22,
    overflow: 'hidden',
    shadowColor:   '#f59e0b',
    shadowOffset:  { width: 0, height: 4 },
    shadowOpacity: 0.38,
    shadowRadius:  12,
    elevation: 6,
  },
  drawBtn: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'center',
    paddingVertical: 15,
    gap: 12,
  },
  drawBtnEmoji: { fontSize: 26 },
  drawBtnText:  { color: '#1c1917', fontSize: 17, fontFamily: 'Nunito_800ExtraBold' },
  drawBtnSub:   { color: '#44403c', fontSize: 12, fontFamily: 'Nunito_600SemiBold', marginTop: 1 },

  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#2a2a3e' },
  dividerText: { color: '#4b5563', fontSize: 14, fontFamily: 'Nunito_400Regular' },

  secondaryBtn: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'center',
    backgroundColor: '#131326',
    borderRadius: 22,
    paddingVertical: 15,
    gap: 8,
    borderWidth: 1,
    borderColor: '#2a2a3e',
  },
  secondaryBtnText: {
    color:      '#9ca3af',
    fontSize:   16,
    fontFamily: 'Nunito_700Bold',
  },

  tip: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 6,
  },
  tipIcon: { fontSize: 14 },
  tipText: {
    color:      '#4b5563',
    fontSize:   13,
    fontFamily: 'Nunito_400Regular',
  },

  // ── Preview state ───────────────────────────────────────────────────────────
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
    shadowColor:     '#9333ea',
    shadowOffset:    { width: 0, height: 4 },
    shadowOpacity:   0.4,
    shadowRadius:    16,
    elevation: 8,
  },
  previewImage: { width: '100%', height: '100%' },

  // Color picker
  colorSection: { gap: 10 },
  colorLabel: {
    color:       '#9ca3af',
    fontSize:    12,
    fontFamily:  'Nunito_700Bold',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  colorRow: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
  },
  swatchWrap: { alignItems: 'center', gap: 4 },
  swatch: {
    width: 32, height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  swatchSelected: {
    borderColor: '#c084fc',
    shadowColor: '#9333ea',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius:  6,
    elevation: 4,
  },
  swatchCheck: { position: 'absolute', top: 10, left: 10 },
  swatchLabel: {
    color:      '#4b5563',
    fontSize:   10,
    fontFamily: 'Nunito_600SemiBold',
  },
  swatchLabelSelected: { color: '#c084fc' },

  // Preview actions
  previewActions: { flexDirection: 'row', gap: 12 },
  retakeBtn: {
    flex: 1,
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'center',
    backgroundColor: '#131326',
    borderRadius: 18,
    paddingVertical: 16,
    gap: 6,
    borderWidth: 1,
    borderColor: '#2a2a3e',
  },
  retakeBtnText: { color: '#9ca3af', fontSize: 15, fontFamily: 'Nunito_700Bold' },
  storyBtnWrap: {
    flex: 2,
    borderRadius: 18,
    overflow: 'hidden',
    shadowColor:   '#ec4899',
    shadowOffset:  { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius:  12,
    elevation: 6,
  },
  storyBtn: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  storyBtnText: { color: '#fff', fontSize: 17, fontFamily: 'Nunito_800ExtraBold' },
});
