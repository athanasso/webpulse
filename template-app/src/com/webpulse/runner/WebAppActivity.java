package com.webpulse.runner;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.ActivityManager;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.drawable.ClipDrawable;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.LayerDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.CookieManager;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ProgressBar;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

public class WebAppActivity extends Activity {
    private static final int FILE_CHOOSER_REQ = 1001;

    private static final String MOBILE_UA =
        "Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/UD1A.230803.041) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36";
    private static final String DESKTOP_UA =
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";

    private static final String[] BLOCKED_DOMAINS = {
        "doubleclick.net",
        "googlesyndication.com",
        "google-analytics.com",
        "adservice.google.com",
        "facebook.net/tr",
        "adroll.com",
        "criteo.com",
        "outbrain.com",
        "taboola.com",
        "scorecardresearch.com",
        "quantserve.com",
        "amazon-adsystem.com",
        "adnxs.com",
        "pubmatic.com",
        "rubiconproject.com",
        "popads.net",
        "moatads.com",
        "bidswitch.net",
        "smartadserver.com",
        "adform.net",
        "openx.net",
        "casalemedia.com"
    };

    private WebView webView;
    private ProgressBar progressBar;
    private ValueCallback<Uri[]> filePathCallback;

    private String appName = "WebApp";
    private String startUrl = "https://example.com";
    private int accentColor = Color.parseColor("#06B6D4");
    private boolean desktopMode = false;
    private boolean forceDarkMode = false;
    private boolean shieldEnabled = true;
    private boolean incognito = false;
    private boolean pullToRefresh = true;
    private String customUserAgent = "";

    private float pullStartY = -1f;
    private boolean pullTriggered = false;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        loadConfig();

        int bgColor = Color.parseColor("#0A0F1D");
        getWindow().setStatusBarColor(bgColor);
        getWindow().setNavigationBarColor(bgColor);

        try {
            int iconRes = getApplicationInfo().icon;
            Bitmap iconBmp = iconRes != 0 ? BitmapFactory.decodeResource(getResources(), iconRes) : null;
            setTaskDescription(new ActivityManager.TaskDescription(appName, iconBmp, bgColor));
        } catch (Throwable ignored) {}

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(bgColor);
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets bars = insets.getInsets(
                    WindowInsets.Type.systemBars() |
                    WindowInsets.Type.displayCutout() |
                    WindowInsets.Type.ime()
                );
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            } else {
                v.setPadding(
                    insets.getSystemWindowInsetLeft(),
                    insets.getSystemWindowInsetTop(),
                    insets.getSystemWindowInsetRight(),
                    insets.getSystemWindowInsetBottom()
                );
            }
            return insets;
        });

        webView = new WebView(this);
        webView.setLayoutParams(new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT
        ));

        progressBar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        int barHeight = Math.round(3 * getResources().getDisplayMetrics().density);
        FrameLayout.LayoutParams barParams = new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            barHeight,
            Gravity.TOP
        );
        progressBar.setLayoutParams(barParams);
        progressBar.setMax(100);
        ClipDrawable fg = new ClipDrawable(new ColorDrawable(accentColor), Gravity.LEFT, ClipDrawable.HORIZONTAL);
        LayerDrawable layers = new LayerDrawable(new android.graphics.drawable.Drawable[] {
            new ColorDrawable(Color.TRANSPARENT),
            fg
        });
        layers.setId(0, android.R.id.background);
        layers.setId(1, android.R.id.progress);
        progressBar.setProgressDrawable(layers);

        root.addView(webView);
        root.addView(progressBar);
        setContentView(root);

        if (Build.VERSION.SDK_INT >= 30) {
            try {
                WindowInsetsController controller = getWindow().getInsetsController();
                if (controller != null) {
                    controller.setSystemBarsAppearance(0,
                        WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS |
                        WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
                }
            } catch (Throwable ignored) {}
        }
        root.requestApplyInsets();

        configureWebView();

        String launchUrl = startUrl;
        Intent intent = getIntent();
        if (intent != null && intent.getData() != null) {
            String scheme = intent.getData().getScheme();
            if ("http".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme)) {
                launchUrl = intent.getData().toString();
            }
        }
        webView.loadUrl(launchUrl);
    }

    private void loadConfig() {
        try (InputStream is = getAssets().open("webapp_config.json")) {
            byte[] buf = new byte[is.available()];
            int read = 0;
            while (read < buf.length) {
                int n = is.read(buf, read, buf.length - read);
                if (n < 0) break;
                read += n;
            }
            JSONObject obj = new JSONObject(new String(buf, 0, read, StandardCharsets.UTF_8));
            appName = obj.optString("name", appName);
            startUrl = obj.optString("url", startUrl);
            String colorStr = obj.optString("accentColor", "#06B6D4");
            try {
                accentColor = Color.parseColor(colorStr);
            } catch (IllegalArgumentException ignored) {}
            desktopMode = obj.optBoolean("desktopMode", false);
            forceDarkMode = obj.optBoolean("forceDarkMode", false);
            shieldEnabled = obj.optBoolean("shieldEnabled", true);
            incognito = obj.optBoolean("incognito", false);
            pullToRefresh = obj.optBoolean("pullToRefresh", true);
            customUserAgent = obj.optString("customUserAgent", "");
        } catch (Throwable ignored) {}
    }

    @SuppressLint({"SetJavaScriptEnabled", "ClickableViewAccessibility"})
    private void configureWebView() {
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setBuiltInZoomControls(true);
        settings.setDisplayZoomControls(false);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);

        if (customUserAgent != null && !customUserAgent.trim().isEmpty()) {
            settings.setUserAgentString(customUserAgent.trim());
        } else {
            settings.setUserAgentString(desktopMode ? DESKTOP_UA : MOBILE_UA);
        }

        CookieManager cookies = CookieManager.getInstance();
        if (incognito) {
            cookies.setAcceptCookie(false);
            cookies.removeAllCookies(null);
            settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
            webView.clearCache(true);
            webView.clearHistory();
        } else {
            cookies.setAcceptCookie(true);
            cookies.setAcceptThirdPartyCookies(webView, true);
        }

        if (pullToRefresh) {
            float thresholdPx = 90f * getResources().getDisplayMetrics().density;
            webView.setOnTouchListener((v, event) -> {
                switch (event.getActionMasked()) {
                    case MotionEvent.ACTION_DOWN:
                        if (webView.getScrollY() == 0) {
                            pullStartY = event.getY();
                            pullTriggered = false;
                        } else {
                            pullStartY = -1f;
                        }
                        break;
                    case MotionEvent.ACTION_MOVE:
                        if (pullStartY >= 0f && !pullTriggered && webView.getScrollY() == 0) {
                            float dy = event.getY() - pullStartY;
                            if (dy > thresholdPx) {
                                pullTriggered = true;
                                webView.reload();
                            }
                        } else if (webView.getScrollY() > 0) {
                            pullStartY = -1f;
                        }
                        break;
                    case MotionEvent.ACTION_UP:
                    case MotionEvent.ACTION_CANCEL:
                        pullStartY = -1f;
                        pullTriggered = false;
                        break;
                }
                return false;
            });
        }

        webView.setDownloadListener((url, userAgent, contentDisposition, mimetype, contentLength) -> {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
            } catch (Throwable ignored) {}
        });

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if (shieldEnabled && request != null && request.getUrl() != null) {
                    String lower = request.getUrl().toString().toLowerCase(Locale.ROOT);
                    for (String domain : BLOCKED_DOMAINS) {
                        if (lower.contains(domain)) {
                            return new WebResourceResponse(
                                "text/plain",
                                "utf-8",
                                new ByteArrayInputStream(new byte[0])
                            );
                        }
                    }
                }
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (request == null || request.getUrl() == null) return false;
                Uri uri = request.getUrl();
                String scheme = uri.getScheme() != null ? uri.getScheme().toLowerCase(Locale.ROOT) : "";
                if ("http".equals(scheme) || "https".equals(scheme) || "about".equals(scheme) || "data".equals(scheme)) {
                    return false;
                }
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                } catch (Throwable ignored) {}
                return true;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                injectShieldAndDarkMode(view);
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int newProgress) {
                if (newProgress >= 100) {
                    progressBar.setVisibility(View.GONE);
                } else {
                    progressBar.setVisibility(View.VISIBLE);
                    progressBar.setProgress(newProgress);
                }
            }

            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;
                try {
                    Intent chooser = params.createIntent();
                    startActivityForResult(chooser, FILE_CHOOSER_REQ);
                    return true;
                } catch (Throwable e) {
                    filePathCallback = null;
                    return false;
                }
            }
        });
    }

    private void injectShieldAndDarkMode(WebView view) {
        StringBuilder js = new StringBuilder("(function(){");
        if (forceDarkMode) {
            js.append("try{if(!document.getElementById('webpulse-dark-mode')){")
              .append("var s=document.createElement('style');s.id='webpulse-dark-mode';")
              .append("s.textContent='html{filter:invert(90%) hue-rotate(180deg)!important;background:#121212!important;}")
              .append("img,video,canvas,svg,picture,[style*=\"background-image\"]{filter:invert(100%) hue-rotate(180deg)!important;}';")
              .append("(document.head||document.documentElement).appendChild(s);}}catch(e){}");
        }
        if (shieldEnabled) {
            js.append("try{var sel='[class*=\"ad-banner\"],[class*=\"adsbox\"],[class*=\"sponsored-post\"],[id*=\"google_ads\"],ins.adsbygoogle,div[data-ad-slot],div[id*=\"-ad-\"],iframe[src*=\"doubleclick\"],iframe[src*=\"adservice\"],iframe[src*=\"googlesyndication\"]';")
              .append("function strip(){try{var els=document.querySelectorAll(sel);for(var i=0;i<els.length;i++){var el=els[i];if(el&&el.style.display!=='none'){el.style.setProperty('display','none','important');el.style.setProperty('height','0px','important');el.style.setProperty('visibility','hidden','important');}}}catch(e){}}")
              .append("strip();if(!window.__wpObs&&window.MutationObserver){window.__wpObs=new MutationObserver(strip);window.__wpObs.observe(document.body||document.documentElement,{childList:true,subtree:true});}}catch(e){}");
        }
        js.append("window.open=function(u){if(u){window.location.href=u;}return null;};})();");
        view.evaluateJavascript(js.toString(), null);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == FILE_CHOOSER_REQ) {
            if (filePathCallback != null) {
                Uri[] results = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
                filePathCallback.onReceiveValue(results);
                filePathCallback = null;
            }
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            if (incognito) {
                CookieManager.getInstance().removeAllCookies(null);
                webView.clearCache(true);
            }
            webView.destroy();
        }
        super.onDestroy();
    }
}
