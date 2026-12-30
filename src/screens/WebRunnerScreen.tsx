import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  BackHandler,
  Alert,
  Share,
  Modal,
} from 'react-native';
import { WebView, WebViewMessageEvent, WebViewNavigation } from 'react-native-webview';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { WebApp } from '../types/webapp';
import { useTheme } from '../context/ThemeContext';
import { ShieldService } from '../services/ShieldService';
import { MetadataService } from '../services/MetadataService';
import { StandaloneAppService } from '../services/StandaloneAppService';
import { BorderRadius, Spacing } from '../constants/theme';

interface WebRunnerScreenProps {
  app: WebApp;
  onExit: () => void;
  onUpdateApp: (updated: WebApp) => void;
}

export const WebRunnerScreen: React.FC<WebRunnerScreenProps> = ({
  app,
  onExit,
  onUpdateApp,
}) => {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const webViewRef = useRef<any>(null);

  const [currentUrl, setCurrentUrl] = useState(app.url);
  const [canGoBack, setCanGoBack] = useState(false);
  const [canGoForward, setCanGoForward] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  // Runtime overrides
  const [shieldEnabled, setShieldEnabled] = useState(app.shieldEnabled);
  const [desktopMode, setDesktopMode] = useState(app.desktopMode);
  const [forceDarkMode, setForceDarkMode] = useState(app.forceDarkMode);
  const [blockedRequestsCount, setBlockedRequestsCount] = useState(0);
  const [blockedCosmeticCount, setBlockedCosmeticCount] = useState(0);
  const [optionsVisible, setOptionsVisible] = useState(false);
  const [installingStandalone, setInstallingStandalone] = useState(false);

  // Handle hardware Android back button
  useEffect(() => {
    const onBackPress = () => {
      if (canGoBack && webViewRef.current) {
        webViewRef.current.goBack();
        return true;
      }
      onExit();
      return true;
    };

    const backHandler = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => backHandler.remove();
  }, [canGoBack, onExit]);

  // Handle message from injected JS
  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'SHIELD_STATS') {
        setBlockedCosmeticCount(data.blockedCount || 0);
      }
    } catch {}
  };

  const handleToggleShield = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const next = !shieldEnabled;
    setShieldEnabled(next);
    onUpdateApp({ ...app, shieldEnabled: next });
    webViewRef.current?.reload();
  };

  const handleToggleDesktop = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const next = !desktopMode;
    setDesktopMode(next);
    onUpdateApp({ ...app, desktopMode: next });
    webViewRef.current?.reload();
  };

  const handleToggleDarkMode = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const next = !forceDarkMode;
    setForceDarkMode(next);
    onUpdateApp({ ...app, forceDarkMode: next });
    webViewRef.current?.reload();
  };

  const handleShare = async () => {
    try {
      await Share.share({ url: currentUrl, message: `${app.name}: ${currentUrl}` });
    } catch {}
  };

  const handleCopy = async () => {
    await Clipboard.setStringAsync(currentUrl);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Link Copied', currentUrl);
  };

  const handleClearCookiesAndReload = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    webViewRef.current?.clearCache?.(true);
    webViewRef.current?.reload();
    setOptionsVisible(false);
    Alert.alert('Cache Cleared', 'Cookies and local cache cleared for this web app.');
  };

  const handleInstallStandalone = async () => {
    if (installingStandalone) return;
    setInstallingStandalone(true);
    try {
      const updated: WebApp = {
        ...app,
        shieldEnabled,
        desktopMode,
        forceDarkMode,
      };
      onUpdateApp(updated);
      const status = await StandaloneAppService.buildAndInstall(updated);
      if (status === 'launched') {
        setOptionsVisible(false);
      }
    } catch (err: any) {
      Alert.alert('Standalone Build Failed', err?.message || 'Could not build standalone APK.');
    } finally {
      setInstallingStandalone(false);
    }
  };

  const totalBlocked = blockedRequestsCount + blockedCosmeticCount;
  const userAgent = desktopMode
    ? ShieldService.DESKTOP_UA
    : (app.customUserAgent || ShieldService.MOBILE_UA);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Loading Progress Bar */}
      {isLoading && (
        <View style={styles.progressBarBackground}>
          <View
            style={[
              styles.progressBarFill,
              {
                width: `${Math.max(10, Math.round(loadingProgress * 100))}%`,
                backgroundColor: app.accentColor || colors.primary,
              },
            ]}
          />
        </View>
      )}

      {/* Sandboxed WebView */}
      {React.createElement(WebView as any, {
        ref: webViewRef,
        source: { uri: app.url },
        userAgent: userAgent,
        injectedJavaScript: ShieldService.getInjectedScript({ shieldEnabled, forceDarkMode }),
        onMessage: handleMessage,
        onShouldStartLoadWithRequest: (request: WebViewNavigation) => {
          if (shieldEnabled && ShieldService.shouldBlockUrl(request.url)) {
            setBlockedRequestsCount((prev) => prev + 1);
            return false;
          }
          return true;
        },
        onNavigationStateChange: (navState: WebViewNavigation) => {
          setCanGoBack(navState.canGoBack);
          setCanGoForward(navState.canGoForward);
          setCurrentUrl(navState.url);
        },
        onLoadProgress: ({ nativeEvent }: { nativeEvent: { progress: number } }) => {
          setLoadingProgress(nativeEvent.progress);
        },
        onLoadStart: () => setIsLoading(true),
        onLoadEnd: () => setIsLoading(false),
        pullToRefreshEnabled: app.pullToRefresh ?? true,
        incognito: app.incognito,
        domStorageEnabled: true,
        javaScriptEnabled: true,
        allowsBackForwardNavigationGestures: true,
        allowsInlineMediaPlayback: true,
        mediaPlaybackRequiresUserAction: false,
        style: styles.webView,
      })}

      {/* Floating Bottom Navigation Bar */}
      <View
        style={[
          styles.bottomBar,
          {
            backgroundColor: colors.navBackground,
            borderTopColor: colors.navBorder,
            paddingBottom: Math.max(insets.bottom, 10),
          },
        ]}
      >
        {/* Back */}
        <TouchableOpacity
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            webViewRef.current?.goBack();
          }}
          disabled={!canGoBack}
          style={[styles.barButton, !canGoBack && styles.disabledButton]}
        >
          <Text style={[styles.barIcon, { color: canGoBack ? colors.text : colors.textMuted }]}>‹</Text>
        </TouchableOpacity>

        {/* Forward */}
        <TouchableOpacity
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            webViewRef.current?.goForward();
          }}
          disabled={!canGoForward}
          style={[styles.barButton, !canGoForward && styles.disabledButton]}
        >
          <Text style={[styles.barIcon, { color: canGoForward ? colors.text : colors.textMuted }]}>›</Text>
        </TouchableOpacity>

        {/* Reload */}
        <TouchableOpacity
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            webViewRef.current?.reload();
          }}
          style={styles.barButton}
        >
          <Text style={[styles.barIconSmall, { color: colors.text }]}>↻</Text>
        </TouchableOpacity>

        {/* Shield Status Badge */}
        <TouchableOpacity
          onPress={handleToggleShield}
          style={[
            styles.shieldBadge,
            {
              backgroundColor: shieldEnabled ? 'rgba(16, 185, 129, 0.15)' : colors.card,
              borderColor: shieldEnabled ? colors.success : colors.cardBorder,
            },
          ]}
        >
          <Ionicons
            name={shieldEnabled ? 'shield-checkmark-outline' : 'shield-outline'}
            size={14}
            color={shieldEnabled ? colors.success : colors.textMuted}
          />
          <Text
            style={[
              styles.shieldCount,
              { color: shieldEnabled ? colors.success : colors.textMuted },
            ]}
          >
            {shieldEnabled ? (totalBlocked > 0 ? totalBlocked : 'ON') : 'OFF'}
          </Text>
        </TouchableOpacity>

        {/* Desktop Mode */}
        <TouchableOpacity onPress={handleToggleDesktop} style={styles.barButton}>
          <Ionicons
            name={desktopMode ? 'desktop-outline' : 'phone-portrait-outline'}
            size={18}
            color={colors.text}
            style={{ opacity: desktopMode ? 1 : 0.45 }}
          />
        </TouchableOpacity>

        {/* Dark Mode */}
        <TouchableOpacity onPress={handleToggleDarkMode} style={styles.barButton}>
          <Ionicons
            name={forceDarkMode ? 'moon-outline' : 'sunny-outline'}
            size={18}
            color={colors.text}
            style={{ opacity: forceDarkMode ? 1 : 0.45 }}
          />
        </TouchableOpacity>

        {/* More Options */}
        <TouchableOpacity onPress={() => setOptionsVisible(true)} style={styles.barButton}>
          <Ionicons name="ellipsis-horizontal" size={18} color={colors.text} />
        </TouchableOpacity>

        {/* Home / Exit */}
        <TouchableOpacity
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onExit();
          }}
          style={[styles.exitButton, { backgroundColor: colors.cardHover }]}
        >
          <Ionicons name="close" size={16} color={colors.text} />
        </TouchableOpacity>
      </View>

      {/* Runner Options Sheet */}
      <Modal visible={optionsVisible} animationType="fade" transparent onRequestClose={() => setOptionsVisible(false)}>
        <TouchableOpacity activeOpacity={1} onPress={() => setOptionsVisible(false)} style={styles.modalOverlay}>
          <View style={[styles.optionsCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <Text style={[styles.optionsTitle, { color: colors.text }]} numberOfLines={1}>
              {MetadataService.getDomain(currentUrl)}
            </Text>
            <Text style={[styles.optionsUrl, { color: colors.textSecondary }]} numberOfLines={1}>
              {currentUrl}
            </Text>

            <View style={[styles.modalDivider, { backgroundColor: colors.cardBorder }]} />

            {StandaloneAppService.isSupported() && (
              <TouchableOpacity
                style={styles.sheetRow}
                onPress={handleInstallStandalone}
                disabled={installingStandalone}
              >
                <Ionicons name="download-outline" size={18} color={colors.primary} style={styles.sheetIcon} />
                <Text style={[styles.sheetLabel, { color: colors.primary, fontWeight: '700' }]}>
                  {installingStandalone ? 'Building Standalone APK...' : 'Install as Standalone App'}
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity style={styles.sheetRow} onPress={handleCopy}>
              <Ionicons name="copy-outline" size={18} color={colors.text} style={styles.sheetIcon} />
              <Text style={[styles.sheetLabel, { color: colors.text }]}>Copy Current URL</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.sheetRow} onPress={handleShare}>
              <Ionicons name="share-outline" size={18} color={colors.text} style={styles.sheetIcon} />
              <Text style={[styles.sheetLabel, { color: colors.text }]}>Share WebApp Link</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.sheetRow} onPress={handleClearCookiesAndReload}>
              <Ionicons name="sparkles-outline" size={18} color={colors.warning} style={styles.sheetIcon} />
              <Text style={[styles.sheetLabel, { color: colors.warning }]}>Clear Site Cookies & Cache</Text>
            </TouchableOpacity>

            <View style={[styles.modalDivider, { backgroundColor: colors.cardBorder }]} />

            <TouchableOpacity style={styles.sheetRow} onPress={() => setOptionsVisible(false)}>
              <Ionicons name="close-circle-outline" size={18} color={colors.textSecondary} style={styles.sheetIcon} />
              <Text style={[styles.sheetLabel, { color: colors.text }]}>Close Menu</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  progressBarBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    zIndex: 99,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
  },
  progressBarFill: {
    height: '100%',
  },
  webView: {
    flex: 1,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
  },
  barButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledButton: {
    opacity: 0.3,
  },
  barIcon: {
    fontSize: 26,
    fontWeight: '300',
    lineHeight: 30,
  },
  barIconSmall: {
    fontSize: 18,
  },
  shieldBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    gap: 4,
  },
  shieldEmoji: {
    fontSize: 13,
  },
  shieldCount: {
    fontSize: 11,
    fontWeight: '800',
  },
  exitButton: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },
  exitIcon: {
    fontSize: 14,
    fontWeight: '900',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  optionsCard: {
    width: '100%',
    maxWidth: 340,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    padding: Spacing.lg,
  },
  optionsTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  optionsUrl: {
    fontSize: 11,
    marginTop: 2,
  },
  modalDivider: {
    height: 1,
    marginVertical: Spacing.sm,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: Spacing.md,
  },
  sheetIcon: {
    width: 24,
    textAlign: 'center',
  },
  sheetLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
});

