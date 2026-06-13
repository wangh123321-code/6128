import { useDeviceStore } from '../stores/deviceStore';
import { useAlertStore } from '../stores/alertStore';
import { DeviceStatus, DeviceSystem } from '../types';
import type { PumpMetrics } from '../types';

export class MockWebSocket {
  private connected = false;
  private metricsTimer: number | null = null;
  private warningTimer: number | null = null;
  private waterQualityTimer: number | null = null;
  private disconnectTimer: number | null = null;
  private readonly recoveryTimers = new Map<string, number>();

  onopen: (() => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: ((err: Error) => void) | null = null;

  constructor() {
    queueMicrotask(() => {
      this.connected = true;
      const deviceStore = useDeviceStore();
      deviceStore.setWsConnected(true);
      if (this.onopen) this.onopen();
      this.startTimers();
    });
  }

  connect(): void {
    if (this.connected) return;
    this.connected = true;
    if (this.disconnectTimer) {
      clearTimeout(this.disconnectTimer);
      this.disconnectTimer = null;
    }
    const deviceStore = useDeviceStore();
    deviceStore.setWsConnected(true);
    deviceStore.devices.forEach(d => {
      if (d.status === DeviceStatus.OFFLINE) {
        deviceStore.setDeviceStatus(d.id, DeviceStatus.NORMAL);
      }
    });
    if (this.onopen) this.onopen();
    this.startTimers();
  }

  disconnect(): void {
    if (!this.connected) return;
    this.connected = false;
    this.stopTimers();
    const deviceStore = useDeviceStore();
    deviceStore.setWsConnected(false);
    this.disconnectTimer = window.setTimeout(() => {
      if (!this.connected) {
        deviceStore.devices.forEach(d => {
          deviceStore.setDeviceStatus(d.id, DeviceStatus.OFFLINE);
        });
      }
    }, 15000);
    if (this.onclose) this.onclose();
  }

  isConnected(): boolean {
    return this.connected;
  }

  private startTimers(): void {
    this.metricsTimer = window.setInterval(() => this.updateAllMetrics(), 500);
    this.warningTimer = window.setInterval(() => this.triggerRandomWarnings(), 10000);
    this.waterQualityTimer = window.setInterval(() => this.updateWaterQuality(), 3000);
  }

  private stopTimers(): void {
    if (this.metricsTimer) {
      clearInterval(this.metricsTimer);
      this.metricsTimer = null;
    }
    if (this.warningTimer) {
      clearInterval(this.warningTimer);
      this.warningTimer = null;
    }
    if (this.waterQualityTimer) {
      clearInterval(this.waterQualityTimer);
      this.waterQualityTimer = null;
    }
    this.recoveryTimers.forEach(t => clearTimeout(t));
    this.recoveryTimers.clear();
  }

  private updateAllMetrics(): void {
    if (!this.connected) return;
    const deviceStore = useDeviceStore();
    deviceStore.devices.forEach(dev => {
      const updates: Partial<PumpMetrics> = {};
      const frDelta = (Math.random() - 0.5) * 2;
      const headDelta = (Math.random() - 0.5) * 1.2;
      const tempDelta = (Math.random() - 0.5) * 1.5;
      updates.flowRate = Number((dev.metrics.flowRate + frDelta).toFixed(2));
      updates.head = Number((dev.metrics.head + headDelta).toFixed(2));
      updates.motorTemp = Number((dev.metrics.motorTemp + tempDelta).toFixed(1));
      updates.runHours = Number((dev.metrics.runHours + 0.01).toFixed(2));
      switch (dev.system) {
        case DeviceSystem.WATER_CYCLE:
          updates.flowRate = Math.max(60, Math.min(180, updates.flowRate));
          updates.head = Math.max(15, Math.min(50, updates.head));
          updates.motorTemp = Math.max(35, Math.min(85, updates.motorTemp));
          break;
        case DeviceSystem.TEMPERATURE:
          updates.flowRate = Math.max(40, Math.min(130, updates.flowRate));
          updates.head = Math.max(10, Math.min(40, updates.head));
          updates.motorTemp = Math.max(40, Math.min(95, updates.motorTemp));
          break;
        case DeviceSystem.DISINFECT:
          updates.flowRate = Math.max(5, Math.min(30, updates.flowRate));
          updates.head = Math.max(5, Math.min(25, updates.head));
          updates.motorTemp = Math.max(28, Math.min(65, updates.motorTemp));
          break;
        case DeviceSystem.LIGHTING:
          updates.flowRate = 0;
          updates.head = 0;
          updates.motorTemp = Math.max(25, Math.min(70, updates.motorTemp));
          break;
      }
      deviceStore.updateDeviceMetrics(dev.id, updates);
    });
  }

  private triggerRandomWarnings(): void {
    if (!this.connected) return;
    const deviceStore = useDeviceStore();
    const alertStore = useAlertStore();
    const normalDevices = deviceStore.devices.filter(
      d => d.status === DeviceStatus.NORMAL && !this.recoveryTimers.has(d.id)
    );
    if (normalDevices.length === 0) return;
    const count = Math.min(Math.floor(Math.random() * 2) + 1, normalDevices.length);
    const shuffled = [...normalDevices].sort(() => Math.random() - 0.5);
    for (let i = 0; i < count; i++) {
      const dev = shuffled[i];
      deviceStore.setDeviceStatus(dev.id, DeviceStatus.WARNING);
      const sysName = this.systemName(dev.system);
      alertStore.addAlert({
        deviceId: dev.id,
        deviceName: dev.name,
        level: 'warning',
        message: `${sysName}设备 ${dev.name} 状态异常，请检查`
      });
      const recoveryId = window.setTimeout(() => {
        if (this.connected) {
          deviceStore.setDeviceStatus(dev.id, DeviceStatus.NORMAL);
          const unresolvedAlert = alertStore.alerts.find(
            a => a.deviceId === dev.id && !a.resolved
          );
          if (unresolvedAlert) {
            alertStore.resolveAlert(unresolvedAlert.id);
          }
        }
        this.recoveryTimers.delete(dev.id);
      }, 20000);
      this.recoveryTimers.set(dev.id, recoveryId);
    }
  }

  private updateWaterQuality(): void {
    if (!this.connected) return;
    const deviceStore = useDeviceStore();
    const alertStore = useAlertStore();
    const wq = deviceStore.waterQuality;
    let temp = wq.temperature + (Math.random() - 0.5) * 0.15;
    let ph = wq.ph + (Math.random() - 0.5) * 0.08;
    let chlorine = wq.chlorine + (Math.random() - 0.5) * 0.03;
    const anomaly = Math.random() < 0.12;
    if (anomaly) {
      const which = Math.floor(Math.random() * 3);
      if (which === 0) {
        temp += (Math.random() < 0.5 ? 1 : -1) * (0.6 + Math.random() * 0.8);
      } else if (which === 1) {
        ph += (Math.random() < 0.5 ? 1 : -1) * (0.25 + Math.random() * 0.35);
      } else {
        chlorine += (Math.random() < 0.5 ? 1 : -1) * (0.08 + Math.random() * 0.12);
      }
    }
    temp = Number(temp.toFixed(2));
    ph = Number(ph.toFixed(2));
    chlorine = Number(chlorine.toFixed(3));
    const tempBad = temp < 24 || temp > 29;
    const phBad = ph < 6.8 || ph > 8.0;
    const clBad = chlorine < 0.2 || chlorine > 0.6;
    if (tempBad || phBad || clBad) {
      const reasons: string[] = [];
      if (tempBad) reasons.push(`水温${temp}℃`);
      if (phBad) reasons.push(`pH值${ph}`);
      if (clBad) reasons.push(`余氯${chlorine}mg/L`);
      alertStore.addAlert({
        deviceId: 'water-quality',
        deviceName: '水质监测系统',
        level: 'critical',
        message: `水质异常：${reasons.join('，')}`
      });
    }
    deviceStore.setWaterQuality({ temperature: temp, ph, chlorine });
  }

  private systemName(sys: DeviceSystem): string {
    switch (sys) {
      case DeviceSystem.WATER_CYCLE: return '水循环';
      case DeviceSystem.TEMPERATURE: return '温控';
      case DeviceSystem.DISINFECT: return '消毒';
      case DeviceSystem.LIGHTING: return '照明';
      default: return '未知';
    }
  }

  destroy(): void {
    this.stopTimers();
    if (this.disconnectTimer) {
      clearTimeout(this.disconnectTimer);
      this.disconnectTimer = null;
    }
    this.connected = false;
  }
}
