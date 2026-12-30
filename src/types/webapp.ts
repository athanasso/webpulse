export interface WebApp {
  id: string;
  name: string;
  url: string;
  iconUrl?: string;
  iconEmoji?: string;
  accentColor: string;
  category: string;
  desktopMode: boolean;
  forceDarkMode: boolean;
  shieldEnabled: boolean;
  incognito: boolean;
  pullToRefresh: boolean;
  customUserAgent?: string;
  createdAt: number;
  lastOpenedAt: number;
  openCount: number;
  isPinned: boolean;
  packageName?: string;
}

export type ViewMode = 'grid' | 'list';
export type ThemeMode = 'dark' | 'midnight' | 'cyberpunk' | 'light';

export interface AppSettings {
  theme: ThemeMode;
  viewMode: ViewMode;
  defaultShieldEnabled: boolean;
  defaultDesktopMode: boolean;
  defaultForceDarkMode: boolean;
  keepAwake: boolean;
  hapticsEnabled: boolean;
}

export interface SiteMetadata {
  url: string;
  title: string;
  iconUrl?: string;
  themeColor?: string;
  description?: string;
}

export interface ShieldStats {
  blockedRequestsCount: number;
  blockedElementsCount: number;
}

