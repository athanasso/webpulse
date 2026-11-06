import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../context/ThemeContext';
import { WebApp } from '../types/webapp';
import { MetadataService } from '../services/MetadataService';
import { BorderRadius, Spacing } from '../constants/theme';

interface WebAppActionModalProps {
  visible: boolean;
  app: WebApp | null;
  onClose: () => void;
  onOpen: (app: WebApp) => void;
  onEdit: (app: WebApp) => void;
  onTogglePin: (app: WebApp) => void;
  onClearData: (app: WebApp) => void;
  onDelete: (app: WebApp) => void;
}

export const WebAppActionModal: React.FC<WebAppActionModalProps> = ({
  visible,
  app,
  onClose,
  onOpen,
  onEdit,
  onTogglePin,
  onClearData,
  onDelete,
}) => {
  const { colors } = useTheme();

  if (!app) return null;
  const domain = MetadataService.getDomain(app.url);

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <TouchableOpacity activeOpacity={1} onPress={onClose} style={styles.overlay}>
        <View style={[styles.dialogCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          {/* App Info Header */}
          <View style={styles.appHeader}>
            <View style={[styles.iconContainer, { backgroundColor: colors.background }]}>
              {app.iconUrl ? (
                <Image source={{ uri: app.iconUrl }} style={styles.iconImage} resizeMode="contain" />
              ) : (
                <Text style={styles.emojiText}>{app.iconEmoji || '🌐'}</Text>
              )}
            </View>
            <View style={styles.appHeaderInfo}>
              <Text style={[styles.appName, { color: colors.text }]} numberOfLines={1}>
                {app.name}
              </Text>
              <Text style={[styles.appDomain, { color: colors.textSecondary }]} numberOfLines={1}>
                {domain}
              </Text>
              <Text style={[styles.appMeta, { color: colors.textMuted }]}>
                Opened {app.openCount || 0} times
              </Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.cardBorder }]} />

          {/* Action List */}
          <TouchableOpacity
            style={styles.actionRow}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onClose();
              onOpen(app);
            }}
          >
            <Text style={styles.actionIcon}>🚀</Text>
            <Text style={[styles.actionLabel, { color: colors.text }]}>Launch App</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionRow}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onTogglePin(app);
            }}
          >
            <Text style={styles.actionIcon}>📌</Text>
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
            <Text style={styles.actionIcon}>✏️</Text>
            <Text style={[styles.actionLabel, { color: colors.text }]}>Edit Settings</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionRow}
            onPress={() => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
              onClearData(app);
            }}
          >
            <Text style={styles.actionIcon}>🧹</Text>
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
            <Text style={styles.actionIcon}>🗑️</Text>
            <Text style={[styles.actionLabel, { color: colors.danger, fontWeight: '700' }]}>
              Delete WebApp
            </Text>
          </TouchableOpacity>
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
    maxWidth: 360,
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
  emojiText: {
    fontSize: 24,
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
    fontSize: 18,
    width: 24,
    textAlign: 'center',
  },
  actionLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
});

