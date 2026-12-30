import AsyncStorage from '@react-native-async-storage/async-storage';
import { WebApp, AppSettings } from '../types/webapp';

const STORAGE_KEYS = {
  WEBAPPS: 'webpulse_webapps_v1',
  SETTINGS: 'webpulse_settings_v1',
  DISMISSED_PACKAGES: 'webpulse_dismissed_packages_v1',
};

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'midnight',
  viewMode: 'grid',
  defaultShieldEnabled: true,
  defaultDesktopMode: false,
  defaultForceDarkMode: false,
  keepAwake: true,
  hapticsEnabled: true,
};

export class StorageService {
  private static cachedApps: WebApp[] | null = null;
  private static cachedSettings: AppSettings | null = null;

  static async getSettings(): Promise<AppSettings> {
    if (this.cachedSettings) return this.cachedSettings;
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (data) {
        const loaded: AppSettings = { ...DEFAULT_SETTINGS, ...JSON.parse(data) };
        this.cachedSettings = loaded;
        return loaded;
      }
    } catch (e) {
      console.warn('Failed to load settings:', e);
    }
    const fallback: AppSettings = { ...DEFAULT_SETTINGS };
    this.cachedSettings = fallback;
    return fallback;
  }

  static async saveSettings(settings: AppSettings): Promise<void> {
    this.cachedSettings = settings;
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch (e) {
      console.warn('Failed to save settings:', e);
    }
  }

  static async getWebApps(): Promise<WebApp[]> {
    if (this.cachedApps) return this.cachedApps;
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.WEBAPPS);
      if (data) {
        this.cachedApps = JSON.parse(data);
        return this.cachedApps!;
      }
    } catch (e) {
      console.warn('Failed to load webapps:', e);
    }

    this.cachedApps = [];
    return [];
  }

  static async saveWebApps(apps: WebApp[]): Promise<void> {
    this.cachedApps = apps;
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.WEBAPPS, JSON.stringify(apps));
    } catch (e) {
      console.warn('Failed to save webapps:', e);
    }
  }

  static async addWebApp(appData: Omit<WebApp, 'id' | 'createdAt' | 'lastOpenedAt' | 'openCount' | 'isPinned'>): Promise<WebApp> {
    const apps = await this.getWebApps();
    const newApp: WebApp = {
      ...appData,
      id: `app_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      createdAt: Date.now(),
      lastOpenedAt: Date.now(),
      openCount: 0,
      isPinned: false,
    };
    const updated = [newApp, ...apps];
    await this.saveWebApps(updated);
    return newApp;
  }

  static async updateWebApp(id: string, updates: Partial<WebApp>): Promise<WebApp | null> {
    const apps = await this.getWebApps();
    const index = apps.findIndex((a) => a.id === id);
    if (index === -1) return null;
    const updatedApp = { ...apps[index], ...updates };
    apps[index] = updatedApp;
    await this.saveWebApps([...apps]);
    return updatedApp;
  }

  static async deleteWebApp(id: string): Promise<void> {
    const apps = await this.getWebApps();
    const filtered = apps.filter((a) => a.id !== id);
    await this.saveWebApps(filtered);
  }

  static async togglePin(id: string): Promise<boolean> {
    const apps = await this.getWebApps();
    const app = apps.find((a) => a.id === id);
    if (!app) return false;
    app.isPinned = !app.isPinned;
    await this.saveWebApps([...apps]);
    return app.isPinned;
  }

  static async recordOpen(id: string): Promise<void> {
    const apps = await this.getWebApps();
    const app = apps.find((a) => a.id === id);
    if (app) {
      app.openCount = (app.openCount || 0) + 1;
      app.lastOpenedAt = Date.now();
      await this.saveWebApps([...apps]);
    }
  }

  static async exportBackup(): Promise<string> {
    const apps = await this.getWebApps();
    const settings = await this.getSettings();
    return JSON.stringify(
      {
        version: '1.0.0',
        exportedAt: new Date().toISOString(),
        settings,
        webapps: apps,
      },
      null,
      2
    );
  }

  static async importBackup(jsonString: string): Promise<{ count: number }> {
    const parsed = JSON.parse(jsonString);
    if (!Array.isArray(parsed.webapps)) {
      throw new Error('Invalid backup file: webapps array missing');
    }
    const current = await this.getWebApps();
    const currentIds = new Set(current.map((a) => a.id));
    const toAdd = parsed.webapps.filter((a: WebApp) => !currentIds.has(a.id));
    const merged = [...current, ...toAdd];
    await this.saveWebApps(merged);

    if (parsed.settings) {
      await this.saveSettings({ ...DEFAULT_SETTINGS, ...parsed.settings });
    }
    return { count: toAdd.length };
  }

  static async getDismissedPackages(): Promise<string[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.DISMISSED_PACKAGES);
      if (data) return JSON.parse(data);
    } catch {}
    return [];
  }

  static async dismissPackage(packageName: string): Promise<void> {
    if (!packageName) return;
    const current = await this.getDismissedPackages();
    if (current.includes(packageName)) return;
    try {
      await AsyncStorage.setItem(
        STORAGE_KEYS.DISMISSED_PACKAGES,
        JSON.stringify([...current, packageName])
      );
    } catch {}
  }

  static async undismissPackage(packageName: string): Promise<void> {
    if (!packageName) return;
    const current = await this.getDismissedPackages();
    if (!current.includes(packageName)) return;
    try {
      await AsyncStorage.setItem(
        STORAGE_KEYS.DISMISSED_PACKAGES,
        JSON.stringify(current.filter((p) => p !== packageName))
      );
    } catch {}
  }
}

