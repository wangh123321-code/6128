export enum DeviceSystem {
  WATER_CYCLE,
  TEMPERATURE,
  DISINFECT,
  LIGHTING
}

export enum DeviceStatus {
  NORMAL,
  WARNING,
  OFFLINE
}

export interface DevicePosition {
  x: number;
  y: number;
  z: number;
}

export interface PumpMetrics {
  flowRate: number;
  head: number;
  motorTemp: number;
  runHours: number;
}

export interface HistoryPoint {
  time: string;
  value: number;
}

export interface Device {
  id: string;
  name: string;
  system: DeviceSystem;
  status: DeviceStatus;
  position: DevicePosition;
  metrics: PumpMetrics;
  history24h: HistoryPoint[];
  lastUpdate: number;
  inRoom: string;
  isLightOn?: boolean;
}

export interface WaterQuality {
  poolId: string;
  temperature: number;
  ph: number;
  chlorine: number;
  lastUpdate: number;
}

export interface Alert {
  id: string;
  deviceId: string;
  deviceName: string;
  level: 'critical' | 'warning';
  message: string;
  timestamp: number;
  resolved: boolean;
}

export type ViewMode = 'birdseye' | 'firstperson';
