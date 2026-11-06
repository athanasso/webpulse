import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Switch,
  Alert,
  TextInput,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../context/ThemeContext';
import { StorageService } from '../services/StorageService';
import { AppSettings, ThemeMode } from '../types/webapp';
import { BorderRadius, Spacing, THEMES } from '../constants/theme';

interface SettingsModalProps {
  visible: boolean;
  onClose: () => void;
  onRefreshData: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  visible,
  onClose,
  onRefreshData,
}) => {
  const { theme, colors, setTheme } = useTheme();
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [importText, setImportText] = useState('');
  const [showImportBox, setShowImportBox] = useState(false);

  useEffect(() => {
    if (visible) {
      StorageService.getSettings().then(setSettings);
    }
  }, [visible]);

  if (!settings) return null;

  const updateSetting = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    Haptics.selectionAsync();
    const updated = { ...settings, [key]: value };
    setSettings(updated);
    StorageService.saveSettings(updated);
  };

  const handleExport = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const json = await StorageService.exportBackup();
    await Clipboard.setStringAsync(json);
    Alert.alert('Backup Exported', 'Your WebPulse backup JSON was copied to your clipboard!');
  };

  const handleImport = async () => {
    if (!importText.trim()) return;
    try {
      const res = await StorageService.importBackup(importText.trim());
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Import Complete', `Successfully imported ${res.count} web apps into your library!`);
      setImportText('');
      setShowImportBox(false);
      onRefreshData();
    } catch (e: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Import Failed', e.message || 'Malformed JSON');
    }
  };

  const themes: { id: ThemeMode; label: string; icon: string }[] = [
    { id: 'midnight', label: 'Midnight (OLED)', icon: '🌌' },
    { id: 'dark', label: 'Dark Slate', icon: '🌑' },
    { id: 'cyberpunk', label: 'Cyberpunk Neon', icon: '⚡' },
    { id: 'light', label: 'Light Clean', icon: '☀️' },
  ];

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Settings & Customization</Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Text style={[styles.closeIcon, { color: colors.textMuted }]}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            {/* Theme Picker */}
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Theme & Appearance</Text>
            <View style={styles.themeGrid}>
              {themes.map((t) => {
                const isSelected = theme === t.id;
                const previewColor = THEMES[t.id].background;
                const accentColor = THEMES[t.id].primary;
                return (
                  <TouchableOpacity
                    key={t.id}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setTheme(t.id);
                    }}
                    style={[
                      styles.themeCard,
                      {
                        backgroundColor: previewColor,
                        borderColor: isSelected ? accentColor : colors.cardBorder,
                      },
                    ]}
                  >
                    <Text style={styles.themeEmoji}>{t.icon}</Text>
                    <Text style={[styles.themeLabel, { color: THEMES[t.id].text }]}>{t.label}</Text>
                    {isSelected && <Text style={[styles.checkBadge, { color: accentColor }]}>✓</Text>}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Default Container Toggles */}
            <Text style={[styles.sectionTitle, { color: colors.textSecondary, marginTop: Spacing.xl }]}>
              Default Preferences for New WebApps
            </Text>
            <View style={[styles.togglesCard, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder }]}>
              <View style={styles.toggleRow}>
                <View style={styles.toggleLeft}>
                  <Text style={[styles.toggleTitle, { color: colors.text }]}>🛡️ Default Ad & Tracker Shield</Text>
                  <Text style={[styles.toggleDesc, { color: colors.textMuted }]}>Enable ad-block by default on new webapps</Text>
                </View>
                <Switch
                  value={settings.defaultShieldEnabled}
                  onValueChange={(v) => updateSetting('defaultShieldEnabled', v)}
                  trackColor={{ false: colors.cardBorder, true: colors.primary }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={[styles.divider, { backgroundColor: colors.cardBorder }]} />

              <View style={styles.toggleRow}>
                <View style={styles.toggleLeft}>
                  <Text style={[styles.toggleTitle, { color: colors.text }]}>💻 Default Desktop View</Text>
                  <Text style={[styles.toggleDesc, { color: colors.textMuted }]}>Request desktop site by default</Text>
                </View>
                <Switch
                  value={settings.defaultDesktopMode}
                  onValueChange={(v) => updateSetting('defaultDesktopMode', v)}
                  trackColor={{ false: colors.cardBorder, true: colors.primary }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={[styles.divider, { backgroundColor: colors.cardBorder }]} />

              <View style={styles.toggleRow}>
                <View style={styles.toggleLeft}>
                  <Text style={[styles.toggleTitle, { color: colors.text }]}>📳 Tactile Haptic Feedback</Text>
                  <Text style={[styles.toggleDesc, { color: colors.textMuted }]}>Vibrations on card tap and modal actions</Text>
                </View>
                <Switch
                  value={settings.hapticsEnabled}
                  onValueChange={(v) => updateSetting('hapticsEnabled', v)}
                  trackColor={{ false: colors.cardBorder, true: colors.primary }}
                  thumbColor="#FFFFFF"
                />
              </View>
            </View>

            {/* Backup & Restore */}
            <Text style={[styles.sectionTitle, { color: colors.textSecondary, marginTop: Spacing.xl }]}>
              Backup & Library Portability
            </Text>
            <View style={[styles.backupCard, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder }]}>
              <TouchableOpacity style={[styles.btn, { backgroundColor: colors.cardHover, borderColor: colors.cardBorder }]} onPress={handleExport}>
                <Text style={styles.btnIcon}>📦</Text>
                <Text style={[styles.btnText, { color: colors.text }]}>Export Backup (Copy to Clipboard)</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.btn, { backgroundColor: colors.cardHover, borderColor: colors.cardBorder, marginTop: Spacing.sm }]}
                onPress={() => setShowImportBox(!showImportBox)}
              >
                <Text style={styles.btnIcon}>📥</Text>
                <Text style={[styles.btnText, { color: colors.text }]}>
                  {showImportBox ? 'Cancel Import' : 'Import Backup from JSON'}
                </Text>
              </TouchableOpacity>

              {showImportBox && (
                <View style={styles.importContainer}>
                  <TextInput
                    value={importText}
                    onChangeText={setImportText}
                    placeholder="Paste your WebPulse JSON backup here..."
                    placeholderTextColor={colors.textMuted}
                    multiline
                    numberOfLines={4}
                    style={[styles.importInput, { color: colors.text, borderColor: colors.inputBorder }]}
                  />
                  <TouchableOpacity style={[styles.importSubmitBtn, { backgroundColor: colors.primary }]} onPress={handleImport}>
                    <Text style={styles.importSubmitText}>Confirm Import</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {/* App Footer */}
            <View style={styles.footer}>
              <Text style={[styles.footerTitle, { color: colors.text }]}>WebPulse v1.0.0</Text>
              <Text style={[styles.footerSubtitle, { color: colors.textMuted }]}>
                Universal WebApp Container & Sandboxed Runner
              </Text>
              <Text style={[styles.footerSubtitle, { color: colors.textMuted, marginTop: 2 }]}>
                Created by Emmanouil Athanasopoulos
              </Text>
            </View>
          </ScrollView>
        </View>
      </View>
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
    maxHeight: '88%',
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
  closeIcon: {
    fontSize: 20,
    fontWeight: '700',
  },
  scrollContent: {
    padding: Spacing.lg,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing.sm,
  },
  themeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  themeCard: {
    width: '48%',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 2,
    alignItems: 'center',
    position: 'relative',
  },
  themeEmoji: {
    fontSize: 24,
    marginBottom: 4,
  },
  themeLabel: {
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  checkBadge: {
    position: 'absolute',
    top: 6,
    right: 8,
    fontSize: 14,
    fontWeight: '900',
  },
  togglesCard: {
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
  backupCard: {
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    padding: Spacing.md,
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  btnIcon: {
    fontSize: 16,
  },
  btnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  importContainer: {
    marginTop: Spacing.md,
  },
  importInput: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    fontSize: 12,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  importSubmitBtn: {
    marginTop: Spacing.sm,
    paddingVertical: 10,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
  },
  importSubmitText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  footer: {
    marginTop: Spacing.xxl,
    alignItems: 'center',
    paddingBottom: Spacing.lg,
  },
  footerTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  footerSubtitle: {
    fontSize: 12,
  },
});

