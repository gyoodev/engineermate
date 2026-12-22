package app.techmate.offline;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (bridge == null) return;
        WebView browser = bridge.getWebView();
        String site = bridge.getConfig().getAllowNavigation()[0];
        bridge.setWebViewClient(new BridgeWebViewClient(bridge) {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                // Let Chromium handle the site's cookies, response headers, streams and redirects.
                if (site.equals(request.getUrl().getHost())) return null;
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (site.equals(url.getHost())) {
                    if (!"https".equals(url.getScheme()) || url.getUserInfo() != null ||
                        (url.getPort() != -1 && url.getPort() != 443)) return true;
                    if (request.isForMainFrame() && "/subscription".equals(url.getPath()) &&
                        "checkout".equals(url.getQueryParameter("browser"))) {
                        try {
                            startActivity(new Intent(Intent.ACTION_VIEW, url));
                        } catch (ActivityNotFoundException unavailable) {
                            return false;
                        }
                        return true;
                    }
                }
                return super.shouldOverrideUrlLoading(view, request);
            }
        });
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (browser.canGoBack()) browser.goBack();
                else finish();
            }
        });
    }
}
