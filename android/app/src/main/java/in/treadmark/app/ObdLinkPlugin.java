package in.treadmark.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothManager;
import android.bluetooth.BluetoothSocket;
import android.content.Context;
import android.content.Intent;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.Closeable;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.lang.reflect.Method;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * A byte pipe to an ELM327 OBD2 adapter over classic Bluetooth (Serial Port Profile) or Wi-Fi (TCP).
 * The web app (lib/obd/native-transports.ts) speaks the ELM327 protocol over it; this class only moves
 * text. One link at a time. Events: "data" { data } for every chunk read, "closed" { reason } when the
 * link drops by itself (not after disconnect()).
 */
@SuppressLint("MissingPermission")
@CapacitorPlugin(
    name = "ObdLink",
    permissions = { @Permission(alias = "bluetooth", strings = { Manifest.permission.BLUETOOTH_CONNECT }) }
)
public class ObdLinkPlugin extends Plugin {

    /** Bluetooth Serial Port Profile. */
    private static final UUID SPP = UUID.fromString("00001101-0000-1000-8000-00805f9b34fb");
    private static final int WIFI_TIMEOUT_MS = 6000;
    /** Names cheap ELM327 dongles use, so the picker can list them first. */
    private static final String[] OBD_NAMES = { "obd", "elm", "v-link", "vlink", "vgate", "konnwei", "icar", "obdlink", "viecar", "scan" };

    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private final Object lock = new Object();
    private Closeable socket;
    private OutputStream out;
    /** Bumped on every connect and disconnect, so a reader from an old link never reports on a new one. */
    private int generation = 0;

    // ---- Permissions ----

    /** BLUETOOTH_CONNECT is a runtime permission from Android 12; before that the manifest grant is enough. */
    private boolean needsBluetoothPermission() {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && getPermissionState("bluetooth") != PermissionState.GRANTED;
    }

    @PermissionCallback
    private void bluetoothPermission(PluginCall call) {
        if (needsBluetoothPermission()) {
            call.reject("Nearby devices permission was not given", "permission");
            return;
        }
        if ("listPaired".equals(call.getMethodName())) listPaired(call);
        else if ("connectClassic".equals(call.getMethodName())) connectClassic(call);
        else call.reject("Unknown method", "failed");
    }

    private BluetoothAdapter adapter() {
        BluetoothManager manager = (BluetoothManager) getContext().getSystemService(Context.BLUETOOTH_SERVICE);
        return manager == null ? null : manager.getAdapter();
    }

    // ---- Methods ----

    /** Paired (bonded) devices, likely scanners first. Classic dongles must be paired in Android settings. */
    @PluginMethod
    public void listPaired(PluginCall call) {
        if (needsBluetoothPermission()) {
            requestPermissionForAlias("bluetooth", call, "bluetoothPermission");
            return;
        }
        BluetoothAdapter bt = adapter();
        if (bt == null) {
            call.reject("This phone has no Bluetooth", "unsupported");
            return;
        }
        JSObject result = new JSObject();
        result.put("enabled", bt.isEnabled());
        JSArray devices = new JSArray();
        JSArray others = new JSArray();
        if (bt.isEnabled()) {
            Set<BluetoothDevice> bonded = bt.getBondedDevices();
            for (BluetoothDevice d : bonded) {
                // Classic or dual-mode only; BLE-only devices can't carry SPP.
                if (d.getType() == BluetoothDevice.DEVICE_TYPE_LE) continue;
                String name = d.getName();
                JSObject item = new JSObject();
                item.put("name", name);
                item.put("address", d.getAddress());
                boolean likely = looksLikeObd(name);
                item.put("likelyObd", likely);
                (likely ? devices : others).put(item);
            }
        }
        for (int i = 0; i < others.length(); i++) devices.put(others.opt(i));
        result.put("devices", devices);
        call.resolve(result);
    }

    private static boolean looksLikeObd(String name) {
        if (name == null) return false;
        String n = name.toLowerCase(Locale.ROOT);
        for (String hint : OBD_NAMES) if (n.contains(hint)) return true;
        return false;
    }

    @PluginMethod
    public void openBluetoothSettings(PluginCall call) {
        Intent intent = new Intent(Settings.ACTION_BLUETOOTH_SETTINGS);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
        call.resolve();
    }

    @PluginMethod
    public void openWifiSettings(PluginCall call) {
        Intent intent = new Intent(Settings.ACTION_WIFI_SETTINGS);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
        call.resolve();
    }

    @PluginMethod
    public void connectClassic(PluginCall call) {
        if (needsBluetoothPermission()) {
            requestPermissionForAlias("bluetooth", call, "bluetoothPermission");
            return;
        }
        String address = call.getString("address");
        BluetoothAdapter bt = adapter();
        if (bt == null) {
            call.reject("This phone has no Bluetooth", "unsupported");
            return;
        }
        if (!bt.isEnabled()) {
            call.reject("Bluetooth is off", "bluetooth_off");
            return;
        }
        if (address == null || !BluetoothAdapter.checkBluetoothAddress(address)) {
            call.reject("Not a Bluetooth address", "failed");
            return;
        }
        BluetoothDevice device = bt.getRemoteDevice(address);
        io.execute(() -> {
            closeLink();
            try {
                // Discovery slows RFCOMM connects down a lot; stopping it needs BLUETOOTH_SCAN on Android 12+.
                bt.cancelDiscovery();
            } catch (SecurityException ignored) {
                // Not granted: connect anyway.
            }
            BluetoothSocket s = openRfcomm(device);
            if (s == null) {
                call.reject("Couldn't open the scanner", "open_failed");
                return;
            }
            try {
                attach(s, s.getInputStream(), s.getOutputStream());
            } catch (IOException e) {
                closeQuietly(s);
                call.reject("Couldn't open the scanner", "open_failed");
                return;
            }
            JSObject result = new JSObject();
            result.put("name", device.getName());
            call.resolve(result);
        });
    }

    /** Tries the standard secure socket, then insecure, then channel 1, which many ELM327 clones need. */
    private BluetoothSocket openRfcomm(BluetoothDevice device) {
        BluetoothSocket s = null;
        try {
            s = device.createRfcommSocketToServiceRecord(SPP);
            s.connect();
            return s;
        } catch (IOException e) {
            closeQuietly(s);
        }
        try {
            s = device.createInsecureRfcommSocketToServiceRecord(SPP);
            s.connect();
            return s;
        } catch (IOException e) {
            closeQuietly(s);
        }
        try {
            Method m = device.getClass().getMethod("createRfcommSocket", int.class);
            s = (BluetoothSocket) m.invoke(device, 1);
            if (s == null) return null;
            s.connect();
            return s;
        } catch (Exception e) {
            closeQuietly(s);
            return null;
        }
    }

    /**
     * Wi-Fi ELM327 dongles make their own hotspot (usually 192.168.0.10:35000) with no internet. Android
     * may keep sending traffic over mobile data, so the socket is bound to the Wi-Fi network directly.
     */
    @PluginMethod
    public void connectWifi(PluginCall call) {
        String host = call.getString("host", "192.168.0.10");
        int port = call.getInt("port", 35000);
        io.execute(() -> {
            closeLink();
            Socket s = null;
            try {
                Network wifi = wifiNetwork();
                s = wifi != null ? wifi.getSocketFactory().createSocket() : new Socket();
                s.setTcpNoDelay(true);
                s.connect(new InetSocketAddress(host, port), WIFI_TIMEOUT_MS);
                attach(s, s.getInputStream(), s.getOutputStream());
                JSObject result = new JSObject();
                result.put("name", host + ":" + port);
                call.resolve(result);
            } catch (IOException | IllegalArgumentException e) {
                closeQuietly(s);
                call.reject("Couldn't reach the scanner on Wi-Fi", "wifi_failed");
            }
        });
    }

    private Network wifiNetwork() {
        ConnectivityManager cm = (ConnectivityManager) getContext().getSystemService(Context.CONNECTIVITY_SERVICE);
        if (cm == null) return null;
        for (Network n : cm.getAllNetworks()) {
            NetworkCapabilities caps = cm.getNetworkCapabilities(n);
            if (caps != null && caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) return n;
        }
        return null;
    }

    @PluginMethod
    public void write(PluginCall call) {
        String data = call.getString("data", "");
        io.execute(() -> {
            OutputStream o;
            synchronized (lock) {
                o = out;
            }
            if (o == null) {
                call.reject("Not connected", "lost");
                return;
            }
            try {
                o.write(data.getBytes(StandardCharsets.ISO_8859_1));
                o.flush();
                call.resolve();
            } catch (IOException e) {
                call.reject("The scanner disconnected", "lost");
            }
        });
    }

    @PluginMethod
    public void disconnect(PluginCall call) {
        io.execute(() -> {
            closeLink();
            call.resolve();
        });
    }

    // ---- Link ----

    private void attach(Closeable s, InputStream in, OutputStream o) {
        final int mine;
        synchronized (lock) {
            socket = s;
            out = o;
            mine = ++generation;
        }
        Thread reader = new Thread(() -> {
            byte[] buf = new byte[1024];
            try {
                int n;
                while ((n = in.read(buf)) != -1) {
                    JSObject chunk = new JSObject();
                    chunk.put("data", new String(buf, 0, n, StandardCharsets.ISO_8859_1));
                    notifyListeners("data", chunk);
                }
            } catch (IOException ignored) {
                // The link dropped, or disconnect() closed it.
            }
            boolean dropped;
            synchronized (lock) {
                dropped = generation == mine;
                if (dropped) {
                    closeQuietly(socket);
                    socket = null;
                    out = null;
                    generation++;
                }
            }
            if (dropped) {
                JSObject event = new JSObject();
                event.put("reason", "lost");
                notifyListeners("closed", event);
            }
        }, "obd-reader");
        reader.setDaemon(true);
        reader.start();
    }

    private void closeLink() {
        synchronized (lock) {
            generation++;
            closeQuietly(socket);
            socket = null;
            out = null;
        }
    }

    private static void closeQuietly(Closeable c) {
        if (c == null) return;
        try {
            c.close();
        } catch (IOException ignored) {
            // Already closed.
        }
    }

    @Override
    protected void handleOnDestroy() {
        closeLink();
        io.shutdownNow();
        super.handleOnDestroy();
    }
}
