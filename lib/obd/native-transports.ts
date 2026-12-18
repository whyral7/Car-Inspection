// Links to a real adapter from inside the Android app (Capacitor). Classic Bluetooth and Wi-Fi go through
// the app's own ObdLink plugin (android/app/src/main/java/in/treadmark/app/ObdLinkPlugin.java); Bluetooth
// LE through @capacitor-community/bluetooth-le. Each returns the same ObdTransport as the browser links.
// Import this file dynamically: it is only needed inside the app.

import { BleClient, dataViewToText, textToDataView } from "@capacitor-community/bluetooth-le";
import { Capacitor, registerPlugin, type PluginListenerHandle } from "@capacitor/core";
import { TransportError, type ObdTransport } from "./transport";
import { BLE_SERVICES } from "./transports";

export type PairedDevice = { name: string | null; address: string; likelyObd: boolean };

interface ObdLinkPlugin {
  listPaired(): Promise<{ enabled: boolean; devices: PairedDevice[] }>;
  openBluetoothSettings(): Promise<void>;
  openWifiSettings(): Promise<void>;
  connectClassic(options: { address: string }): Promise<{ name: string | null }>;
  connectWifi(options: { host: string; port: number }): Promise<{ name: string }>;
  write(options: { data: string }): Promise<void>;
  disconnect(): Promise<void>;
  addListener(event: "data", listener: (e: { data: string }) => void): Promise<PluginListenerHandle>;
  addListener(event: "closed", listener: (e: { reason: string }) => void): Promise<PluginListenerHandle>;
}

const ObdLink = registerPlugin<ObdLinkPlugin>("ObdLink");

/** True inside the Android app, where the native links replace Web Serial and Web Bluetooth. */
export function isNativeApp() {
  return Capacitor.isNativePlatform() && Capacitor.isPluginAvailable("ObdLink");
}

/** The plugin rejects with a code; turn it into the reasons the screen knows. */
function asTransportError(e: unknown): TransportError {
  const code = (e as { code?: string } | null)?.code;
  const known = ["unsupported", "permission", "bluetooth_off", "open_failed", "wifi_failed", "lost"] as const;
  const reason = known.find((k) => k === code) ?? "open_failed";
  return new TransportError(reason, String((e as Error)?.message ?? e));
}

export async function listPairedDevices() {
  try {
    return await ObdLink.listPaired();
  } catch (e) {
    throw asTransportError(e);
  }
}

export const openBluetoothSettings = () => ObdLink.openBluetoothSettings();
export const openWifiSettings = () => ObdLink.openWifiSettings();

/** Wraps the plugin's single link (classic or Wi-Fi) as a transport. */
async function pluginTransport(kind: "serial" | "wifi", name: string | null): Promise<ObdTransport> {
  let listener: (chunk: string) => void = () => {};
  let closeListener: () => void = () => {};
  let closed = false;
  const handles = await Promise.all([
    ObdLink.addListener("data", (e) => listener(e.data)),
    ObdLink.addListener("closed", () => {
      if (closed) return;
      closed = true;
      closeListener();
    }),
  ]);
  return {
    kind,
    name,
    async write(text) {
      if (closed) throw new TransportError("lost");
      try {
        await ObdLink.write({ data: text });
      } catch {
        throw new TransportError("lost");
      }
    },
    onData(l) {
      listener = l;
    },
    onClose(l) {
      closeListener = l;
    },
    async close() {
      closed = true;
      await Promise.all(handles.map((h) => h.remove()));
      await ObdLink.disconnect().catch(() => undefined);
    },
  };
}

export async function openClassic(device: PairedDevice): Promise<ObdTransport> {
  try {
    const { name } = await ObdLink.connectClassic({ address: device.address });
    return await pluginTransport("serial", name ?? device.name);
  } catch (e) {
    throw e instanceof TransportError ? e : asTransportError(e);
  }
}

export const WIFI_DEFAULT = { host: "192.168.0.10", port: 35000 } as const;

export async function openWifi(host: string = WIFI_DEFAULT.host, port: number = WIFI_DEFAULT.port): Promise<ObdTransport> {
  try {
    const { name } = await ObdLink.connectWifi({ host, port });
    return await pluginTransport("wifi", name);
  } catch (e) {
    throw e instanceof TransportError ? e : asTransportError(e);
  }
}

/** Bluetooth LE through the community plugin: Android's own device picker, then the first GATT layout that fits. */
export async function openNativeBle(): Promise<ObdTransport> {
  let deviceId: string;
  let deviceName: string | null = null;
  try {
    await BleClient.initialize({ androidNeverForLocation: true });
    const device = await BleClient.requestDevice({ optionalServices: BLE_SERVICES });
    deviceId = device.deviceId;
    deviceName = device.name ?? null;
  } catch (e) {
    const message = String((e as Error)?.message ?? e).toLowerCase();
    if (message.includes("cancel")) throw new TransportError("cancelled");
    if (message.includes("permission")) throw new TransportError("permission");
    if (message.includes("disabled") || message.includes("not enabled")) throw new TransportError("bluetooth_off");
    throw new TransportError("open_failed", message);
  }

  let listener: (chunk: string) => void = () => {};
  let closeListener: () => void = () => {};
  let closed = false;
  try {
    await BleClient.connect(deviceId, () => {
      if (closed) return;
      closed = true;
      closeListener();
    });
  } catch (e) {
    throw new TransportError("open_failed", String(e));
  }

  const services = await BleClient.getServices(deviceId);
  let link: { service: string; notify: string; write: string; withoutResponse: boolean } | null = null;
  for (const s of services) {
    if (!BLE_SERVICES.includes(s.uuid.toLowerCase())) continue;
    const notify = s.characteristics.find((c) => c.properties.notify || c.properties.indicate);
    const write = s.characteristics.find((c) => c.properties.write || c.properties.writeWithoutResponse);
    if (notify && write) {
      link = { service: s.uuid, notify: notify.uuid, write: write.uuid, withoutResponse: write.properties.writeWithoutResponse };
      break;
    }
  }
  if (!link) {
    await BleClient.disconnect(deviceId).catch(() => undefined);
    throw new TransportError("no_service");
  }
  const { service, notify, write, withoutResponse } = link;
  await BleClient.startNotifications(deviceId, service, notify, (value) => listener(dataViewToText(value)));

  return {
    kind: "ble",
    name: deviceName,
    async write(text) {
      if (closed) throw new TransportError("lost");
      // 20 bytes is the smallest MTU any adapter uses.
      for (let i = 0; i < text.length; i += 20) {
        const chunk = textToDataView(text.slice(i, i + 20));
        if (withoutResponse) await BleClient.writeWithoutResponse(deviceId, service, write, chunk);
        else await BleClient.write(deviceId, service, write, chunk);
      }
    },
    onData(l) {
      listener = l;
    },
    onClose(l) {
      closeListener = l;
    },
    async close() {
      closed = true;
      await BleClient.stopNotifications(deviceId, service, notify).catch(() => undefined);
      await BleClient.disconnect(deviceId).catch(() => undefined);
    },
  };
}
