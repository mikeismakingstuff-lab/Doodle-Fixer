import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  Alert,
  Platform,
  Dimensions,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const { height: SCREEN_H } = Dimensions.get('window');

interface Props {
  onCapture: (imageBase64: string) => void;
  onShowDemo: () => void;
}

export default function CaptureScreen({ onCapture, onShowDemo }: Props) {
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [previewBase64, setPreviewBase64] = useState<string | null>(null);
  const insets = useSafeAreaInsets();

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
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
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

  const submit = () => {
    if (previewBase64) onCapture(previewBase64);
  };

  const retake = () => {
    setPreviewUri(null);
    setPreviewBase64(null);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Ambient top gradient */}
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

      {/* Main content */}
      {!previewUri ? (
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
              <LinearGradient
                colors={['#9333ea', '#7c3aed']}
                style={styles.primaryBtn}
              >
                <Ionicons name="camera" size={24} color="#fff" />
                <Text style={styles.primaryBtnText}>Take a Photo</Text>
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
            <Text style={styles.tipText}>
              Drawings on plain white paper work best!
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.previewContainer}>
          <View style={styles.previewImageWrap}>
            <Image
              source={{ uri: previewUri }}
              style={styles.previewImage}
              resizeMode="contain"
            />
          </View>
          <View style={styles.previewActions}>
            <TouchableOpacity
              style={styles.retakeBtn}
              onPress={retake}
              activeOpacity={0.8}
            >
              <Ionicons name="arrow-back" size={18} color="#9ca3af" />
              <Text style={styles.retakeBtnText}>Retake</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.storyBtnWrap}
              onPress={submit}
              activeOpacity={0.85}
            >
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
        </View>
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
  magicEmoji: {
    fontSize: 42,
  },
  subtitle: {
    color: '#9ca3af',
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    maxWidth: 280,
  },
  buttonGroup: {
    gap: 12,
  },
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
  primaryBtnText: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '700',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#2a2a3e',
  },
  dividerText: {
    color: '#6b7280',
    fontSize: 14,
  },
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
  secondaryBtnText: {
    color: '#9ca3af',
    fontSize: 16,
    fontWeight: '600',
  },
  tip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 8,
  },
  tipText: {
    color: '#4b5563',
    fontSize: 13,
  },
  previewContainer: {
    flex: 1,
    paddingHorizontal: 20,
    paddingBottom: 28,
    paddingTop: 12,
    gap: 16,
  },
  previewImageWrap: {
    flex: 1,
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
  previewImage: {
    width: '100%',
    height: '100%',
  },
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
  retakeBtnText: {
    color: '#9ca3af',
    fontSize: 15,
    fontWeight: '600',
  },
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
  storyBtnText: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '700',
  },
});
