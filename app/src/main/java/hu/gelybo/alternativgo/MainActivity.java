package hu.gelybo.alternativgo;

import android.app.Activity;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.BufferedWriter;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.io.OutputStreamWriter;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;

/** Android host for the AlternatívGO mobile interface.
 *  Network calls are proxied here so the WebView does not depend on BKK CORS headers.
 */
public class MainActivity extends Activity {
    private WebView webView;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final ExecutorService executor = Executors.newFixedThreadPool(3);
    private static final String GTFS_URL = "https://go.bkk.hu/api/static/v1/public-gtfs/budapest_gtfs.zip";
    private static final String BKK_HOST = "futar.bkk.hu";
    private static final String GTFS_HOST = "go.bkk.hu";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(android.graphics.Color.rgb(5, 16, 29));
        getWindow().setNavigationBarColor(android.graphics.Color.rgb(5, 16, 29));
        getWindow().getDecorView().setSystemUiVisibility(0);

        webView = new WebView(this);
        webView.setBackgroundColor(android.graphics.Color.rgb(5, 16, 29));
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setLoadsImagesAutomatically(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, android.webkit.WebResourceRequest request) {
                String target = request.getUrl().toString();
                // The UI is bundled locally; external pages are not opened inside the privileged WebView.
                return !target.startsWith("file:///android_asset/");
            }
        });
        webView.addJavascriptInterface(new NativeBridge(), "Altgo");
        setContentView(webView);
        webView.setOnApplyWindowInsetsListener((view, insets) -> {
            android.graphics.Insets systemBars = insets.getInsets(WindowInsets.Type.systemBars());
            view.setPadding(0, systemBars.top, 0, systemBars.bottom);
            return insets;
        });
        webView.requestApplyInsets();
        webView.loadUrl("file:///android_asset/index.html");
    }

    @Override
    public void onBackPressed() {
        if (webView != null) {
            webView.evaluateJavascript("window.altgoHandleBack ? window.altgoHandleBack() : false", value -> {
                if (!"true".equals(value)) super.onBackPressed();
            });
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.removeJavascriptInterface("Altgo");
            webView.destroy();
            webView = null;
        }
        executor.shutdownNow();
        super.onDestroy();
    }

    private void deliver(String requestId, String payload) {
        final String safeId = JSONObject.quote(requestId == null ? "" : requestId);
        final String safePayload = JSONObject.quote(payload == null ? "" : payload);
        mainHandler.post(() -> {
            if (webView != null) {
                webView.evaluateJavascript("window.__nativeResult && window.__nativeResult(" + safeId + "," + safePayload + ");", null);
            }
        });
    }

    private String errorJson(Exception exception) {
        JSONObject out = new JSONObject();
        try {
            out.put("_nativeError", exception.getMessage() == null ? exception.getClass().getSimpleName() : exception.getMessage());
        } catch (Exception ignored) { }
        return out.toString();
    }

    private String httpGet(String targetUrl, int timeoutMs) throws Exception {
        URL url = new URL(targetUrl);
        String host = url.getHost() == null ? "" : url.getHost().toLowerCase();
        if (!(BKK_HOST.equals(host) || GTFS_HOST.equals(host))) {
            throw new SecurityException("Nem engedélyezett adatforrás: " + host);
        }
        if (!"https".equalsIgnoreCase(url.getProtocol())) {
            throw new SecurityException("Csak HTTPS-kapcsolat engedélyezett.");
        }
        HttpURLConnection connection = (HttpURLConnection) url.openConnection();
        connection.setRequestMethod("GET");
        connection.setConnectTimeout(timeoutMs);
        connection.setReadTimeout(timeoutMs);
        connection.setRequestProperty("User-Agent", "AlternativGO-Android/0.1");
        connection.setRequestProperty("Accept", "application/json, application/zip, */*");
        int status = connection.getResponseCode();
        InputStream stream = status >= 200 && status < 300 ? connection.getInputStream() : connection.getErrorStream();
        String body = readText(stream);
        connection.disconnect();
        if (status < 200 || status >= 300) {
            throw new IllegalStateException("HTTP " + status + (body.isEmpty() ? "" : ": " + body.substring(0, Math.min(300, body.length()))));
        }
        return body;
    }

    private String readText(InputStream input) throws Exception {
        if (input == null) return "";
        try (InputStream in = input; ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[16384];
            int count;
            while ((count = in.read(buffer)) != -1) bytes.write(buffer, 0, count);
            return bytes.toString("UTF-8");
        }
    }

    private String loadCatalog() throws Exception {
        File cache = new File(getFilesDir(), "bkk_gtfs_catalog_v1.json");
        long week = 7L * 24L * 60L * 60L * 1000L;
        if (cache.isFile() && System.currentTimeMillis() - cache.lastModified() < week) {
            return readFile(cache);
        }
        try {
            File zipFile = new File(getCacheDir(), "budapest_gtfs.zip");
            downloadFile(GTFS_URL, zipFile);
            String catalog = parseGtfs(zipFile);
            try (FileOutputStream output = new FileOutputStream(cache)) {
                output.write(catalog.getBytes(StandardCharsets.UTF_8));
            }
            return catalog;
        } catch (Exception networkOrParseError) {
            // If an older catalogue exists, do not make a temporary outage block app startup.
            if (cache.isFile()) return readFile(cache);
            throw networkOrParseError;
        }
    }

    private void downloadFile(String targetUrl, File destination) throws Exception {
        URL url = new URL(targetUrl);
        if (!GTFS_HOST.equalsIgnoreCase(url.getHost()) || !"https".equalsIgnoreCase(url.getProtocol())) {
            throw new SecurityException("Érvénytelen GTFS-adatforrás.");
        }
        HttpURLConnection connection = (HttpURLConnection) url.openConnection();
        connection.setConnectTimeout(45000);
        connection.setReadTimeout(90000);
        connection.setRequestProperty("User-Agent", "AlternativGO-Android/0.1");
        int status = connection.getResponseCode();
        if (status < 200 || status >= 300) {
            connection.disconnect();
            throw new IllegalStateException("A GTFS-letöltés HTTP " + status + " hibával tért vissza.");
        }
        try (InputStream input = connection.getInputStream(); OutputStream output = new FileOutputStream(destination)) {
            byte[] buffer = new byte[32768];
            int count;
            while ((count = input.read(buffer)) != -1) output.write(buffer, 0, count);
        } finally {
            connection.disconnect();
        }
    }

    private String readFile(File file) throws Exception {
        try (FileInputStream input = new FileInputStream(file)) {
            return readText(input);
        }
    }

    private String parseGtfs(File file) throws Exception {
        Map<String, JSONObject> routeMap = new LinkedHashMap<>();
        Map<String, String> tripToRoute = new HashMap<>();
        Map<String, JSONObject> stopMap = new LinkedHashMap<>();
        Map<String, Set<String>> stopToRoutes = new HashMap<>();
        Map<String, Set<String>> stopToTypes = new HashMap<>();

        try (ZipFile zip = new ZipFile(file)) {
            try (BufferedReader reader = entryReader(zip, "routes.txt")) {
                String headerLine = reader.readLine();
                if (headerLine != null) {
                    List<String> headers = csv(headerLine);
                    String line;
                    while ((line = reader.readLine()) != null) {
                        List<String> row = csv(line);
                        String id = field(headers, row, "route_id");
                        if (id.isEmpty()) continue;
                        JSONObject route = new JSONObject();
                        route.put("route_id", id);
                        route.put("route_short_name", field(headers, row, "route_short_name"));
                        route.put("route_long_name", field(headers, row, "route_long_name"));
                        route.put("route_type", field(headers, row, "route_type"));
                        route.put("route_color", field(headers, row, "route_color"));
                        routeMap.put(id, route);
                    }
                }
            }
            try (BufferedReader reader = entryReader(zip, "trips.txt")) {
                String headerLine = reader.readLine();
                if (headerLine != null) {
                    List<String> headers = csv(headerLine);
                    String line;
                    while ((line = reader.readLine()) != null) {
                        List<String> row = csv(line);
                        String tripId = field(headers, row, "trip_id");
                        String routeId = field(headers, row, "route_id");
                        if (!tripId.isEmpty() && !routeId.isEmpty()) tripToRoute.put(tripId, routeId);
                    }
                }
            }
            try (BufferedReader reader = entryReader(zip, "stops.txt")) {
                String headerLine = reader.readLine();
                if (headerLine != null) {
                    List<String> headers = csv(headerLine);
                    String line;
                    while ((line = reader.readLine()) != null) {
                        List<String> row = csv(line);
                        String id = field(headers, row, "stop_id");
                        if (id.isEmpty()) continue;
                        JSONObject stop = new JSONObject();
                        stop.put("id", id);
                        stop.put("name", field(headers, row, "stop_name"));
                        stop.put("lat", field(headers, row, "stop_lat"));
                        stop.put("lon", field(headers, row, "stop_lon"));
                        stop.put("parent", field(headers, row, "parent_station"));
                        stop.put("location_type", field(headers, row, "location_type"));
                        stopMap.put(id, stop);
                    }
                }
            }
            try (BufferedReader reader = entryReader(zip, "stop_times.txt")) {
                String headerLine = reader.readLine();
                if (headerLine != null) {
                    List<String> headers = csv(headerLine);
                    String line;
                    while ((line = reader.readLine()) != null) {
                        List<String> row = csv(line);
                        String stopId = field(headers, row, "stop_id");
                        String tripId = field(headers, row, "trip_id");
                        String routeId = tripToRoute.get(tripId);
                        if (stopId == null || stopId.isEmpty() || routeId == null) continue;
                        JSONObject route = routeMap.get(routeId);
                        if (route == null) continue;
                        String shortName = route.optString("route_short_name", "");
                        String routeType = route.optString("route_type", "");
                        stopToRoutes.computeIfAbsent(stopId, k -> new LinkedHashSet<>()).add(shortName);
                        stopToTypes.computeIfAbsent(stopId, k -> new LinkedHashSet<>()).add(routeType);
                    }
                }
            }
        }

        JSONArray routesJson = new JSONArray();
        for (JSONObject route : routeMap.values()) routesJson.put(route);
        JSONArray stopsJson = new JSONArray();
        for (JSONObject stop : stopMap.values()) {
            String id = stop.optString("id", "");
            if (!"0".equals(stop.optString("location_type", "0"))) continue;
            JSONArray routeNames = new JSONArray();
            for (String value : stopToRoutes.getOrDefault(id, Collections.emptySet())) {
                if (value != null && !value.isEmpty()) routeNames.put(value);
            }
            JSONArray routeTypes = new JSONArray();
            for (String value : stopToTypes.getOrDefault(id, Collections.emptySet())) {
                if (value != null && !value.isEmpty()) routeTypes.put(value);
            }
            stop.put("routes", routeNames);
            stop.put("route_types", routeTypes);
            stopsJson.put(stop);
        }
        JSONObject result = new JSONObject();
        result.put("routes", routesJson);
        result.put("stops", stopsJson);
        result.put("generatedAt", System.currentTimeMillis());
        return result.toString();
    }

    private BufferedReader entryReader(ZipFile zip, String wanted) throws Exception {
        ZipEntry entry = zip.getEntry(wanted);
        if (entry == null) throw new IllegalStateException("A GTFS-csomagból hiányzik a " + wanted + " fájl.");
        return new BufferedReader(new InputStreamReader(zip.getInputStream(entry), StandardCharsets.UTF_8), 65536);
    }

    private List<String> csv(String line) {
        List<String> values = new ArrayList<>();
        StringBuilder value = new StringBuilder();
        boolean quoted = false;
        for (int i = 0; i < line.length(); i++) {
            char c = line.charAt(i);
            if (c == '"') {
                if (quoted && i + 1 < line.length() && line.charAt(i + 1) == '"') {
                    value.append('"'); i++;
                } else quoted = !quoted;
            } else if (c == ',' && !quoted) {
                values.add(value.toString()); value.setLength(0);
            } else value.append(c);
        }
        values.add(value.toString());
        return values;
    }

    private String field(List<String> headers, List<String> values, String name) {
        int index = headers.indexOf(name);
        return index >= 0 && index < values.size() ? values.get(index).trim() : "";
    }

    private String vehicleImages() throws Exception {
        JSONArray images = new JSONArray();
        String[] files = getAssets().list("jarmu_kepek");
        if (files == null) files = new String[0];
        Set<String> names = new HashSet<>();
        Collections.addAll(names, files);
        for (String file : files) {
            String lower = file.toLowerCase();
            if (!(lower.endsWith(".png") || lower.endsWith(".jpg") || lower.endsWith(".jpeg") || lower.endsWith(".webp") || lower.endsWith(".gif"))) continue;
            JSONObject row = new JSONObject();
            row.put("file", file);
            int dot = file.lastIndexOf('.');
            String stem = dot > 0 ? file.substring(0, dot) : file;
            row.put("type", stem);
            String creditName = stem + ".credit.txt";
            String credit = "";
            if (names.contains(creditName)) {
                try (InputStream input = getAssets().open("jarmu_kepek/" + creditName)) {
                    credit = readText(input);
                    if (credit.length() > 4000) credit = credit.substring(0, 4000);
                } catch (Exception ignored) { }
            }
            row.put("credit", credit.trim());
            images.put(row);
        }
        return images.toString();
    }

    public class NativeBridge {
        @JavascriptInterface
        public void requestJson(String requestId, String url) {
            executor.execute(() -> {
                try {
                    String response = httpGet(url, 30000);
                    deliver(requestId, response);
                } catch (Exception exception) {
                    deliver(requestId, errorJson(exception));
                }
            });
        }

        @JavascriptInterface
        public void loadGtfsCatalog(String requestId) {
            executor.execute(() -> {
                try {
                    deliver(requestId, loadCatalog());
                } catch (Exception exception) {
                    deliver(requestId, errorJson(exception));
                }
            });
        }

        @JavascriptInterface
        public void listVehicleImages(String requestId) {
            executor.execute(() -> {
                try {
                    deliver(requestId, vehicleImages());
                } catch (Exception exception) {
                    deliver(requestId, errorJson(exception));
                }
            });
        }
    }
}
