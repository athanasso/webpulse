import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { WebApp } from '../types/webapp';
import { MetadataService } from '../services/MetadataService';
import { StandaloneAppService } from '../services/StandaloneAppService';
import { BorderRadius, Spacing } from '../constants/theme';

interface WebAppActionModalProps {
  visible: boolean;
  app: WebApp | null;
  isInstalled?: boolean;
  onClose: () => void;
  onOpen: (app: WebApp) => void;
  onInstallStandalone: (app: WebApp) => void;
  onLaunchStandalone: (app: WebApp) => void;
  onEdit: (app: WebApp) => void;
  onTogglePin: (app: WebApp) => void;
  onClearData: (app: WebApp) => void;
  onDelete: (app: WebApp) => void;
}

export const WebAppActionModal: React.FC<WebAppActionModalProps> = ({
  visible,
  app,
  isInstalled = false,
  onClose,
  onOpen,
  onInstallStandalone,
  onLaunchStandalone,
  onEdit,
  onTogglePin,
  onClearData,
  onDelete,
}) => {
  const { colors } = useTheme();

  if (!app) return null;
  const domain = MetadataService.getDomain(app.url);
  const canBuildApk = StandaloneAppService.isSupported();

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <TouchableOpacity activeOpacity={1} onPress={onClose} style={styles.overlay}>
        <View style={[styles.dialogCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <ScrollView showsVerticalScrollIndicator={false}>
            {/* App Info Header */}
            <View style={styles.appHeader}>
              <View style={[styles.iconContainer, { backgroundColor: colors.background }]}>
                {app.iconUrl ? (
                  <Image source={{ uri: app.iconUrl }} style={styles.iconImage} resizeMode="contain" />
                ) : (
                  <Ionicons name="globe-outline" size={24} color={colors.primary} />
                )}
              </View>
              <View style={styles.appHeaderInfo}>
                <Text style={[styles.appName, { color: colors.text }]} numberOfLines={1}>
                  {app.name}
                </Text>
                <Text style={[styles.appDomain, { color: colors.textSecondary }]} numberOfLines={1}>
                  {domain}
                </Text>
                <Text style={[styles.appMeta, { color: isInstalled ? colors.success : colors.textMuted }]}>
                  {isInstalled ? 'Standalone app installed' : `Opened ${app.openCount || 0} times`}
                </Text>
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.cardBorder }]} />

            {/* Standalone App Actions */}
            {canBuildApk && isInstalled && (
              <TouchableOpacity
                style={styles.actionRow}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  onClose();
                  onLaunchStandalone(app);
                }}
              >
                <Ionicons name="open-outline" size={20} color={colors.success} style={styles.actionIcon} />
                <Text style={[styles.actionLabel, { color: colors.success, fontWeight: '700' }]}>
                  Open Standalone App
                </Text>
              </TouchableOpacity>
            )}

            {canBuildApk && (
              <TouchableOpacity
                style={styles.actionRow}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  onClose();
                  onInstallStandalone(app);
                }}
              >
                <Ionicons name="download-outline" size={20} color={colors.primary} style={styles.actionIcon} />
                <Text style={[styles.actionLabel, { color: colors.primary, fontWeight: '700' }]}>
                  {isInstalled ? 'Rebuild & Update Standalone APK' : 'Install as Standalone App (APK)'}
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.actionRow}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onClose();
                onOpen(app);
              }}
            >
              <Ionicons name="eye-outline" size={20} color={colors.text} style={styles.actionIcon} />
              <Text style={[styles.actionLabel, { color: colors.text }]}>Preview in WebPulse</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionRow}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onTogglePin(app);
              }}
            >
              <Ionicons name={app.isPinned ? 'star' : 'star-outline'} size={20} color={colors.text} style={styles.actionIcon} />
              <Text style={[styles.actionLabel, { color: colors.text }]}>
                {app.isPinned ? 'Unpin from Top' : 'Pin to Top'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionRow}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onClose();
                onEdit(app);
              }}
            >
              <Ionicons name="create-outline" size={20} color={colors.text} style={styles.actionIcon} />
              <Text style={[styles.actionLabel, { color: colors.text }]}>Edit App Config</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionRow}
              onPress={() => {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                onClearData(app);
              }}
            >
              <Ionicons name="sparkles-outline" size={20} color={colors.text} style={styles.actionIcon} />
              <Text style={[styles.actionLabel, { color: colors.text }]}>Clear Site Cache & Cookies</Text>
            </TouchableOpacity>

            <View style={[styles.divider, { backgroundColor: colors.cardBorder }]} />

            <TouchableOpacity
              style={styles.actionRow}
              onPress={() => {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
                onDelete(app);
              }}
            >
              <Ionicons name="trash-outline" size={20} color={colors.danger} style={styles.actionIcon} />
              <Text style={[styles.actionLabel, { color: colors.danger, fontWeight: '700' }]}>
                Remove from Library
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </TouchableOpacity>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  dialogCard: {
    width: '100%',
    maxWidth: 380,
    maxHeight: '85%',
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    padding: Spacing.lg,
  },
  appHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  iconImage: {
    width: 36,
    height: 36,
    borderRadius: 8,
  },
  appHeaderInfo: {
    flex: 1,
  },
  appName: {
    fontSize: 16,
    fontWeight: '800',
  },
  appDomain: {
    fontSize: 12,
    marginTop: 2,
  },
  appMeta: {
    fontSize: 11,
    marginTop: 2,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    marginVertical: Spacing.sm,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: Spacing.md,
  },
  actionIcon: {
    width: 24,
    textAlign: 'center',
  },
  actionLabel: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
});
