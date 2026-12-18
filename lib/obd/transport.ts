// A byte pipe to an ELM327 adapter. The protocol code (elm327.ts) only sees text in and text out, so the
// same scan runs over classic Bluetooth (Web Serial or the Android app), Bluetooth LE, Wi-Fi (Android app),
// or the demo car in tests.

export type TransportKind = "serial" | "ble" | "wifi" | "demo";

export interface ObdTransport {
  readonly kind: TransportKind;
  /** The adapter's name if the platform gives one, for the results screen. */
  readonly name: string | null;
  write(text: string): Promise<void>;
  /** Every chunk of text the adapter sends, in order. One listener; a second call replaces it. */
  onData(listener: (chunk: string) => void): void;
  /** Fired once when the link drops (adapter unplugged, out of range, Bluetooth off). */
  onClose(listener: () => void): void;
  close(): Promise<void>;
}

export class TransportError extends Error {
  constructor(
    readonly reason: "unsupported" | "cancelled" | "no_service" | "open_failed" | "lost" | "permission" | "bluetooth_off" | "wifi_failed",
    message?: string,
  ) {
    super(message ?? reason);
    this.name = "TransportError";
  }
}
