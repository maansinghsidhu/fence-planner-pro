package app.fenceplanner.pro;

import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private String pendingShortcutRoute = null;

    @Override
    protected void attachBaseContext(Context newBase) {
        super.attachBaseContext(AppLocaleManager.wrapContext(newBase));
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AppLocalePlugin.class);
        registerPlugin(AppPrintPlugin.class);
        FlavorPlugins.register(this);
        super.onCreate(savedInstanceState);
        captureShortcutRoute(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        captureShortcutRoute(intent);
        flushShortcutRoute();
    }

    @Override
    public void onResume() {
        super.onResume();
        flushShortcutRoute();
    }

    private void captureShortcutRoute(Intent intent) {
        if (intent == null) {
            return;
        }
        String route = intent.getStringExtra("fpp_route");
        if (route != null && !route.isEmpty() && route.matches("[a-z]+")) {
            pendingShortcutRoute = route;
        }
    }

    private void flushShortcutRoute() {
        if (pendingShortcutRoute == null || this.bridge == null) {
            return;
        }
        WebView webView = this.bridge.getWebView();
        if (webView == null) {
            return;
        }
        final String targetRoute = pendingShortcutRoute;
        pendingShortcutRoute = null;
        webView.postDelayed(() -> webView.evaluateJavascript(
                "window.location.hash='#/" + targetRoute + "'", null
        ), 250);
    }
}
