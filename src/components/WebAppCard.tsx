import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { WebApp, ViewMode } from '../types/webapp';
import { useTheme } from '../context/ThemeContext';
import { MetadataService } from '../services/MetadataService';
import { StandaloneAppService } from '../services/StandaloneAppService';
import { BorderRadius, Spacing } from '../constants/theme';

interface WebAppCardProps {
  app: WebApp;
  viewMode: ViewMode;
  isInstalled?: boolean;
  onPress: (app: WebApp) => void;
  onInstallPress?: (app: WebApp) => void;
  onActionPress: (app: WebApp) => void;
}

export const WebAppCard: React.FC<WebAppCardProps> = ({
  app,
  viewMode,
  isInstalled = false,
  onPress,
  onInstallPress,
  onActionPress,
}) => {
  const { colors } = useTheme();
  const [imageError, setImageError] = useState(false);
  const domain = MetadataService.getDomain(app.url);
  const canBuildApk = StandaloneAppService.isSupported();

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress(app);
  };

  const handleLongPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onActionPress(app);
  };

  const renderIcon = (size: number) => {
    const iconUri = !imageError && (app.iconUrl || MetadataService.getFallbackFavicon(app.url));

    if (iconUri) {
      return (
        <Image
          source={{ uri: iconUri }}
          style={{ width: size, height: size, borderRadius: size / 4 }}
          onError={() => setImageError(true)}
          resizeMode="contain"
        />
      );
    }

    return (
      <View
        style={[
          styles.letterIcon,
          {
            width: size,
            height: size,
            borderRadius: size / 4,
            backgroundColor: app.accentColor || colors.primary,
          },
        ]}
      >
        <Text style={styles.letterText}>{app.name.charAt(0).toUpperCase()}</Text>
      </View>
    );
  };

  if (viewMode === 'list') {
    return (
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={handlePress}
        onLongPress={handleLongPress}
        style={[
          styles.listCard,
          {
            backgroundColor: colors.card,
            borderColor: app.isPinned ? app.accentColor : colors.cardBorder,
          },
        ]}
      >
        <View style={styles.listLeft}>
          <View style={[styles.iconContainer, { backgroundColor: colors.background }]}>
            {renderIcon(36)}
          </View>
          <View style={styles.listInfo}>
            <View style={styles.titleRow}>
              {app.isPinned && (
                <Ionicons name="star" size={12} color={app.accentColor || colors.primary} style={styles.pinIcon} />
              )}
              <Text style={[styles.listTitle, { color: colors.text }]} numberOfLines={1}>
                {app.name}
              </Text>
            </View>
            <Text style={[styles.listDomain, { color: colors.textSecondary }]} numberOfLines={1}>
              {domain}
            </Text>
          </View>
        </View>

        <View style={styles.listRight}>
          <View style={styles.badgesRow}>
            {app.shieldEnabled && (
              <Ionicons name="shield-checkmark-outline" size={14} color={colors.success} />
            )}
            {app.desktopMode && (
              <Ionicons name="desktop-outline" size={14} color={colors.textSecondary} />
            )}
            {app.forceDarkMode && (
              <Ionicons name="moon-outline" size={14} color={colors.accent} />
            )}
          </View>
          {canBuildApk && onInstallPress && (
            <TouchableOpacity
              style={[
                styles.installPill,
                {
                  backgroundColor: isInstalled ? `${colors.success}20` : `${colors.primary}20`,
                  borderColor: isInstalled ? `${colors.success}66` : `${colors.primary}66`,
                },
              ]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onInstallPress(app);
              }}
            >
              <Ionicons
                name={isInstalled ? 'open-outline' : 'download-outline'}
                size={12}
                color={isInstalled ? colors.success : colors.primary}
              />
              <Text
                style={[
                  styles.installPillText,
                  { color: isInstalled ? colors.success : colors.primary },
                ]}
              >
                {isInstalled ? 'App' : 'Install'}
              </Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.moreButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            onPress={() => onActionPress(app)}
          >
            <Ionicons name="ellipsis-vertical" size={16} color={colors.textMuted} />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  }

  // Grid Card
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={handlePress}
      onLongPress={handleLongPress}
      style={[
        styles.gridCard,
        {
          backgroundColor: colors.card,
          borderColor: app.isPinned ? app.accentColor : colors.cardBorder,
        },
      ]}
    >
      <View style={styles.gridTop}>
        {app.isPinned ? (
          <Ionicons name="star" size={13} color={app.accentColor || colors.primary} />
        ) : (
          <View style={{ width: 14 }} />
        )}

        <View style={styles.gridBadges}>
          {app.shieldEnabled && (
            <Ionicons name="shield-checkmark-outline" size={12} color={colors.success} />
          )}
          {app.desktopMode && (
            <Ionicons name="desktop-outline" size={12} color={colors.textSecondary} />
          )}
        </View>

        <TouchableOpacity
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          onPress={() => onActionPress(app)}
        >
          <Ionicons name="ellipsis-vertical" size={15} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <View style={[styles.gridIconContainer, { backgroundColor: colors.background }]}>
        {renderIcon(44)}
      </View>

      <Text style={[styles.gridTitle, { color: colors.text }]} numberOfLines={1}>
        {app.name}
      </Text>
      <Text style={[styles.gridDomain, { color: colors.textSecondary }]} numberOfLines={1}>
        {domain}
      </Text>

      {canBuildApk && onInstallPress && (
        <TouchableOpacity
          style={[
            styles.gridInstallBtn,
            {
              backgroundColor: isInstalled ? `${colors.success}20` : `${colors.primary}1F`,
              borderColor: isInstalled ? `${colors.success}55` : `${colors.primary}55`,
            },
          ]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onInstallPress(app);
          }}
        >
          <Ionicons
            name={isInstalled ? 'checkmark-circle-outline' : 'download-outline'}
            size={12}
            color={isInstalled ? colors.success : colors.primary}
          />
          <Text
            style={[
              styles.gridInstallText,
              { color: isInstalled ? colors.success : colors.primary },
            ]}
          >
            {isInstalled ? 'Installed' : 'Install APK'}
          </Text>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  gridCard: {
    flex: 1,
    margin: Spacing.xs,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 156,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  gridTop: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  gridBadges: {
    flexDirection: 'row',
    gap: 4,
    alignItems: 'center',
  },
  gridIconContainer: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  gridTitle: {
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    width: '100%',
  },
  gridDomain: {
    fontSize: 11,
    marginTop: 2,
    textAlign: 'center',
    width: '100%',
  },
  gridInstallBtn: {
    marginTop: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  gridInstallText: {
    fontSize: 11,
    fontWeight: '700',
  },
  listCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    marginHorizontal: Spacing.md,
    marginVertical: Spacing.xs,
    borderRadius: BorderRadius.lg,
    borderWidth: 1.5,
    elevation: 1,
  },
  listLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  listInfo: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pinIcon: {
    marginRight: 4,
  },
  listTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  listDomain: {
    fontSize: 12,
    marginTop: 2,
  },
  listRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  badgesRow: {
    flexDirection: 'row',
    gap: 4,
    alignItems: 'center',
  },
  installPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  installPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  moreButton: {
    paddingHorizontal: Spacing.xs,
  },
  letterIcon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 18,
  },
});
