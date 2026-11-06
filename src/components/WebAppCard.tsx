import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import * as Haptics from 'expo-haptics';
import { WebApp, ViewMode } from '../types/webapp';
import { useTheme } from '../context/ThemeContext';
import { MetadataService } from '../services/MetadataService';
import { BorderRadius, Spacing } from '../constants/theme';

interface WebAppCardProps {
  app: WebApp;
  viewMode: ViewMode;
  onPress: (app: WebApp) => void;
  onActionPress: (app: WebApp) => void;
}

export const WebAppCard: React.FC<WebAppCardProps> = ({
  app,
  viewMode,
  onPress,
  onActionPress,
}) => {
  const { colors } = useTheme();
  const [imageError, setImageError] = useState(false);
  const domain = MetadataService.getDomain(app.url);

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

    if (app.iconEmoji) {
      return <Text style={{ fontSize: size * 0.65 }}>{app.iconEmoji}</Text>;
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
              {app.isPinned && <Text style={styles.pinIcon}>📌</Text>}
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
            {app.shieldEnabled && <Text style={styles.badgeEmoji} accessibilityLabel="AdBlock Active">🛡️</Text>}
            {app.desktopMode && <Text style={styles.badgeEmoji} accessibilityLabel="Desktop Mode">💻</Text>}
            {app.forceDarkMode && <Text style={styles.badgeEmoji} accessibilityLabel="Dark Mode">🌙</Text>}
          </View>
          <TouchableOpacity
            style={styles.moreButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            onPress={() => onActionPress(app)}
          >
            <Text style={[styles.moreText, { color: colors.textMuted }]}>⋮</Text>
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
          <Text style={styles.pinIcon}>📌</Text>
        ) : (
          <View style={{ width: 14 }} />
        )}

        <View style={styles.gridBadges}>
          {app.shieldEnabled && <Text style={styles.gridBadgeEmoji}>🛡️</Text>}
          {app.desktopMode && <Text style={styles.gridBadgeEmoji}>💻</Text>}
        </View>

        <TouchableOpacity
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          onPress={() => onActionPress(app)}
        >
          <Text style={[styles.moreText, { color: colors.textMuted }]}>⋮</Text>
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
    minHeight: 140,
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
    gap: 2,
  },
  gridBadgeEmoji: {
    fontSize: 11,
  },
  gridIconContainer: {
    width: 60,
    height: 60,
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
    fontSize: 12,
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
    gap: Spacing.sm,
  },
  badgesRow: {
    flexDirection: 'row',
    gap: 4,
  },
  badgeEmoji: {
    fontSize: 13,
  },
  moreButton: {
    paddingHorizontal: Spacing.sm,
  },
  moreText: {
    fontSize: 18,
    fontWeight: '900',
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

