export interface PresetApp {
  name: string;
  url: string;
  iconEmoji: string;
  iconUrl?: string;
  accentColor: string;
  category: string;
  desktopMode?: boolean;
  forceDarkMode?: boolean;
}

export const PRESET_APPS: PresetApp[] = [
  {
    name: 'ChatGPT',
    url: 'https://chatgpt.com',
    iconEmoji: '🧠',
    accentColor: '#10A37F',
    category: 'ai',
    forceDarkMode: false,
  },
  {
    name: 'Claude AI',
    url: 'https://claude.ai',
    iconEmoji: '🎭',
    accentColor: '#D97706',
    category: 'ai',
    forceDarkMode: false,
  },
  {
    name: 'GitHub',
    url: 'https://github.com',
    iconEmoji: '🐙',
    accentColor: '#8B5CF6',
    category: 'dev',
    forceDarkMode: false,
  },
  {
    name: 'X (Twitter)',
    url: 'https://x.com',
    iconEmoji: '🐦',
    accentColor: '#1D9BF0',
    category: 'social',
    forceDarkMode: false,
  },
  {
    name: 'Reddit',
    url: 'https://reddit.com',
    iconEmoji: '🤖',
    accentColor: '#FF4500',
    category: 'social',
    forceDarkMode: false,
  },
  {
    name: 'YouTube',
    url: 'https://m.youtube.com',
    iconEmoji: '📺',
    accentColor: '#FF0000',
    category: 'media',
    forceDarkMode: false,
  },
  {
    name: 'Notion',
    url: 'https://www.notion.so',
    iconEmoji: '📝',
    accentColor: '#000000',
    category: 'ai',
    forceDarkMode: false,
  },
  {
    name: 'Discord',
    url: 'https://discord.com/app',
    iconEmoji: '🎮',
    accentColor: '#5865F2',
    category: 'social',
    forceDarkMode: false,
  },
  {
    name: 'Spotify Web',
    url: 'https://open.spotify.com',
    iconEmoji: '🎵',
    accentColor: '#1DB954',
    category: 'media',
    forceDarkMode: false,
  },
  {
    name: 'Bluesky',
    url: 'https://bsky.app',
    iconEmoji: '🦋',
    accentColor: '#0285FF',
    category: 'social',
    forceDarkMode: false,
  },
  {
    name: 'Twitch',
    url: 'https://m.twitch.tv',
    iconEmoji: '🟣',
    accentColor: '#9146FF',
    category: 'media',
    forceDarkMode: false,
  },
  {
    name: 'Hacker News',
    url: 'https://news.ycombinator.com',
    iconEmoji: '🟧',
    accentColor: '#FF6600',
    category: 'news',
    forceDarkMode: true,
  },
  {
    name: 'Wikipedia',
    url: 'https://en.m.wikipedia.org',
    iconEmoji: '🌐',
    accentColor: '#334155',
    category: 'news',
    forceDarkMode: true,
  },
  {
    name: 'Google Keep',
    url: 'https://keep.google.com',
    iconEmoji: '💡',
    accentColor: '#FBBF24',
    category: 'ai',
    forceDarkMode: false,
  },
  {
    name: 'Telegram Web',
    url: 'https://web.telegram.org/a/',
    iconEmoji: '✈️',
    accentColor: '#24A1DE',
    category: 'social',
    forceDarkMode: false,
  },
  {
    name: 'Threads',
    url: 'https://www.threads.net',
    iconEmoji: '🧵',
    accentColor: '#E11D48',
    category: 'social',
    forceDarkMode: false,
  },
  {
    name: 'Linear',
    url: 'https://linear.app',
    iconEmoji: '📐',
    accentColor: '#5E6AD2',
    category: 'dev',
    desktopMode: true,
  },
  {
    name: 'Figma',
    url: 'https://www.figma.com',
    iconEmoji: '🎨',
    accentColor: '#F24E1E',
    category: 'dev',
    desktopMode: true,
  },
];

