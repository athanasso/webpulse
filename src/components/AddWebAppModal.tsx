import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Switch,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { MetadataService } from '../services/MetadataService';
import { StandaloneAppService } from '../services/StandaloneAppService';
import { WebApp } from '../types/webapp';
import { ACCENT_PALETTE, CATEGORIES, Spacing, BorderRadius } from '../constants/theme';

interface AddWebAppModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (
    appData: Omit<WebApp, 'id' | 'createdAt' | 'lastOpenedAt' | 'openCount' | 'isPinned'>,
    installStandalone?: boolean
  ) => void;
  editApp?: WebApp | null;
}

export const AddWebAppModal: React.FC<AddWebAppModalProps> = ({
  visible,
  onClose,
  onSave,
  editApp,
}) => {
  const { colors } = useTheme();
  const canBuildApk = StandaloneAppService.isSupported();

  const [url, setUrl] = useState('');
  const [name, setName] = useState('');
  const [iconUrl, setIconUrl] = useState<string | undefined>(undefined);
  const [accentColor, setAccentColor] = useState(ACCENT_PALETTE[0]);
  const [category, setCategory] = useState('social');
  const [shieldEnabled, setShieldEnabled] = useState(true);
  const [forceDarkMode, setForceDarkMode] = useState(false);
  const [desktopMode, setDesktopMode] = useState(false);
  const [incognito, setIncognito] = useState(false);
  const [pullToRefresh, setPullToRefresh] = useState(true);
  const [isInspecting, setIsInspecting] = useState(false);

  useEffect(() => {
    if (editApp) {
      setUrl(editApp.url);
      setName(editApp.name);
      setIconUrl(editApp.iconUrl);
      setAccentColor(editApp.accentColor);
      setCategory(editApp.category);
      setShieldEnabled(editApp.shieldEnabled);
      setForceDarkMode(editApp.forceDarkMode);
      setDesktopMode(editApp.desktopMode);
      setIncognito(editApp.incognito);
      setPullToRefresh(editApp.pullToRefresh ?? true);
    } else {
      resetForm();
    }
  }, [editApp, visible]);

  const resetForm = () => {
    setUrl('');
    setName('');
    setIconUrl(undefined);
    setAccentColor(ACCENT_PALETTE[0]);
    setCategory('social');
    setShieldEnabled(true);
    setForceDarkMode(false);
    setDesktopMode(false);
    setIncognito(false);
    setPullToRefresh(true);
    setIsInspecting(false);
  };

  const handlePaste = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const text = await Clipboard.getStringAsync();
      if (text && text.trim()) {
        setUrl(text.trim());
        inspectUrl(text.trim());
      }
    } catch (e) {
      console.warn('Clipboard read error:', e);
    }
  };

  const inspectUrl = async (inputUrl: string) => {
    if (!inputUrl) return;
    setIsInspecting(true);
    try {
      const meta = await MetadataService.inspectUrl(inputUrl);
      if (meta.title && !name) {
        setName(meta.title);
      }
      if (meta.iconUrl) {
        setIconUrl(meta.iconUrl);
      }
      if (meta.themeColor) {
        setAccentColor(meta.themeColor);
      }
    } finally {
      setIsInspecting(false);
    }
  };

  const handleSave = (installStandalone: boolean) => {
    if (!url.trim()) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    const finalUrl = MetadataService.normalizeUrl(url);
    const finalName = name.trim() || MetadataService.getDomain(finalUrl);

    onSave(
      {
        url: finalUrl,
        name: finalName,
        iconUrl: iconUrl || MetadataService.getFallbackFavicon(finalUrl),
        accentColor,
        category,
        shieldEnabled,
        forceDarkMode,
        desktopMode,
        incognito,
        pullToRefresh,
      },
      installStandalone
    );
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {editApp ? 'Edit Standalone App' : 'Create Standalone App'}
            </Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="close" size={22} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
            {/* URL Input */}
            <Text style={[styles.label, { color: colors.textSecondary }]}>Website URL</Text>
            <View style={[styles.inputRow, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder }]}>
              <TextInput
                value={url}
                onChangeText={setUrl}
                placeholder="https://example.com"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { color: colors.text }]}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
              />
              <TouchableOpacity style={[styles.pasteButton, { backgroundColor: colors.cardHover }]} onPress={handlePaste}>
                <Text style={[styles.pasteButtonText, { color: colors.primary }]}>Paste</Text>
              </TouchableOpacity>
            </View>

            {/* Inspect Button */}
            <TouchableOpacity
              style={[styles.inspectButton, { borderColor: colors.primary }]}
              onPress={() => inspectUrl(url)}
              disabled={isInspecting || !url.trim()}
            >
              {isInspecting ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <View style={styles.inlineRow}>
                  <Ionicons name="flash-outline" size={14} color={colors.primary} />
                  <Text style={[styles.inspectButtonText, { color: colors.primary }]}>Auto-Detect Title & Icon</Text>
                </View>
              )}
            </TouchableOpacity>

            {/* Preview & Name */}
            <Text style={[styles.label, { color: colors.textSecondary, marginTop: Spacing.md }]}>App Name</Text>
            <View style={styles.nameRow}>
              {iconUrl ? (
                <Image source={{ uri: iconUrl }} style={styles.iconPreview} resizeMode="contain" />
              ) : (
                <View style={[styles.iconPlaceholder, { backgroundColor: accentColor }]}>
                  <Text style={styles.iconPlaceholderText}>{(name || url || 'W').charAt(0).toUpperCase()}</Text>
                </View>
              )}
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="e.g. Notion, Claude, Reddit"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.input,
                  styles.nameInput,
                  { color: colors.text, backgroundColor: colors.inputBackground, borderColor: colors.inputBorder },
                ]}
              />
            </View>

            {/* Accent Color Palette */}
            <Text style={[styles.label, { color: colors.textSecondary, marginTop: Spacing.md }]}>Accent Color</Text>
            <View style={styles.paletteRow}>
              {ACCENT_PALETTE.map((c) => (
                <TouchableOpacity
                  key={c}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setAccentColor(c);
                  }}
                  style={[
                    styles.colorCircle,
                    { backgroundColor: c },
                    accentColor === c && [styles.selectedColorCircle, { borderColor: colors.text }],
                  ]}
                />
              ))}
            </View>

            {/* Category Selector */}
            <Text style={[styles.label, { color: colors.textSecondary, marginTop: Spacing.md }]}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryScroll}>
              {CATEGORIES.filter((c) => c.id !== 'all' && c.id !== 'favorites').map((cat) => {
                const isSelected = category === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setCategory(cat.id);
                    }}
                    style={[
                      styles.categoryOption,
                      {
                        backgroundColor: isSelected ? colors.primary : colors.inputBackground,
                        borderColor: isSelected ? colors.primary : colors.inputBorder,
                      },
                    ]}
                  >
                    <Ionicons
                      name={cat.icon as any}
                      size={14}
                      color={isSelected ? '#FFFFFF' : colors.textSecondary}
                    />
                    <Text style={[styles.categoryOptionText, { color: isSelected ? '#FFFFFF' : colors.textSecondary }]}>
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Sandboxed Capabilities Toggles */}
            <View style={[styles.togglesCard, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder }]}>
              <View style={styles.toggleRow}>
                <View style={styles.toggleLeft}>
                  <View style={styles.inlineRow}>
                    <Ionicons name="shield-checkmark-outline" size={15} color={colors.success} />
                    <Text style={[styles.toggleTitle, { color: colors.text }]}>Ad & Tracker Shield</Text>
                  </View>
                  <Text style={[styles.toggleDesc, { color: colors.textMuted }]}>Blocks ads, telemetry and cosmetic banners</Text>
                </View>
                <Switch
                  value={shieldEnabled}
                  onValueChange={setShieldEnabled}
                  trackColor={{ false: colors.cardBorder, true: colors.primary }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={[styles.divider, { backgroundColor: colors.cardBorder }]} />

              <View style={styles.toggleRow}>
                <View style={styles.toggleLeft}>
                  <View style={styles.inlineRow}>
                    <Ionicons name="moon-outline" size={15} color={colors.accent} />
                    <Text style={[styles.toggleTitle, { color: colors.text }]}>Smart Dark Mode</Text>
                  </View>
                  <Text style={[styles.toggleDesc, { color: colors.textMuted }]}>Forces dark mode without inverting images</Text>
                </View>
                <Switch
                  value={forceDarkMode}
                  onValueChange={setForceDarkMode}
                  trackColor={{ false: colors.cardBorder, true: colors.primary }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={[styles.divider, { backgroundColor: colors.cardBorder }]} />

              <View style={styles.toggleRow}>
                <View style={styles.toggleLeft}>
                  <View style={styles.inlineRow}>
                    <Ionicons name="desktop-outline" size={15} color={colors.primary} />
                    <Text style={[styles.toggleTitle, { color: colors.text }]}>Desktop Mode</Text>
                  </View>
                  <Text style={[styles.toggleDesc, { color: colors.textMuted }]}>Requests full desktop layout & user-agent</Text>
                </View>
                <Switch
                  value={desktopMode}
                  onValueChange={setDesktopMode}
                  trackColor={{ false: colors.cardBorder, true: colors.primary }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={[styles.divider, { backgroundColor: colors.cardBorder }]} />

              <View style={styles.toggleRow}>
                <View style={styles.toggleLeft}>
                  <View style={styles.inlineRow}>
                    <Ionicons name="eye-off-outline" size={15} color={colors.warning} />
                    <Text style={[styles.toggleTitle, { color: colors.text }]}>Incognito Session</Text>
                  </View>
                  <Text style={[styles.toggleDesc, { color: colors.textMuted }]}>Wipes cookies and local cache on close</Text>
                </View>
                <Switch
                  value={incognito}
                  onValueChange={setIncognito}
                  trackColor={{ false: colors.cardBorder, true: colors.primary }}
                  thumbColor="#FFFFFF"
                />
              </View>
            </View>

            {/* Primary Save / Build Standalone Button */}
            {canBuildApk ? (
              <>
                <TouchableOpacity
                  style={[styles.saveButton, { backgroundColor: colors.primary, opacity: url.trim() ? 1 : 0.6 }]}
                  onPress={() => handleSave(true)}
                  disabled={!url.trim()}
                >
                  <View style={styles.inlineRow}>
                    <Ionicons name="download-outline" size={18} color="#FFFFFF" />
                    <Text style={styles.saveButtonText}>
                      {editApp ? 'Save & Install Standalone APK' : 'Create & Install Standalone App'}
                    </Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.secondarySaveButton, { borderColor: colors.cardBorder, opacity: url.trim() ? 1 : 0.6 }]}
                  onPress={() => handleSave(false)}
                  disabled={!url.trim()}
                >
                  <Text style={[styles.secondarySaveButtonText, { color: colors.textSecondary }]}>
                    {editApp ? 'Save Changes Only' : 'Save to Library Only'}
                  </Text>
                </TouchableOpacity>
              </>
            ) : (
              <TouchableOpacity
                style={[styles.saveButton, { backgroundColor: colors.primary, opacity: url.trim() ? 1 : 0.6 }]}
                onPress={() => handleSave(false)}
                disabled={!url.trim()}
              >
                <Text style={styles.saveButtonText}>{editApp ? 'Save Changes' : 'Create WebApp'}</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    borderWidth: 1,
    maxHeight: '90%',
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    paddingBottom: Spacing.xl,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  scrollContent: {
    padding: Spacing.lg,
  },
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing.xs,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.sm,
    height: 48,
  },
  input: {
    flex: 1,
    fontSize: 14,
    height: '100%',
    paddingHorizontal: Spacing.xs,
  },
  pasteButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: BorderRadius.sm,
  },
  pasteButtonText: {
    fontSize: 12,
    fontWeight: '700',
  },
  inspectButton: {
    marginTop: Spacing.xs,
    paddingVertical: 8,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inspectButtonText: {
    fontSize: 12,
    fontWeight: '700',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  iconPreview: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    backgroundColor: '#000000',
  },
  iconPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconPlaceholderText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
  },
  nameInput: {
    flex: 1,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    height: 48,
  },
  paletteRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  colorCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
  },
  selectedColorCircle: {
    borderWidth: 3,
  },
  categoryScroll: {
    gap: Spacing.xs,
    paddingBottom: 4,
  },
  categoryOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginRight: 6,
    gap: 6,
  },
  categoryOptionText: {
    fontSize: 12,
    fontWeight: '600',
  },
  togglesCard: {
    marginTop: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    padding: Spacing.md,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.xs,
  },
  toggleLeft: {
    flex: 1,
    marginRight: Spacing.md,
  },
  toggleTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  toggleDesc: {
    fontSize: 11,
    marginTop: 2,
  },
  divider: {
    height: 1,
    marginVertical: Spacing.sm,
  },
  saveButton: {
    marginTop: Spacing.xl,
    height: 50,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  secondarySaveButton: {
    marginTop: Spacing.sm,
    height: 44,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondarySaveButtonText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
