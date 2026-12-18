// The parts of Web Serial and Web Bluetooth the scanner uses. TypeScript's DOM library doesn't ship
// either API yet; these follow the WICG specs, so a later @types package can replace them.

interface SerialPortRequestOptions {
  filters?: { usbVendorId?: number; usbProductId?: number; bluetoothServiceClassId?: string }[];
  allowedBluetoothServiceClassIds?: string[];
}

interface SerialPortInfo {
  usbVendorId?: number;
  usbProductId?: number;
  bluetoothServiceClassId?: string;
}

interface SerialPort extends EventTarget {
  readonly readable: ReadableStream<Uint8Array> | null;
  readonly writable: WritableStream<Uint8Array> | null;
  open(options: { baudRate: number }): Promise<void>;
  close(): Promise<void>;
  getInfo(): SerialPortInfo;
}

interface Serial extends EventTarget {
  requestPort(options?: SerialPortRequestOptions): Promise<SerialPort>;
}

type BluetoothServiceUUID = string | number;

interface BluetoothRequestDeviceFilter {
  services?: BluetoothServiceUUID[];
  namePrefix?: string;
}

interface BluetoothRemoteGATTCharacteristic extends EventTarget {
  readonly uuid: string;
  readonly properties: { readonly notify: boolean; readonly indicate: boolean; readonly write: boolean; readonly writeWithoutResponse: boolean };
  readonly value?: DataView;
  startNotifications(): Promise<BluetoothRemoteGATTCharacteristic>;
  writeValueWithResponse(value: BufferSource): Promise<void>;
  writeValueWithoutResponse(value: BufferSource): Promise<void>;
}

interface BluetoothRemoteGATTService {
  readonly uuid: string;
  getCharacteristics(): Promise<BluetoothRemoteGATTCharacteristic[]>;
}

interface BluetoothRemoteGATTServer {
  readonly connected: boolean;
  connect(): Promise<BluetoothRemoteGATTServer>;
  disconnect(): void;
  getPrimaryServices(): Promise<BluetoothRemoteGATTService[]>;
}

interface BluetoothDevice extends EventTarget {
  readonly name?: string;
  readonly gatt?: BluetoothRemoteGATTServer;
}

interface Bluetooth {
  requestDevice(options: { filters: BluetoothRequestDeviceFilter[]; optionalServices?: BluetoothServiceUUID[] }): Promise<BluetoothDevice>;
}

interface Navigator {
  readonly serial?: Serial;
  readonly bluetooth?: Bluetooth;
}
