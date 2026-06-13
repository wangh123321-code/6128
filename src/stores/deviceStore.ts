import { defineStore } from 'pinia';
import { DeviceSystem, DeviceStatus } from '../types';
import type { Device, WaterQuality, PumpMetrics, HistoryPoint, DevicePosition } from '../types';

function generateHistory24h(baseValue: number, variance: number): HistoryPoint[] {
  const now = Date.now();
  const points: HistoryPoint[] = [];
  for (let i = 23; i >= 0; i--) {
    const t = new Date(now - i * 3600 * 1000);
    const hh = t.getHours().toString().padStart(2, '0');
    const mm = t.getMinutes().toString().padStart(2, '0');
    points.push({
      time: `${hh}:${mm}`,
      value: Number((baseValue + (Math.random() - 0.5) * 2 * variance).toFixed(2))
    });
  }
  return points;
}

function createPumpMetrics(baseFlow: number, baseHead: number, baseTemp: number, baseHours: number): PumpMetrics {
  return {
    flowRate: Number((baseFlow + (Math.random() - 0.5) * 5).toFixed(2)),
    head: Number((baseHead + (Math.random() - 0.5) * 3).toFixed(2)),
    motorTemp: Number((baseTemp + (Math.random() - 0.5) * 4).toFixed(1)),
    runHours: Number((baseHours + Math.random() * 100).toFixed(1))
  };
}

function createPosition(roomIndex: number, slot: number, total: number): DevicePosition {
  const roomX = (roomIndex % 3) * 40;
  const roomZ = Math.floor(roomIndex / 3) * 40;
  const cols = Math.ceil(Math.sqrt(total));
  const rows = Math.ceil(total / cols);
  const col = slot % cols;
  const row = Math.floor(slot / cols);
  const spacing = 8;
  return {
    x: Number((roomX + col * spacing - (cols - 1) * spacing / 2).toFixed(2)),
    y: Number((row % 2 === 0 ? 1.5 : 2.5).toFixed(2)),
    z: Number((roomZ + row * spacing - (rows - 1) * spacing / 2).toFixed(2))
  };
}

export const useDeviceStore = defineStore('device', {
  state: () => ({
    devices: [] as Device[],
    selectedDeviceId: null as string | null,
    waterQuality: {
      poolId: 'pool-main',
      temperature: 26.5,
      ph: 7.4,
      chlorine: 0.42,
      lastUpdate: Date.now()
    } as WaterQuality,
    websocketConnected: false
  }),
  actions: {
    initMockDevices() {
      const devices: Device[] = [];
      let deviceCounter = 1;
      let pumpCounter = 1;
      let tempCounter = 1;
      let disinfectCounter = 1;
      let lightCounter = 1;

      const roomConfigs = [
        { name: 'Room1', systems: [
          { sys: DeviceSystem.WATER_CYCLE, count: 4 },
          { sys: DeviceSystem.TEMPERATURE, count: 3 },
          { sys: DeviceSystem.DISINFECT, count: 2 },
          { sys: DeviceSystem.LIGHTING, count: 3 }
        ]},
        { name: 'Room2', systems: [
          { sys: DeviceSystem.WATER_CYCLE, count: 4 },
          { sys: DeviceSystem.TEMPERATURE, count: 3 },
          { sys: DeviceSystem.DISINFECT, count: 2 },
          { sys: DeviceSystem.LIGHTING, count: 3 }
        ]},
        { name: 'Room3', systems: [
          { sys: DeviceSystem.WATER_CYCLE, count: 4 },
          { sys: DeviceSystem.TEMPERATURE, count: 3 },
          { sys: DeviceSystem.DISINFECT, count: 2 },
          { sys: DeviceSystem.LIGHTING, count: 3 }
        ]},
        { name: 'Room4', systems: [
          { sys: DeviceSystem.WATER_CYCLE, count: 4 },
          { sys: DeviceSystem.TEMPERATURE, count: 3 },
          { sys: DeviceSystem.DISINFECT, count: 2 },
          { sys: DeviceSystem.LIGHTING, count: 3 }
        ]},
        { name: 'Room5', systems: [
          { sys: DeviceSystem.WATER_CYCLE, count: 4 },
          { sys: DeviceSystem.TEMPERATURE, count: 3 },
          { sys: DeviceSystem.DISINFECT, count: 2 },
          { sys: DeviceSystem.LIGHTING, count: 3 }
        ]}
      ];

      roomConfigs.forEach((room, roomIdx) => {
        let slot = 0;
        room.systems.forEach(({ sys, count }) => {
          for (let i = 0; i < count; i++) {
            let name = '';
            let metrics: PumpMetrics;
            let historyBase = 50;
            let historyVar = 10;

            switch (sys) {
              case DeviceSystem.WATER_CYCLE:
                name = `循环水泵${pumpCounter++}号`;
                metrics = createPumpMetrics(120, 32, 58, 8600);
                historyBase = 120;
                historyVar = 15;
                break;
              case DeviceSystem.TEMPERATURE:
                name = `恒温机组${tempCounter++}号`;
                metrics = createPumpMetrics(85, 25, 65, 5200);
                historyBase = 26;
                historyVar = 2;
                break;
              case DeviceSystem.DISINFECT:
                name = `消毒投药器${disinfectCounter++}号`;
                metrics = createPumpMetrics(15, 12, 42, 3100);
                historyBase = 0.4;
                historyVar = 0.1;
                break;
              case DeviceSystem.LIGHTING:
              default:
                name = `LED照明组${lightCounter++}号`;
                metrics = createPumpMetrics(0, 0, 38, 12400);
                historyBase = 85;
                historyVar = 8;
                break;
            }

            const id = `dev-${String(deviceCounter++).padStart(3, '0')}`;
            const device: Device = {
              id,
              name,
              system: sys,
              status: DeviceStatus.NORMAL,
              position: createPosition(roomIdx, slot++, 12),
              metrics,
              history24h: generateHistory24h(historyBase, historyVar),
              lastUpdate: Date.now(),
              inRoom: room.name,
              isLightOn: sys === DeviceSystem.LIGHTING ? true : undefined
            };
            devices.push(device);
          }
        });
      });

      this.devices = devices;
    },
    updateDeviceMetrics(id: string, updates: Partial<PumpMetrics>) {
      const dev = this.devices.find(d => d.id === id);
      if (dev) {
        dev.metrics = { ...dev.metrics, ...updates };
        dev.lastUpdate = Date.now();
        const lastValue = Number(
          (updates.flowRate !== undefined ? updates.flowRate :
           updates.head !== undefined ? updates.head :
           updates.motorTemp !== undefined ? updates.motorTemp :
           dev.metrics.flowRate).toFixed(2)
        );
        const now = new Date();
        dev.history24h.shift();
        dev.history24h.push({
          time: `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`,
          value: lastValue
        });
      }
    },
    setSelectedDevice(id: string | null) {
      this.selectedDeviceId = id;
    },
    setDeviceStatus(id: string, status: DeviceStatus) {
      const dev = this.devices.find(d => d.id === id);
      if (dev) {
        dev.status = status;
        dev.lastUpdate = Date.now();
      }
    },
    setWaterQuality(wq: Partial<WaterQuality>) {
      this.waterQuality = { ...this.waterQuality, ...wq, lastUpdate: Date.now() };
    },
    setWsConnected(connected: boolean) {
      this.websocketConnected = connected;
    }
  }
});
