package app.fenceplanner.pro;

import android.app.Activity;
import android.content.Context;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.webkit.WebView;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "AppPrint")
public class AppPrintPlugin extends Plugin {

    @PluginMethod
    public void print(PluginCall call) {
        Activity activity = getActivity();
        WebView webView = getBridge() != null ? getBridge().getWebView() : null;
        if (activity == null || webView == null) {
            call.reject("Print service unavailable.");
            return;
        }
        String jobName = call.getString("jobName", "Fence Planner Pro Estimate");
        activity.runOnUiThread(() -> {
            try {
                PrintManager printManager = (PrintManager) activity.getSystemService(Context.PRINT_SERVICE);
                if (printManager == null) {
                    call.reject("Android PrintManager unavailable.");
                    return;
                }
                PrintDocumentAdapter adapter = webView.createPrintDocumentAdapter(jobName);
                printManager.print(jobName, adapter, new PrintAttributes.Builder().build());
                call.resolve();
            } catch (Exception e) {
                call.reject("Could not start print job.", e);
            }
        });
    }
}
