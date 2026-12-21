import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  useWindowDimensions,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { WebApp, ViewMode } from '../types/webapp';
import { Header } from '../components/Header';
import { WebAppCard } from '../components/WebAppCard';
import { AddWebAppModal } from '../components/AddWebAppModal';
import { PresetsModal } from '../components/PresetsModal';
import { SettingsModal } from '../components/SettingsModal';
import { WebAppActionModal } from '../components/WebAppActionModal';
import { StorageService } from '../services/StorageService';
import { PresetApp } from '../constants/presets';
import { useTheme } from '../context/ThemeContext';
import { BorderRadius, Spacing } from '../constants/theme';

interface HomeScreenProps {
  onLaunchApp: (app: WebApp) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ onLaunchApp }) => {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const gridColumns = width >= 900 ? 4 : width >= 600 ? 3 : 2;

  const [apps, setApps] = useState<WebApp[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  // Modals
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [presetsModalVisible, setPresetsModalVisible] = useState(false);
  const [settingsModalVisible, setSettingsModalVisible] = useState(false);
  const [actionApp, setActionApp] = useState<WebApp | null>(null);
  const [editingApp, setEditingApp] = useState<WebApp | null>(null);

  const loadData = async () => {
    const [storedApps, storedSettings] = await Promise.all([
      StorageService.getWebApps(),
      StorageService.getSettings(),
    ]);
    setApps(storedApps);
    if (storedSettings.viewMode) {
      setViewMode(storedSettings.viewMode);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleToggleViewMode = () => {
    const next: ViewMode = viewMode === 'grid' ? 'list' : 'grid';
    setViewMode(next);
    StorageService.getSettings().then((s) => {
      StorageService.saveSettings({ ...s, viewMode: next });
    });
  };

  // Filtered and sorted apps
  const displayedApps = useMemo(() => {
    let result = [...apps];

    // Category filter
    if (selectedCategory === 'favorites') {
      result = result.filter((a) => a.isPinned);
    } else if (selectedCategory !== 'all') {
      result = result.filter((a) => a.category === selectedCategory);
    }

    // Search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (a) => a.name.toLowerCase().includes(q) || a.url.toLowerCase().includes(q)
      );
    }

    // Sort: pinned first, then last opened
    result.sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return (b.lastOpenedAt || 0) - (a.lastOpenedAt || 0);
    });

    return result;
  }, [apps, selectedCategory, searchQuery]);

  const handleSaveApp = async (
    appData: Omit<WebApp, 'id' | 'createdAt' | 'lastOpenedAt' | 'openCount' | 'isPinned'>
  ) => {
    if (editingApp) {
      await StorageService.updateWebApp(editingApp.id, appData);
      setEditingApp(null);
    } else {
      await StorageService.addWebApp(appData);
    }
    await loadData();
  };

  const handleAddPreset = async (preset: PresetApp) => {
    const settings = await StorageService.getSettings();
    await StorageService.addWebApp({
      name: preset.name,
      url: preset.url,
      iconEmoji: preset.iconEmoji,
      iconUrl: preset.iconUrl,
      accentColor: preset.accentColor,
      category: preset.category,
      desktopMode: preset.desktopMode || settings.defaultDesktopMode,
      forceDarkMode: preset.forceDarkMode || settings.defaultForceDarkMode,
      shieldEnabled: settings.defaultShieldEnabled,
      incognito: false,
      pullToRefresh: true,
    });
    await loadData();
  };

  const handleTogglePin = async (app: WebApp) => {
    await StorageService.togglePin(app.id);
    setActionApp(null);
    await loadData();
  };

  const handleDeleteApp = (app: WebApp) => {
    Alert.alert(
      'Delete WebApp',
      `Are you sure you want to remove "${app.name}" from your WebPulse library?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await StorageService.deleteWebApp(app.id);
            setActionApp(null);
            await loadData();
          },
        },
      ]
    );
  };

  const handleClearData = (app: WebApp) => {
    Alert.alert(
      'Clear Site Data',
      `Clear cookies and local storage for "${app.name}"? You will be logged out of this web app.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear Data',
          style: 'destructive',
          onPress: () => {
            setActionApp(null);
            Alert.alert('Data Cleared', `Site storage for ${app.name} has been reset.`);
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedCategory={selectedCategory}
        onCategorySelect={setSelectedCategory}
        viewMode={viewMode}
        onToggleViewMode={handleToggleViewMode}
        onAddPress={() => {
          setEditingApp(null);
          setAddModalVisible(true);
        }}
        onPresetsPress={() => setPresetsModalVisible(true)}
        onSettingsPress={() => setSettingsModalVisible(true)}
        appCount={apps.length}
      />

      <FlatList
        key={`${viewMode}-${gridColumns}`}
        data={displayedApps}
        keyExtractor={(item) => item.id}
        numColumns={viewMode === 'grid' ? gridColumns : 1}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <WebAppCard
            app={item}
            viewMode={viewMode}
            onPress={onLaunchApp}
            onActionPress={setActionApp}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="globe-outline" size={40} color={colors.textMuted} style={{ marginBottom: 12 }} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              {searchQuery ? 'No WebApps Found' : 'No WebApps in This Category'}
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              {searchQuery
                ? `No apps matched "${searchQuery}". Tap below to create it directly from this URL.`
                : 'Turn any website into an isolated native app with one tap.'}
            </Text>

            <View style={styles.emptyActions}>
              <TouchableOpacity
                style={[styles.emptyButton, { backgroundColor: colors.primary }]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  setEditingApp(null);
                  setAddModalVisible(true);
                }}
              >
                <Text style={styles.emptyButtonText}>+ Add Custom Website</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.emptyButtonSecondary, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setPresetsModalVisible(true);
                }}
              >
                <Text style={[styles.emptyButtonTextSecondary, { color: colors.text }]}>⚡ Browse 1-Tap Presets</Text>
              </TouchableOpacity>
            </View>
          </View>
        }
      />

      {/* Add / Edit WebApp Modal */}
      <AddWebAppModal
        visible={addModalVisible}
        editApp={editingApp}
        onClose={() => {
          setAddModalVisible(false);
          setEditingApp(null);
        }}
        onSave={handleSaveApp}
      />

      {/* Presets Modal */}
      <PresetsModal
        visible={presetsModalVisible}
        onClose={() => setPresetsModalVisible(false)}
        onAddPreset={handleAddPreset}
        existingUrls={apps.map((a) => a.url)}
      />

      {/* Settings Modal */}
      <SettingsModal
        visible={settingsModalVisible}
        onClose={() => setSettingsModalVisible(false)}
        onRefreshData={loadData}
      />

      {/* Action Sheet Modal */}
      <WebAppActionModal
        visible={!!actionApp}
        app={actionApp}
        onClose={() => setActionApp(null)}
        onOpen={(app) => {
          setActionApp(null);
          onLaunchApp(app);
        }}
        onEdit={(app) => {
          setActionApp(null);
          setEditingApp(app);
          setAddModalVisible(true);
        }}
        onTogglePin={handleTogglePin}
        onClearData={handleClearData}
        onDelete={handleDeleteApp}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    padding: Spacing.sm,
    paddingBottom: Spacing.xxl * 2,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxl,
    marginTop: Spacing.xl,
  },
  emptyEmoji: {
    fontSize: 54,
    marginBottom: Spacing.md,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: Spacing.xs,
    maxWidth: 280,
    lineHeight: 18,
  },
  emptyActions: {
    marginTop: Spacing.xl,
    width: '100%',
    maxWidth: 280,
    gap: Spacing.sm,
  },
  emptyButton: {
    paddingVertical: 12,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
  },
  emptyButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  emptyButtonSecondary: {
    paddingVertical: 12,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    borderWidth: 1,
  },
  emptyButtonTextSecondary: {
    fontWeight: '700',
    fontSize: 13,
  },
});

