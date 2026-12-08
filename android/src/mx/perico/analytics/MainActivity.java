package mx.perico.analytics;

import android.app.Activity;
import android.os.Build;
import android.os.Bundle;
import android.net.Uri;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.FrameLayout;
import java.io.*;
import java.util.Locale;
import java.nio.charset.StandardCharsets;

public final class MainActivity extends Activity {
    private WebView browser;
    private String origin;
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(getAssets().open("origin.txt"), StandardCharsets.UTF_8))) {
            origin = reader.readLine();
        } catch (IOException e) { throw new IllegalStateException(e); }
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(0xff121619);
        if (Build.VERSION.SDK_INT >= 35) {
            frame.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets system = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                view.setPadding(system.left, system.top, system.right, system.bottom);
                return insets;
            });
        }
        browser = new WebView(this);
        browser.setBackgroundColor(0xff0e1113);
        browser.getSettings().setJavaScriptEnabled(true);
        browser.getSettings().setAllowFileAccess(false);
        browser.getSettings().setAllowContentAccess(false);
        browser.getSettings().setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        browser.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                return !sameOrigin(uri);
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (!sameOrigin(uri)) return null;
                String path = uri.getPath();
                if (path == null || path.startsWith("/api/")) return null;
                String file = path.equals("/") ? "index.html" : path.substring(1);
                if (file.contains("..") || file.contains("\\")) return null;
                try { return new WebResourceResponse(mime(file), null, getAssets().open("client/" + file)); }
                catch (IOException ignored) { return null; }
            }
        });
        frame.addView(browser);setContentView(frame);
        if (state == null || browser.restoreState(state) == null) browser.loadUrl(origin + "/");
    }
    private boolean sameOrigin(Uri uri) {
        return "https".equals(uri.getScheme()) && Uri.parse(origin).getAuthority().equals(uri.getAuthority());
    }
    private static String mime(String file) {
        String ext = file.substring(file.lastIndexOf('.')+1).toLowerCase(Locale.ROOT);
        switch(ext) {
            case "html": return "text/html"; case "js": return "application/javascript";
            case "css": return "text/css"; case "woff2": return "font/woff2";
            case "webp": return "image/webp"; case "png": return "image/png";
            default: return "application/octet-stream";
        }
    }
    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out);browser.saveState(out); }
    @Override public void onBackPressed() { if (browser.canGoBack()) browser.goBack(); else super.onBackPressed(); }
}
