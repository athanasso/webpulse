import { ThemeMode } from '../types/webapp';
export type { ThemeMode };

export interface ThemeColors {
  background: string;
  card: string;
  cardBorder: string;
  cardHover: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  primary: string;
  primaryHover: string;
  accent: string;
  danger: string;
  success: string;
  warning: string;
  navBackground: string;
  navBorder: string;
  inputBackground: string;
  inputBorder: string;
  statusBar: 'light' | 'dark';
}

export const THEMES: Record<ThemeMode, ThemeColors> = {
  midnight: {
    background: '#070B14',
    card: '#0D1527',
    cardBorder: '#1A294A',
    cardHover: '#131F38',
    text: '#F1F5F9',
    textSecondary: '#94A3B8',
    textMuted: '#64748B',
    primary: '#38BDF8',
    primaryHover: '#0284C7',
    accent: '#818CF8',
    danger: '#F43F5E',
    success: '#10B981',
    warning: '#F59E0B',
    navBackground: '#090F1F',
    navBorder: '#1E293B',
    inputBackground: '#0F172A',
    inputBorder: '#334155',
    statusBar: 'light',
  },
  dark: {
    background: '#0F172A',
    card: '#1E293B',
    cardBorder: '#334155',
    cardHover: '#283548',
    text: '#F8FAFC',
    textSecondary: '#94A3B8',
    textMuted: '#64748B',
    primary: '#6366F1',
    primaryHover: '#4F46E5',
    accent: '#A855F7',
    danger: '#EF4444',
    success: '#22C55E',
    warning: '#EAB308',
    navBackground: '#131D31',
    navBorder: '#1E293B',
    inputBackground: '#1E293B',
    inputBorder: '#475569',
    statusBar: 'light',
  },
  cyberpunk: {
    background: '#05050A',
    card: '#120D24',
    cardBorder: '#381C65',
    cardHover: '#1F143D',
    text: '#00F0FF',
    textSecondary: '#FF007F',
    textMuted: '#795290',
    primary: '#FFE600',
    primaryHover: '#D4BF00',
    accent: '#00FF66',
    danger: '#FF0055',
    success: '#00FF66',
    warning: '#FFE600',
    navBackground: '#0B0718',
    navBorder: '#381C65',
    inputBackground: '#181033',
    inputBorder: '#5E2B97',
    statusBar: 'light',
  },
  light: {
    background: '#F8FAFC',
    card: '#FFFFFF',
    cardBorder: '#E2E8F0',
    cardHover: '#F1F5F9',
    text: '#0F172A',
    textSecondary: '#475569',
    textMuted: '#94A3B8',
    primary: '#2563EB',
    primaryHover: '#1D4ED8',
    accent: '#7C3AED',
    danger: '#DC2626',
    success: '#16A34A',
    warning: '#D97706',
    navBackground: '#FFFFFF',
    navBorder: '#E2E8F0',
    inputBackground: '#F1F5F9',
    inputBorder: '#CBD5E1',
    statusBar: 'dark',
  },
};

export const ACCENT_PALETTE = [
  '#38BDF8', // Sky
  '#6366F1', // Indigo
  '#8B5CF6', // Purple
  '#EC4899', // Pink
  '#F43F5E', // Rose
  '#F97316', // Orange
  '#EAB308', // Amber
  '#10B981', // Emerald
  '#14B8A6', // Teal
  '#06B6D4', // Cyan
];

export const CATEGORIES: { id: string; label: string; icon: string }[] = [
  { id: 'all', label: 'All', icon: 'apps-outline' },
  { id: 'favorites', label: 'Pinned', icon: 'star-outline' },
  { id: 'social', label: 'Social', icon: 'chatbubbles-outline' },
  { id: 'ai', label: 'AI & Tools', icon: 'sparkles-outline' },
  { id: 'dev', label: 'Developer', icon: 'code-slash-outline' },
  { id: 'media', label: 'Media', icon: 'play-circle-outline' },
  { id: 'news', label: 'News', icon: 'newspaper-outline' },
];

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  headerHeight: 56,
  bottomBarHeight: 64,
};

export const BorderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
};

