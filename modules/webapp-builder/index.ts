import { Platform } from 'react-native';
import { EventSubscription, requireOptionalNativeModule } from 'expo-modules-core';

export interface StandaloneBuildConfig {
  id: string;
  name: string;
  url: string;
  iconUrl?: string;
  accentColor: string;
  desktopMode: boolean;
  forceDarkMode: boolean;
  shieldEnabled: boolean;
  incognito: boolean;
  pullToRefresh: boolean;
  customUserAgent?: string;
  packageName?: string;
}

export interface StandaloneBuildProgressEvent {
  packageName: string;
  step: string;
  progress: number;
}

export interface StandaloneBuildResult {
  status: 'launched' | 'needs_permission' | 'unsupported';
  packageName?: string;
  apkPath?: string;
}

export interface InstalledStandaloneConfig {
  packageName: string;
  name: string;
  url: string;
  iconUrl?: string;
  accentColor: string;
  desktopMode: boolean;
  forceDarkMode: boolean;
  shieldEnabled: boolean;
  incognito: boolean;
  pullToRefresh: boolean;
  customUserAgent?: string;
}

interface NativeWebAppBuilderModule {
  canRequestPackageInstalls(): boolean;
  openInstallPermissionSettings(): boolean;
  computePackageName(seed: string): string;
  getInstalledPackages(packageNames: string[]): Record<string, boolean>;
  getInstalledStandaloneConfigs(): InstalledStandaloneConfig[];
  launchInstalledApp(packageName: string): boolean;
  buildAndInstallStandaloneApp(config: StandaloneBuildConfig): Promise<StandaloneBuildResult>;
  addListener?(
    eventName: 'onBuildProgress',
    listener: (event: StandaloneBuildProgressEvent) => void
  ): EventSubscription;
}

const NativeWebAppBuilder =
  Platform.OS === 'android'
    ? requireOptionalNativeModule<NativeWebAppBuilderModule>('WebAppBuilder')
    : null;

export const WebAppBuilder = {
  isAvailable(): boolean {
    return NativeWebAppBuilder !== null;
  },

  canRequestPackageInstalls(): boolean {
    if (!NativeWebAppBuilder) return false;
    return NativeWebAppBuilder.canRequestPackageInstalls();
  },

  openInstallPermissionSettings(): boolean {
    if (!NativeWebAppBuilder) return false;
    return NativeWebAppBuilder.openInstallPermissionSettings();
  },

  computePackageName(seed: string): string | null {
    if (!NativeWebAppBuilder) return null;
    return NativeWebAppBuilder.computePackageName(seed);
  },

  getInstalledPackages(packageNames: string[]): Record<string, boolean> {
    if (!NativeWebAppBuilder || packageNames.length === 0) return {};
    return NativeWebAppBuilder.getInstalledPackages(packageNames);
  },

  getInstalledStandaloneConfigs(): InstalledStandaloneConfig[] {
    if (!NativeWebAppBuilder) return [];
    return NativeWebAppBuilder.getInstalledStandaloneConfigs();
  },

  launchInstalledApp(packageName: string): boolean {
    if (!NativeWebAppBuilder) return false;
    return NativeWebAppBuilder.launchInstalledApp(packageName);
  },

  async buildAndInstallStandaloneApp(
    config: StandaloneBuildConfig
  ): Promise<StandaloneBuildResult> {
    if (!NativeWebAppBuilder) {
      return { status: 'unsupported' };
    }
    return await NativeWebAppBuilder.buildAndInstallStandaloneApp(config);
  },

  addProgressListener(
    listener: (event: StandaloneBuildProgressEvent) => void
  ): EventSubscription | null {
    if (!NativeWebAppBuilder || typeof NativeWebAppBuilder.addListener !== 'function') {
      return null;
    }
    return NativeWebAppBuilder.addListener('onBuildProgress', listener);
  },
};
