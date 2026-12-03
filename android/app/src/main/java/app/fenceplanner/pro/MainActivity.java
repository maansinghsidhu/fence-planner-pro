package app.fenceplanner.pro;

import android.content.Context;
import android.content.Intent;
import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void attachBaseContext(Context newBase) {
        super.attachBaseContext(AppLocaleManager.wrapContext(newBase));
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AppLocalePlugin.class);
        FlavorPlugins.register(this);
        super.onCreate(savedInstanceState);
        applyShortcutRoute(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        applyShortcutRoute(intent);
    }

    private void applyShortcutRoute(Intent intent) {
        if (intent == null || this.bridge == null || this.bridge.getWebView() == null) {
            return;
        }
        String route = intent.getStringExtra("fpp_route");
        if (route != null && !route.isEmpty() && route.matches("[a-z]+")) {
            this.bridge.getWebView().post(() ->
                this.bridge.getWebView().evaluateJavascript(
                    "window.location.hash='#/" + route + "'", null
                )
            );
        }
    }
}
