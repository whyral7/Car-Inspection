import type { CapacitorConfig } from "@capacitor/cli";

// Android app shell. The Next.js app needs its server (Supabase login, server actions, API routes), so
// the app loads the deployed site and adds native Bluetooth and Wi-Fi links to OBD2 scanners
// (android/app/src/main/java/.../ObdLinkPlugin.java, used by lib/obd/native-transports.ts).
//
// The site it loads is set when the native project is synced:
//   CAP_SERVER_URL=https://your-domain npm run android:sync
// It defaults to NEXT_PUBLIC_APP_URL. native/www holds only the page shown when the site can't load.

const serverUrl = process.env.CAP_SERVER_URL || process.env.NEXT_PUBLIC_APP_URL || "https://treadmark.vercel.app";
const host = new URL(serverUrl).hostname;

const config: CapacitorConfig = {
  // Permanent once the app is on the Play Store.
  appId: "in.treadmark.app",
  appName: "Treadmark",
  webDir: "native/www",
  server: {
    url: serverUrl,
    // Only plain http for a dev server on the local network.
    cleartext: serverUrl.startsWith("http://"),
    // Pages on these hosts open inside the app; anything else opens in the browser.
    allowNavigation: [host, "*.supabase.co", "api.razorpay.com", "checkout.razorpay.com"],
    errorPath: "offline.html",
  },
  android: {
    // Debugging the WebView from desktop Chrome (chrome://inspect) only in debug builds.
    webContentsDebuggingEnabled: process.env.CAP_DEBUG === "1",
  },
};

export default config;
