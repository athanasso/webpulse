export class ShieldService {
  static readonly MOBILE_UA =
    'Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/UD1A.230803.041) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';

  static readonly DESKTOP_UA =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';

  private static readonly BLOCKED_DOMAINS = [
    'doubleclick.net',
    'googlesyndication.com',
    'google-analytics.com',
    'adservice.google.com',
    'facebook.net/tr',
    'adroll.com',
    'criteo.com',
    'outbrain.com',
    'taboola.com',
    'scorecardresearch.com',
    'quantserve.com',
    'amazon-adsystem.com',
    'adnxs.com',
    'pubmatic.com',
    'rubiconproject.com',
    'popads.net',
    'moatads.com',
    'bidswitch.net',
    'smartadserver.com',
    'adform.net',
    'openx.net',
    'casalemedia.com',
  ];

  static shouldBlockUrl(url: string): boolean {
    if (!url) return false;
    const lower = url.toLowerCase();
    for (const domain of this.BLOCKED_DOMAINS) {
      if (lower.includes(domain)) {
        return true;
      }
    }
    return false;
  }

  static getInjectedScript(options: {
    shieldEnabled: boolean;
    forceDarkMode: boolean;
  }): string {
    return `
(function() {
  var blockedCount = 0;

  // 1. Force Dark Mode Engine
  if (${options.forceDarkMode}) {
    try {
      var darkStyle = document.createElement('style');
      darkStyle.id = 'webpulse-dark-mode';
      darkStyle.innerHTML = \`
        html {
          filter: invert(90%) hue-rotate(180deg) !important;
          background: #121212 !important;
        }
        img, video, canvas, svg, picture, [style*="background-image"] {
          filter: invert(100%) hue-rotate(180deg) !important;
        }
      \`;
      if (!document.getElementById('webpulse-dark-mode')) {
        (document.head || document.documentElement).appendChild(darkStyle);
      }
    } catch(e) {}
  }

  // 2. Ad & Tracker Cosmetic Shield
  if (${options.shieldEnabled}) {
    var adSelectors = [
      '[class*="ad-banner"]',
      '[class*="adsbox"]',
      '[class*="sponsored-post"]',
      '[id*="google_ads"]',
      'ins.adsbygoogle',
      'div[data-ad-slot]',
      'div[id*="-ad-"]',
      'iframe[src*="doubleclick"]',
      'iframe[src*="adservice"]',
      'iframe[src*="googlesyndication"]'
    ];

    function stripAds() {
      try {
        var selectorStr = adSelectors.join(', ');
        var elements = document.querySelectorAll(selectorStr);
        for (var i = 0; i < elements.length; i++) {
          var el = elements[i];
          if (el && el.style.display !== 'none') {
            el.style.setProperty('display', 'none', 'important');
            el.style.setProperty('height', '0px', 'important');
            el.style.setProperty('visibility', 'hidden', 'important');
            blockedCount++;
          }
        }
        if (blockedCount > 0 && window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'SHIELD_STATS',
            blockedCount: blockedCount
          }));
        }
      } catch(e) {}
    }

    // Run immediately and observe DOM additions
    stripAds();
    if (window.MutationObserver) {
      var observer = new MutationObserver(function() {
        stripAds();
      });
      observer.observe(document.body || document.documentElement, {
        childList: true,
        subtree: true
      });
    }
  }

  // 3. Prevent popup windows from breaking out of WebView
  window.open = function(url) {
    if (url) {
      window.location.href = url;
    }
    return null;
  };
})();
true;
`;
  }
}

