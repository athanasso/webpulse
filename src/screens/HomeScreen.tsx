import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  useWindowDimensions,
  AppState,
  Modal,
  ActivityIndicator,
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
import { StandaloneAppService } from '../services/StandaloneAppService';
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
  const [installedMap, setInstalledMap] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [buildingState, setBuildingState] = useState<{
    appName: string;
    step: string;
    progress: number;
  } | null>(null);

  // Modals
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [presetsModalVisible, setPresetsModalVisible] = useState(false);
  const [settingsModalVisible, setSettingsModalVisible] = useState(false);
  const [actionApp, setActionApp] = useState<WebApp | null>(null);
  const [editingApp, setEditingApp] = useState<WebApp | null>(null);

  const refreshInstalledStatus = useCallback((appList: WebApp[]) => {
    setInstalledMap(StandaloneAppService.getInstalledMap(appList));
  }, []);

  const loadData = useCallback(async () => {
    const [storedApps, storedSettings] = await Promise.all([
      StorageService.getWebApps(),
      StorageService.getSettings(),
    ]);
    setApps(storedApps);
    refreshInstalledStatus(storedApps);
    if (storedSettings.viewMode) {
      setViewMode(storedSettings.viewMode);
    }
  }, [refreshInstalledStatus]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        refreshInstalledStatus(apps);
      }
    });
    return () => sub.remove();
  }, [apps, refreshInstalledStatus]);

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

    if (selectedCategory === 'favorites') {
      result = result.filter((a) => a.isPinned);
    } else if (selectedCategory !== 'all') {
      result = result.filter((a) => a.category === selectedCategory);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (a) => a.name.toLowerCase().includes(q) || a.url.toLowerCase().includes(q)
      );
    }

    result.sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return (b.lastOpenedAt || 0) - (a.lastOpenedAt || 0);
    });

    return result;
  }, [apps, selectedCategory, searchQuery]);

  const handleInstallStandalone = async (app: WebApp) => {
    if (!StandaloneAppService.isSupported()) {
      Alert.alert('Android Only', 'Standalone APK creation is supported on Android devices.');
      return;
    }

    setBuildingState({
      appName: app.name,
      step: 'Preparing standalone app...',
      progress: 0.1,
    });

    try {
      const status = await StandaloneAppService.buildAndInstall(app, (step, progress) => {
        setBuildingState({ appName: app.name, step, progress });
      });
      if (status === 'launched' && !app.packageName) {
        const pkg = StandaloneAppService.getPackageName(app);
        if (pkg) {
          await StorageService.updateWebApp(app.id, { packageName: pkg });
          await loadData();
        }
      }
    } catch (err: any) {
      Alert.alert('Standalone Build Failed', err?.message || 'Could not build standalone APK.');
    } finally {
      setBuildingState(null);
    }
  };

  const handleCardInstallOrLaunch = (app: WebApp) => {
    if (installedMap[app.id]) {
      const launched = StandaloneAppService.launchStandaloneApp(app);
      if (launched) return;
      refreshInstalledStatus(apps);
    }
    handleInstallStandalone(app);
  };

  const handleSaveApp = async (
    appData: Omit<WebApp, 'id' | 'createdAt' | 'lastOpenedAt' | 'openCount' | 'isPinned'>,
    installStandalone = false
  ) => {
    let savedApp: WebApp | null = null;
    if (editingApp) {
      savedApp = await StorageService.updateWebApp(editingApp.id, appData);
      setEditingApp(null);
    } else {
      savedApp = await StorageService.addWebApp(appData);
    }
    await loadData();
    if (installStandalone && savedApp) {
      await handleInstallStandalone(savedApp);
    }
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
            isInstalled={Boolean(installedMap[item.id])}
            onPress={onLaunchApp}
            onInstallPress={handleCardInstallOrLaunch}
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
                ? `No apps matched "${searchQuery}". Tap below to create a standalone app from this URL.`
                : 'Turn any website into a standalone Android app with one tap.'}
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
                <Text style={styles.emptyButtonText}>+ Create Standalone App</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.emptyButtonSecondary, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setPresetsModalVisible(true);
                }}
              >
                <View style={styles.inlineRow}>
                  <Ionicons name="flash-outline" size={14} color={colors.text} />
                  <Text style={[styles.emptyButtonTextSecondary, { color: colors.text }]}>Browse 1-Tap Presets</Text>
                </View>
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
        isInstalled={actionApp ? Boolean(installedMap[actionApp.id]) : false}
        onClose={() => setActionApp(null)}
        onOpen={(app) => {
          setActionApp(null);
          onLaunchApp(app);
        }}
        onInstallStandalone={(app) => {
          setActionApp(null);
          handleInstallStandalone(app);
        }}
        onLaunchStandalone={(app) => {
          setActionApp(null);
          if (!StandaloneAppService.launchStandaloneApp(app)) {
            refreshInstalledStatus(apps);
            Alert.alert('App Not Found', 'This standalone app was uninstalled. Tap Install to rebuild it.');
          }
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

      {/* Standalone APK Build Progress Modal */}
      <Modal visible={!!buildingState} transparent animationType="fade">
        <View style={styles.buildOverlay}>
          <View style={[styles.buildCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.buildTitle, { color: colors.text }]} numberOfLines={1}>
              Building {buildingState?.appName}
            </Text>
            <Text style={[styles.buildStep, { color: colors.textSecondary }]}>
              {buildingState?.step}
            </Text>
            <View style={[styles.buildTrack, { backgroundColor: colors.inputBackground }]}>
              <View
                style={[
                  styles.buildFill,
                  {
                    backgroundColor: colors.primary,
                    width: `${Math.round((buildingState?.progress || 0.1) * 100)}%`,
                  },
                ]}
              />
            </View>
          </View>
        </View>
      </Modal>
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
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  buildOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  buildCard: {
    width: '100%',
    maxWidth: 320,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.sm,
  },
  buildTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: Spacing.xs,
  },
  buildStep: {
    fontSize: 13,
    textAlign: 'center',
  },
  buildTrack: {
    width: '100%',
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    marginTop: Spacing.xs,
  },
  buildFill: {
    height: '100%',
  },
});
