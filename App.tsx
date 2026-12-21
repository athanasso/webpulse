import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useKeepAwake } from 'expo-keep-awake';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { HomeScreen } from './src/screens/HomeScreen';
import { WebRunnerScreen } from './src/screens/WebRunnerScreen';
import { StorageService } from './src/services/StorageService';
import { WebApp } from './src/types/webapp';

function MainNavigator() {
  const { colors } = useTheme();
  useKeepAwake();

  const [activeApp, setActiveApp] = useState<WebApp | null>(null);

  const handleLaunchApp = (app: WebApp) => {
    StorageService.recordOpen(app.id);
    setActiveApp(app);
  };

  const handleUpdateActiveApp = (updated: WebApp) => {
    setActiveApp(updated);
    StorageService.updateWebApp(updated.id, updated);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar style={colors.statusBar} />
      {activeApp ? (
        <SafeAreaView style={styles.safeArea} edges={['top']}>
          <WebRunnerScreen
            app={activeApp}
            onExit={() => setActiveApp(null)}
            onUpdateApp={handleUpdateActiveApp}
          />
        </SafeAreaView>
      ) : (
        <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
          <HomeScreen onLaunchApp={handleLaunchApp} />
        </SafeAreaView>
      )}
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <MainNavigator />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
});

