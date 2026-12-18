// Browser links to a real adapter. Classic Bluetooth ELM327 dongles (most cheap ones) use the Serial
// Port Profile, which Chrome reaches through Web Serial (desktop 117+, Android 137+); USB cables do too.
// Bluetooth LE dongles use Web Bluetooth, with one of a few well-known GATT layouts.

import { TransportError, type ObdTransport } from "./transport";

/** Bluetooth Serial Port Profile. */
const SPP_UUID = "00001101-0000-1000-8000-00805f9b34fb";

export function canUseSerial() {
  return typeof navigator !== "undefined" && "serial" in navigator && Boolean(navigator.serial);
}

export function canUseBle() {
  return typeof navigator !== "undefined" && "bluetooth" in navigator && Boolean(navigator.bluetooth);
}

const cancelled = (e: unknown) => e instanceof DOMException && (e.name === "NotFoundError" || e.name === "AbortError");

export async function openSerial(): Promise<ObdTransport> {
  if (!navigator.serial) throw new TransportError("unsupported");
  let port: SerialPort;
  try {
    // No filters: the picker lists paired Bluetooth serial devices and USB serial cables.
    port = await navigator.serial.requestPort({ allowedBluetoothServiceClassIds: [SPP_UUID] });
  } catch (e) {
    throw new TransportError(cancelled(e) ? "cancelled" : "open_failed", String(e));
  }
  try {
    // The baud rate only matters for USB; ELM327 cables default to 38400.
    await port.open({ baudRate: 38_400 });
  } catch (e) {
    // Usually another app (Car Scanner, Torque) still holds the adapter, or it's out of range.
    throw new TransportError("open_failed", String(e));
  }
  if (!port.readable || !port.writable) throw new TransportError("open_failed");

  let listener: (chunk: string) => void = () => {};
  let closeListener: () => void = () => {};
  let closed = false;
  const reader = port.readable.getReader();
  const writer = port.writable.getWriter();
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();

  const finish = () => {
    if (closed) return;
    closed = true;
    closeListener();
  };

  void (async () => {
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        if (value) listener(decoder.decode(value, { stream: true }));
      }
    } catch {
      // The link dropped.
    }
    finish();
  })();

  const info = port.getInfo();
  return {
    kind: "serial",
    name: info.bluetoothServiceClassId ? null : info.usbVendorId ? "USB" : null,
    async write(text) {
      if (closed) throw new TransportError("lost");
      await writer.write(encoder.encode(text));
    },
    onData(l) {
      listener = l;
    },
    onClose(l) {
      closeListener = l;
    },
    async close() {
      closed = true;
      await reader.cancel().catch(() => undefined);
      reader.releaseLock();
      writer.releaseLock();
      await port.close().catch(() => undefined);
    },
  };
}

// GATT layouts used by BLE ELM327 adapters: [service, characteristic(s)]. Characteristics are found by
// their properties, so one that both notifies and takes writes works as well as a split pair.
export const BLE_SERVICES = [
  "0000fff0-0000-1000-8000-00805f9b34fb",
  "0000ffe0-0000-1000-8000-00805f9b34fb",
  "000018f0-0000-1000-8000-00805f9b34fb",
  "e7810a71-73ae-499d-8c15-faa9aef0c3f2",
];
const BLE_NAMES = ["OBD", "OBDII", "OBD2", "ELM", "V-LINK", "VLINK", "vLinker", "IOS-Vlink", "Android-Vlink", "Viecar", "KONNWEI", "iCar", "Carista", "OBDLink"];
/** BLE writes larger than this are split; 20 bytes is the smallest MTU any adapter uses. */
const BLE_CHUNK = 20;

export async function openBle(): Promise<ObdTransport> {
  if (!navigator.bluetooth) throw new TransportError("unsupported");
  let device: BluetoothDevice;
  try {
    device = await navigator.bluetooth.requestDevice({
      filters: [...BLE_SERVICES.map((s) => ({ services: [s] })), ...BLE_NAMES.map((namePrefix) => ({ namePrefix }))],
      optionalServices: BLE_SERVICES,
    });
  } catch (e) {
    throw new TransportError(cancelled(e) ? "cancelled" : "open_failed", String(e));
  }
  if (!device.gatt) throw new TransportError("open_failed");

  let server: BluetoothRemoteGATTServer;
  try {
    server = await device.gatt.connect();
  } catch (e) {
    throw new TransportError("open_failed", String(e));
  }

  let notify: BluetoothRemoteGATTCharacteristic | null = null;
  let write: BluetoothRemoteGATTCharacteristic | null = null;
  for (const service of await server.getPrimaryServices().catch(() => [])) {
    if (!BLE_SERVICES.includes(service.uuid)) continue;
    const chars = await service.getCharacteristics().catch(() => []);
    notify = chars.find((c) => c.properties.notify || c.properties.indicate) ?? null;
    write = chars.find((c) => c.properties.write || c.properties.writeWithoutResponse) ?? null;
    if (notify && write) break;
  }
  if (!notify || !write) {
    server.disconnect();
    throw new TransportError("no_service");
  }

  let listener: (chunk: string) => void = () => {};
  let closeListener: () => void = () => {};
  let closed = false;
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  const notifier = notify;
  const writer = write;

  notifier.addEventListener("characteristicvaluechanged", () => {
    const v = notifier.value;
    if (v) listener(decoder.decode(new Uint8Array(v.buffer, v.byteOffset, v.byteLength), { stream: true }));
  });
  await notifier.startNotifications();
  device.addEventListener("gattserverdisconnected", () => {
    if (closed) return;
    closed = true;
    closeListener();
  });

  return {
    kind: "ble",
    name: device.name ?? null,
    async write(text) {
      if (closed) throw new TransportError("lost");
      const data = encoder.encode(text);
      for (let i = 0; i < data.length; i += BLE_CHUNK) {
        const chunk = data.slice(i, i + BLE_CHUNK);
        if (writer.properties.writeWithoutResponse) await writer.writeValueWithoutResponse(chunk);
        else await writer.writeValueWithResponse(chunk);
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
      server.disconnect();
    },
  };
}
