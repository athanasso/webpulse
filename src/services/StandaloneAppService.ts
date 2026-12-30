import { Alert, Platform } from 'react-native';
import { WebApp } from '../types/webapp';
import { WebAppBuilder } from '../../modules/webapp-builder';
import { MetadataService } from './MetadataService';
import { StorageService } from './StorageService';

export class StandaloneAppService {
  static isSupported(): boolean {
    return Platform.OS === 'android' && WebAppBuilder.isAvailable();
  }

  static getPackageName(app: WebApp): string {
    if (app.packageName) return app.packageName;
    return WebAppBuilder.computePackageName(app.id) || '';
  }

  static getInstalledMap(apps: WebApp[]): Record<string, boolean> {
    if (!this.isSupported() || apps.length === 0) return {};
    const pkgById: Record<string, string> = {};
    const pkgs: string[] = [];
    for (const app of apps) {
      const pkg = this.getPackageName(app);
      if (pkg) {
        pkgById[app.id] = pkg;
        pkgs.push(pkg);
      }
    }
    const statusByPkg = WebAppBuilder.getInstalledPackages(pkgs);
    const result: Record<string, boolean> = {};
    for (const app of apps) {
      const pkg = pkgById[app.id];
      result[app.id] = pkg ? Boolean(statusByPkg[pkg]) : false;
    }
    return result;
  }

  static async syncInstalledStandaloneApps(existingApps: WebApp[]): Promise<boolean> {
    if (!this.isSupported()) return false;
    const installedConfigs = WebAppBuilder.getInstalledStandaloneConfigs();
    if (installedConfigs.length === 0) return false;

    const dismissed = new Set(await StorageService.getDismissedPackages());
    const knownPkgs = new Set(
      existingApps.map((a) => this.getPackageName(a)).filter(Boolean)
    );

    let added = false;
    for (const cfg of installedConfigs) {
      if (knownPkgs.has(cfg.packageName) || dismissed.has(cfg.packageName)) {
        continue;
      }
      await StorageService.addWebApp({
        name: cfg.name,
        url: cfg.url,
        iconUrl: cfg.iconUrl || MetadataService.getFallbackFavicon(cfg.url),
        accentColor: cfg.accentColor || '#06B6D4',
        category: 'social',
        desktopMode: cfg.desktopMode,
        forceDarkMode: cfg.forceDarkMode,
        shieldEnabled: cfg.shieldEnabled,
        incognito: cfg.incognito,
        pullToRefresh: cfg.pullToRefresh,
        customUserAgent: cfg.customUserAgent || undefined,
        packageName: cfg.packageName,
      });
      added = true;
    }
    return added;
  }

  static launchStandaloneApp(app: WebApp): boolean {
    const pkg = this.getPackageName(app);
    if (!pkg) return false;
    return WebAppBuilder.launchInstalledApp(pkg);
  }

  static async buildAndInstall(
    app: WebApp,
    onProgress?: (step: string, progress: number) => void
  ): Promise<'launched' | 'needs_permission' | 'unsupported'> {
    if (!this.isSupported()) {
      return 'unsupported';
    }

    if (!WebAppBuilder.canRequestPackageInstalls()) {
      Alert.alert(
        'Allow App Installs',
        'Android requires permission for WebPulse to install standalone web apps. Enable "Allow from this source" in Settings, then tap Install again.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Open Settings',
            onPress: () => WebAppBuilder.openInstallPermissionSettings(),
          },
        ]
      );
      return 'needs_permission';
    }

    const packageName = this.getPackageName(app);
    const sub = WebAppBuilder.addProgressListener((event) => {
      if (!packageName || event.packageName === packageName) {
        onProgress?.(event.step, event.progress);
      }
    });

    try {
      const result = await WebAppBuilder.buildAndInstallStandaloneApp({
        id: app.id,
        name: app.name,
        url: app.url,
        iconUrl: app.iconUrl,
        accentColor: app.accentColor,
        desktopMode: app.desktopMode,
        forceDarkMode: app.forceDarkMode,
        shieldEnabled: app.shieldEnabled,
        incognito: app.incognito,
        pullToRefresh: app.pullToRefresh ?? true,
        customUserAgent: app.customUserAgent,
        packageName: packageName || undefined,
      });
      return result.status;
    } finally {
      sub?.remove();
    }
  }
}
