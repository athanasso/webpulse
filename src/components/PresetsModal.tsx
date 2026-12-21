import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  FlatList,
  useWindowDimensions,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { PRESET_APPS, PresetApp } from '../constants/presets';
import { CATEGORIES, Spacing, BorderRadius } from '../constants/theme';
import { WebApp } from '../types/webapp';

interface PresetsModalProps {
  visible: boolean;
  onClose: () => void;
  onAddPreset: (preset: PresetApp) => void;
  existingUrls: string[];
}

export const PresetsModal: React.FC<PresetsModalProps> = ({
  visible,
  onClose,
  onAddPreset,
  existingUrls,
}) => {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const numColumns = width >= 600 ? 3 : 2;
  const [selectedCategory, setSelectedCategory] = useState('all');

  const filteredPresets = PRESET_APPS.filter((p) => {
    if (selectedCategory === 'all') return true;
    return p.category === selectedCategory;
  });

  const handleAdd = (preset: PresetApp) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onAddPreset(preset);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <View>
              <Text style={[styles.modalTitle, { color: colors.text }]}>1-Tap WebApp Presets</Text>
              <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
                Curated web apps ready to launch with zero setup
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="close" size={20} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          {/* Categories */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryScroll}
          >
            {CATEGORIES.filter((c) => c.id !== 'favorites').map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setSelectedCategory(cat.id);
                  }}
                  style={[
                    styles.categoryPill,
                    {
                      backgroundColor: isSelected ? colors.primary : colors.inputBackground,
                      borderColor: isSelected ? colors.primary : colors.cardBorder,
                    },
                  ]}
                >
                  <Ionicons
                    name={cat.icon as any}
                    size={13}
                    color={isSelected ? '#FFFFFF' : colors.textSecondary}
                    style={{ marginRight: 4 }}
                  />
                  <Text
                    style={[
                      styles.categoryLabel,
                      { color: isSelected ? '#FFFFFF' : colors.textSecondary, fontWeight: isSelected ? '700' : '500' },
                    ]}
                  >
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Preset Grid */}
          <FlatList
            key={`presets-${numColumns}`}
            data={filteredPresets}
            keyExtractor={(item) => item.url}
            numColumns={numColumns}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => {
              const isAdded = existingUrls.some((u) => u.toLowerCase() === item.url.toLowerCase());
              return (
                <View
                  style={[
                    styles.presetCard,
                    {
                      backgroundColor: colors.inputBackground,
                      borderColor: isAdded ? colors.primary : colors.cardBorder,
                    },
                  ]}
                >
                  <View style={[styles.iconContainer, { backgroundColor: item.accentColor }]}>
                    <Text style={styles.presetEmoji}>{item.iconEmoji}</Text>
                  </View>
                  <Text style={[styles.presetName, { color: colors.text }]} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={[styles.presetUrl, { color: colors.textMuted }]} numberOfLines={1}>
                    {item.url.replace(/^https?:\/\//, '')}
                  </Text>

                  <TouchableOpacity
                    style={[
                      styles.actionBtn,
                      {
                        backgroundColor: isAdded ? colors.card : colors.primary,
                        borderColor: isAdded ? colors.cardBorder : colors.primary,
                      },
                    ]}
                    onPress={() => handleAdd(item)}
                    disabled={isAdded}
                  >
                    <Text
                      style={[
                        styles.actionBtnText,
                        { color: isAdded ? colors.textMuted : '#FFFFFF' },
                      ]}
                    >
                      {isAdded ? '✓ Added' : '+ Add to Library'}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            }}
          />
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
    height: '85%',
    width: '100%',
    maxWidth: 680,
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
  modalSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  closeIcon: {
    fontSize: 20,
    fontWeight: '700',
  },
  categoryScroll: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    gap: Spacing.xs,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    marginRight: 6,
    gap: 4,
  },
  categoryEmoji: {
    fontSize: 12,
  },
  categoryLabel: {
    fontSize: 12,
  },
  listContent: {
    padding: Spacing.md,
  },
  presetCard: {
    flex: 1,
    margin: Spacing.xs,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  presetEmoji: {
    fontSize: 22,
  },
  presetName: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  presetUrl: {
    fontSize: 11,
    marginTop: 2,
    textAlign: 'center',
  },
  actionBtn: {
    marginTop: Spacing.sm,
    width: '100%',
    paddingVertical: 6,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  actionBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
});

