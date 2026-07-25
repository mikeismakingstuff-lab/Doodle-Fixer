/**
 * StoryEndSheet
 *
 * Appears when the story finishes playing.
 *   • Fades a grey overlay over the StoryPlayer
 *   • A card springs up from the bottom asking whether to upload to ani-doodles.com
 *   • Reminds the child to ask a parent first
 *   • "Parent Authorization" panel handles the OAuth-like consent flow:
 *       1. Parent opens ani-doodles.com/parent/authorize in the browser
 *       2. After returning, parent enters their name and taps "I Authorize"
 *       3. Consent is stored in AsyncStorage and persists across sessions
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as WebBrowser from 'expo-web-browser';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BrandTitle from '@/components/BrandTitle';

// ── Constants ────────────────────────────────────────────────────────────────

const CONSENT_KEY    = '@anidoodles:parent_consent';
const PARENT_AUTH_URL = 'https://ani-doodles.com/parent/authorize';

type ParentConsent = {
  parentName: string;
  grantedAt:  string; // ISO-8601
};

type SheetView = 'main' | 'parent-auth';

// ── Props ────────────────────────────────────────────────────────────────────

interface Props {
  visible:  boolean;
  onClose:  () => void;
  onUpload: () => void;
}

// ── Component ────────────────────────────────────────────────────────────────

export default function StoryEndSheet({ visible, onClose, onUpload }: Props) {
  const insets = useSafeAreaInsets();

  // ── Animation refs ──────────────────────────────────────────────────────────
  const overlayOpacity = useRef(new Animated.Value(0)).current;
  const sheetTranslateY = useRef(new Animated.Value(700)).current;
  const parentPanelX   = useRef(new Animated.Value(400)).current;

  // ── State ───────────────────────────────────────────────────────────────────
  const [view,        setView]        = useState<SheetView>('main');
  const [consent,     setConsent]     = useState<ParentConsent | null>(null);
  const [parentName,  setParentName]  = useState('');
  const [authStep,    setAuthStep]    = useState<'idle' | 'browser-opened' | 'confirming'>('idle');
  const [uploading,   setUploading]   = useState(false);
  const [uploaded,    setUploaded]    = useState(false);

  // Load persisted consent on mount
  useEffect(() => {
    AsyncStorage.getItem(CONSENT_KEY).then((raw) => {
      if (raw) {
        try { setConsent(JSON.parse(raw) as ParentConsent); } catch { /* ignore */ }
      }
    });
  }, []);

  // ── Sheet entrance / exit ───────────────────────────────────────────────────
  useEffect(() => {
    if (visible) {
      setView('main');
      setUploaded(false);
      parentPanelX.setValue(400);
      Animated.parallel([
        Animated.timing(overlayOpacity, {
          toValue:        1,
          duration:       300,
          easing:         Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.spring(sheetTranslateY, {
          toValue:         0,
          tension:         60,
          friction:        12,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(overlayOpacity, {
          toValue:        0,
          duration:       220,
          useNativeDriver: true,
        }),
        Animated.timing(sheetTranslateY, {
          toValue:        700,
          duration:       220,
          easing:         Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  // ── Navigate to parent-auth panel ───────────────────────────────────────────
  const openParentPanel = useCallback(() => {
    setAuthStep('idle');
    setParentName('');
    setView('parent-auth');
    Animated.spring(parentPanelX, {
      toValue:         0,
      tension:         70,
      friction:        13,
      useNativeDriver: true,
    }).start();
  }, []);

  const closeParentPanel = useCallback(() => {
    Animated.timing(parentPanelX, {
      toValue:        400,
      duration:       220,
      easing:         Easing.in(Easing.quad),
      useNativeDriver: true,
    }).start(() => setView('main'));
  }, []);

  // ── Open parent OAuth URL in browser ────────────────────────────────────────
  const openAuthBrowser = async () => {
    try {
      await WebBrowser.openBrowserAsync(PARENT_AUTH_URL, {
        dismissButtonStyle:   'done',
        toolbarColor:         '#0f0f28',
        controlsColor:        '#c084fc',
        ...(Platform.OS !== 'web' && {
          presentationStyle:
            WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
        }),
      });
    } catch {
      // URL unreachable in demo — browser closes immediately; that's fine
    }
    setAuthStep('browser-opened');
  };

  // ── Confirm consent ─────────────────────────────────────────────────────────
  const confirmConsent = async () => {
    const name = parentName.trim();
    if (!name) return;
    Keyboard.dismiss();
    const data: ParentConsent = { parentName: name, grantedAt: new Date().toISOString() };
    await AsyncStorage.setItem(CONSENT_KEY, JSON.stringify(data));
    setConsent(data);
    closeParentPanel();
  };

  // ── Revoke consent ──────────────────────────────────────────────────────────
  const revokeConsent = async () => {
    await AsyncStorage.removeItem(CONSENT_KEY);
    setConsent(null);
    openParentPanel();
  };

  // ── Simulate upload ─────────────────────────────────────────────────────────
  const handleUpload = async () => {
    setUploading(true);
    await new Promise((r) => setTimeout(r, 1800)); // mock network call
    setUploading(false);
    setUploaded(true);
    onUpload();
  };

  // ── Render ───────────────────────────────────────────────────────────────────

  const consentDate = consent
    ? new Date(consent.grantedAt).toLocaleDateString(undefined, {
        month: 'short', day: 'numeric', year: 'numeric',
      })
    : null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <TouchableWithoutFeedback onPress={view === 'main' ? onClose : undefined}>
        {/* ── Grey overlay ── */}
        <Animated.View style={[styles.overlay, { opacity: overlayOpacity }]} />
      </TouchableWithoutFeedback>

      <KeyboardAvoidingView
        style={styles.sheetContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        pointerEvents="box-none"
      >
        {/* ── Sheet card ── */}
        <Animated.View
          style={[
            styles.sheet,
            { transform: [{ translateY: sheetTranslateY }],
              paddingBottom: Math.max(insets.bottom, 20) },
          ]}
        >
          {/* Drag handle */}
          <View style={styles.handle} />

          {/* ═══ MAIN VIEW ═══════════════════════════════════════════════════ */}
          {view === 'main' && (
            <ScrollView
              contentContainerStyle={styles.mainContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Star burst */}
              <Text style={styles.starBurst}>🌟</Text>

              <Text style={styles.completeTitle}>Story Complete!</Text>

              <BrandTitle fontSize={28} />

              <Text style={styles.completeSubtitle}>
                Your story is ready to share with the world!
              </Text>

              {/* Permission box */}
              {!consent ? (
                <View style={styles.permBox}>
                  <View style={styles.permBoxHeader}>
                    <Text style={styles.permBoxIcon}>👨‍👩‍👧</Text>
                    <Text style={styles.permBoxTitle}>Ask a parent first!</Text>
                  </View>
                  <Text style={styles.permBoxBody}>
                    Sharing on ANI-DOODLES.com requires a parent or guardian to sign in and give permission.
                  </Text>
                  <TouchableOpacity
                    style={styles.getPermBtn}
                    onPress={openParentPanel}
                    activeOpacity={0.85}
                  >
                    <LinearGradient
                      colors={['#7c3aed', '#9333ea']}
                      start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                      style={styles.getPermBtnInner}
                    >
                      <Ionicons name="shield-checkmark-outline" size={18} color="#fff" />
                      <Text style={styles.getPermBtnText}>Get Parent's Permission →</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.authorizedBox}>
                  <View style={styles.authorizedRow}>
                    <Ionicons name="shield-checkmark" size={22} color="#4ade80" />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.authorizedName}>
                        {consent.parentName} has authorized sharing
                      </Text>
                      <Text style={styles.authorizedDate}>Approved {consentDate}</Text>
                    </View>
                  </View>
                  <TouchableOpacity onPress={revokeConsent} style={styles.revokeLink}>
                    <Text style={styles.revokeLinkText}>Change permission</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Upload success */}
              {uploaded && (
                <View style={styles.successBox}>
                  <Text style={styles.successText}>🎉 Uploaded to ANI-DOODLES.com!</Text>
                </View>
              )}

              {/* Action buttons */}
              <View style={styles.actionRow}>
                {!uploaded && (
                  <TouchableOpacity
                    style={[styles.uploadBtnWrap, (!consent || uploading) && styles.uploadBtnDisabled]}
                    onPress={handleUpload}
                    activeOpacity={consent ? 0.85 : 1}
                    disabled={!consent || uploading}
                  >
                    <LinearGradient
                      colors={consent ? ['#ec4899', '#9333ea'] : ['#374151', '#374151']}
                      start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                      style={styles.uploadBtnInner}
                    >
                      {uploading ? (
                        <Text style={styles.uploadBtnText}>Uploading…</Text>
                      ) : (
                        <>
                          <Ionicons name="cloud-upload-outline" size={20} color={consent ? '#fff' : '#6b7280'} />
                          <Text style={[styles.uploadBtnText, !consent && { color: '#6b7280' }]}>
                            {consent ? 'Upload My Story! 🚀' : 'Upload Story'}
                          </Text>
                        </>
                      )}
                    </LinearGradient>
                  </TouchableOpacity>
                )}

                <TouchableOpacity style={styles.laterBtn} onPress={onClose} activeOpacity={0.8}>
                  <Text style={styles.laterBtnText}>
                    {uploaded ? 'Done ✓' : 'Maybe Later'}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          )}

          {/* ═══ PARENT AUTH VIEW ════════════════════════════════════════════ */}
          {view === 'parent-auth' && (
            <Animated.View
              style={[styles.parentPanel, { transform: [{ translateX: parentPanelX }] }]}
            >
              {/* Back button */}
              <TouchableOpacity style={styles.backBtn} onPress={closeParentPanel} activeOpacity={0.7}>
                <Ionicons name="arrow-back" size={20} color="#9ca3af" />
                <Text style={styles.backBtnText}>Back</Text>
              </TouchableOpacity>

              <ScrollView
                contentContainerStyle={styles.parentContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {/* Header */}
                <View style={styles.parentHeader}>
                  <Text style={styles.parentHeaderIcon}>🔐</Text>
                  <Text style={styles.parentHeaderTitle}>Parent Authorization</Text>
                  <Text style={styles.parentHeaderSub}>
                    A parent or guardian must authorize before your child's story can be shared on ANI-DOODLES.com.
                  </Text>
                </View>

                {/* What you're authorizing */}
                <View style={styles.scopeBox}>
                  <Text style={styles.scopeTitle}>By authorizing, you agree that:</Text>
                  {[
                    "🎨  Your child's story & illustrations may appear on ani-doodles.com",
                    '🔒  No personal details (name, location, photo) are ever shared',
                    '🗑️  You can request removal at any time at ani-doodles.com/remove',
                    '✅  You are the parent or guardian of the child using this app',
                  ].map((line, i) => (
                    <Text key={i} style={styles.scopeLine}>{line}</Text>
                  ))}
                </View>

                {/* Step 1 — open browser */}
                <View style={styles.stepCard}>
                  <Text style={styles.stepLabel}>STEP 1</Text>
                  <Text style={styles.stepTitle}>Sign in at ANI-DOODLES.com</Text>
                  <Text style={styles.stepBody}>
                    Tap the button below to open the ANI-DOODLES parent portal and sign in with Google or Apple.
                  </Text>
                  <TouchableOpacity
                    style={styles.browserBtn}
                    onPress={openAuthBrowser}
                    activeOpacity={0.85}
                  >
                    <LinearGradient
                      colors={['#1d4ed8', '#2563eb']}
                      start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                      style={styles.browserBtnInner}
                    >
                      <Ionicons name="open-outline" size={18} color="#fff" />
                      <Text style={styles.browserBtnText}>Open ANI-DOODLES.com →</Text>
                    </LinearGradient>
                  </TouchableOpacity>

                  <Text style={styles.altLinkLabel}>Or visit directly:</Text>
                  <Text style={styles.altLink} selectable>
                    ani-doodles.com/parent/authorize
                  </Text>
                </View>

                {/* Step 2 — confirm (shown after browser was opened) */}
                {(authStep === 'browser-opened' || authStep === 'confirming') && (
                  <View style={styles.stepCard}>
                    <Text style={styles.stepLabel}>STEP 2</Text>
                    <Text style={styles.stepTitle}>Confirm your authorization</Text>
                    <Text style={styles.stepBody}>
                      After signing in, enter your name below to confirm this device is authorized.
                    </Text>

                    <TextInput
                      style={styles.nameInput}
                      placeholder="Parent / guardian name"
                      placeholderTextColor="#4b5563"
                      value={parentName}
                      onChangeText={setParentName}
                      onFocus={() => setAuthStep('confirming')}
                      autoCapitalize="words"
                      returnKeyType="done"
                      onSubmitEditing={confirmConsent}
                    />

                    <TouchableOpacity
                      style={[styles.confirmBtn, !parentName.trim() && styles.confirmBtnDisabled]}
                      onPress={confirmConsent}
                      disabled={!parentName.trim()}
                      activeOpacity={0.85}
                    >
                      <LinearGradient
                        colors={parentName.trim() ? ['#16a34a', '#15803d'] : ['#1f2937', '#1f2937']}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                        style={styles.confirmBtnInner}
                      >
                        <Ionicons
                          name="checkmark-circle"
                          size={20}
                          color={parentName.trim() ? '#fff' : '#4b5563'}
                        />
                        <Text style={[styles.confirmBtnText, !parentName.trim() && { color: '#4b5563' }]}>
                          ✓ I Authorize — {parentName.trim() || 'enter name above'}
                        </Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  </View>
                )}

                {/* Haven't opened browser yet — prompt */}
                {authStep === 'idle' && (
                  <Text style={styles.idleHint}>
                    After completing sign-in, return to this app to finish authorization.
                  </Text>
                )}

                {/* COPPA note */}
                <Text style={styles.coppaNote}>
                  ANI-DOODLES is COPPA-compliant. We collect only the minimum data needed and never sell children's information. See our Privacy Policy at ani-doodles.com/privacy.
                </Text>
              </ScrollView>
            </Animated.View>
          )}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  // Overlay
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.72)',
  },

  // Sheet positioning
  sheetContainer: {
    flex:           1,
    justifyContent: 'flex-end',
    pointerEvents:  'box-none',
  },
  sheet: {
    backgroundColor: '#0f0f28',
    borderTopLeftRadius:  28,
    borderTopRightRadius: 28,
    borderTopWidth:  1.5,
    borderLeftWidth: 1.5,
    borderRightWidth:1.5,
    borderColor:    '#2a1a5e',
    maxHeight:      '92%',
    overflow:       'hidden',
  },

  // Handle
  handle: {
    width:           44,
    height:          5,
    borderRadius:    3,
    backgroundColor: '#2a2a4a',
    alignSelf:       'center',
    marginTop:       12,
    marginBottom:    4,
  },

  // ── Main view ──────────────────────────────────────────────────────────────
  mainContent: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 20,
    gap: 16,
  },
  starBurst: { fontSize: 52, marginTop: 4 },
  completeTitle: {
    fontFamily: 'Chewy_400Regular',
    fontSize:   30,
    color:      '#e9d5ff',
    letterSpacing: 0.5,
  },
  completeSubtitle: {
    fontFamily: 'Nunito_600SemiBold',
    fontSize:   15,
    color:      '#9ca3af',
    textAlign:  'center',
    lineHeight: 22,
  },

  // Permission box — not authorized
  permBox: {
    width:           '100%',
    backgroundColor: '#1a1040',
    borderRadius:    18,
    borderWidth:     1,
    borderColor:     '#3b1f88',
    padding:         18,
    gap:             10,
  },
  permBoxHeader: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           8,
  },
  permBoxIcon:  { fontSize: 22 },
  permBoxTitle: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize:   17,
    color:      '#fbbf24',
  },
  permBoxBody: {
    fontFamily: 'Nunito_400Regular',
    fontSize:   14,
    color:      '#9ca3af',
    lineHeight: 20,
  },
  getPermBtn:      { borderRadius: 14, overflow: 'hidden', marginTop: 4 },
  getPermBtnInner: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
  },
  getPermBtnText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize:   15,
    color:      '#fff',
  },

  // Authorized box
  authorizedBox: {
    width:           '100%',
    backgroundColor: '#052e16',
    borderRadius:    18,
    borderWidth:     1,
    borderColor:     '#166534',
    padding:         16,
    gap:             8,
  },
  authorizedRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           10,
  },
  authorizedName: {
    fontFamily: 'Nunito_700Bold',
    fontSize:   15,
    color:      '#4ade80',
  },
  authorizedDate: {
    fontFamily: 'Nunito_400Regular',
    fontSize:   12,
    color:      '#16a34a',
    marginTop:  2,
  },
  revokeLink: { alignSelf: 'flex-end' },
  revokeLinkText: {
    fontFamily: 'Nunito_600SemiBold',
    fontSize:   12,
    color:      '#6b7280',
    textDecorationLine: 'underline',
  },

  // Upload success
  successBox: {
    width:           '100%',
    backgroundColor: '#052e16',
    borderRadius:    14,
    paddingVertical: 14,
    alignItems:      'center',
  },
  successText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize:   16,
    color:      '#4ade80',
  },

  // Action buttons
  actionRow: { width: '100%', gap: 10, marginTop: 4 },
  uploadBtnWrap:     { borderRadius: 18, overflow: 'hidden' },
  uploadBtnDisabled: { opacity: 0.45 },
  uploadBtnInner: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'center',
    paddingVertical: 17,
    gap: 8,
  },
  uploadBtnText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize:   17,
    color:      '#fff',
  },
  laterBtn: {
    backgroundColor: '#1a1a30',
    borderRadius:    18,
    borderWidth:     1,
    borderColor:     '#2a2a4a',
    paddingVertical: 14,
    alignItems:      'center',
  },
  laterBtnText: {
    fontFamily: 'Nunito_700Bold',
    fontSize:   15,
    color:      '#6b7280',
  },

  // ── Parent auth panel ──────────────────────────────────────────────────────
  parentPanel: {
    flex: 1,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           6,
    paddingHorizontal: 20,
    paddingVertical:   12,
  },
  backBtnText: {
    fontFamily: 'Nunito_600SemiBold',
    fontSize:   15,
    color:      '#9ca3af',
  },

  parentContent: {
    paddingHorizontal: 22,
    paddingBottom:     24,
    gap:               16,
  },

  // Header
  parentHeader: { alignItems: 'center', gap: 8 },
  parentHeaderIcon: { fontSize: 44 },
  parentHeaderTitle: {
    fontFamily:   'Chewy_400Regular',
    fontSize:     26,
    color:        '#e9d5ff',
    letterSpacing: 0.5,
  },
  parentHeaderSub: {
    fontFamily: 'Nunito_400Regular',
    fontSize:   14,
    color:      '#9ca3af',
    textAlign:  'center',
    lineHeight: 20,
  },

  // Scope box
  scopeBox: {
    backgroundColor: '#0d0a2e',
    borderRadius:    16,
    borderWidth:     1,
    borderColor:     '#1e1a4a',
    padding:         16,
    gap:             8,
  },
  scopeTitle: {
    fontFamily: 'Nunito_700Bold',
    fontSize:   13,
    color:      '#7c3aed',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom:  2,
  },
  scopeLine: {
    fontFamily: 'Nunito_400Regular',
    fontSize:   13,
    color:      '#9ca3af',
    lineHeight: 20,
  },

  // Step cards
  stepCard: {
    backgroundColor: '#111130',
    borderRadius:    18,
    borderWidth:     1,
    borderColor:     '#1e1a4a',
    padding:         18,
    gap:             10,
  },
  stepLabel: {
    fontFamily:   'Nunito_800ExtraBold',
    fontSize:     11,
    color:        '#7c3aed',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  stepTitle: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize:   17,
    color:      '#e9d5ff',
  },
  stepBody: {
    fontFamily: 'Nunito_400Regular',
    fontSize:   14,
    color:      '#9ca3af',
    lineHeight: 20,
  },

  // Browser button
  browserBtn:      { borderRadius: 14, overflow: 'hidden' },
  browserBtnInner: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
  },
  browserBtnText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize:   15,
    color:      '#fff',
  },

  altLinkLabel: {
    fontFamily: 'Nunito_400Regular',
    fontSize:   12,
    color:      '#4b5563',
    textAlign:  'center',
  },
  altLink: {
    fontFamily: 'Nunito_700Bold',
    fontSize:   13,
    color:      '#818cf8',
    textAlign:  'center',
    textDecorationLine: 'underline',
  },

  idleHint: {
    fontFamily: 'Nunito_400Regular',
    fontSize:   13,
    color:      '#4b5563',
    textAlign:  'center',
    fontStyle:  'italic',
  },

  // Name input + confirm
  nameInput: {
    backgroundColor: '#0a0a20',
    borderRadius:    14,
    borderWidth:     1,
    borderColor:     '#2a2a4a',
    paddingHorizontal: 16,
    paddingVertical:   13,
    color:           '#e5e7eb',
    fontFamily:      'Nunito_600SemiBold',
    fontSize:        15,
  },
  confirmBtn:         { borderRadius: 14, overflow: 'hidden' },
  confirmBtnDisabled: { opacity: 0.55 },
  confirmBtnInner: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
  },
  confirmBtnText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize:   14,
    color:      '#fff',
  },

  // COPPA
  coppaNote: {
    fontFamily: 'Nunito_400Regular',
    fontSize:   11,
    color:      '#374151',
    lineHeight: 16,
    textAlign:  'center',
    paddingHorizontal: 4,
  },
});
