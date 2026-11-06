import React, { createContext, useContext, useState, useEffect } from 'react';
import { ThemeMode, ThemeColors, THEMES } from '../constants/theme';
import { StorageService } from '../services/StorageService';

interface ThemeContextType {
  theme: ThemeMode;
  colors: ThemeColors;
  setTheme: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'midnight',
  colors: THEMES.midnight,
  setTheme: () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeMode>('midnight');

  useEffect(() => {
    StorageService.getSettings().then((s) => {
      if (s.theme && THEMES[s.theme]) {
        setThemeState(s.theme);
      }
    });
  }, []);

  const setTheme = (mode: ThemeMode) => {
    setThemeState(mode);
    StorageService.getSettings().then((s) => {
      StorageService.saveSettings({ ...s, theme: mode });
    });
  };

  return (
    <ThemeContext.Provider value={{ theme, colors: THEMES[theme], setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);

