<template>
  <div class="absolute top-20 left-4 bottom-4 w-72 z-20">
    <div class="glass-bg rounded-2xl border border-slate-700/50 shadow-2xl h-full flex flex-col overflow-hidden">
      <div class="px-5 py-4 border-b border-slate-700/50 bg-gradient-to-r from-sky-500/10 to-cyan-500/10">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2">
            <Boxes class="w-5 h-5 text-sky-400" />
            <span class="font-bold text-white">设备树</span>
          </div>
          <div class="flex items-center gap-1">
            <span class="text-xs text-slate-400">{{ deviceStore.devices.length }}台</span>
          </div>
        </div>
        <div class="mt-3 flex gap-1">
          <div class="flex-1 relative">
            <Search class="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              v-model="searchQuery"
              type="text"
              placeholder="搜索设备..."
              class="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-900/60 border border-slate-700/40 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500/50 focus:ring-1 focus:ring-sky-500/30 transition-all"
            />
          </div>
        </div>
      </div>

      <div class="flex-1 overflow-y-auto scrollbar-thin">
        <div v-for="group in groupedDevices" :key="group.system" class="border-b border-slate-800/50 last:border-b-0">
          <button
            @click="toggleGroup(group.system)"
            class="w-full px-4 py-3 flex items-center justify-between hover:bg-slate-800/30 transition-colors"
          >
            <div class="flex items-center gap-2.5">
              <div
                :class="[
                  'w-8 h-8 rounded-lg flex items-center justify-center',
                  getSystemBgClass(group.system)
                ]"
              >
                <component :is="getSystemIcon(group.system)" class="w-4 h-4 text-white" />
              </div>
              <div class="text-left">
                <div class="text-sm font-medium text-slate-200">{{ getSystemName(group.system) }}</div>
                <div class="text-xs text-slate-500">{{ group.devices.length }}台设备</div>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <div class="flex items-center gap-1">
                <span v-if="group.normalCount > 0" class="flex items-center gap-0.5 text-xs text-emerald-400">
                  <span class="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  {{ group.normalCount }}
                </span>
                <span v-if="group.warningCount > 0" class="flex items-center gap-0.5 text-xs text-red-400">
                  <span class="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
                  {{ group.warningCount }}
                </span>
                <span v-if="group.offlineCount > 0" class="flex items-center gap-0.5 text-xs text-slate-400">
                  <span class="w-1.5 h-1.5 rounded-full bg-slate-400" />
                  {{ group.offlineCount }}
                </span>
              </div>
              <ChevronDown
                :class="[
                  'w-4 h-4 text-slate-500 transition-transform duration-200',
                  expandedGroups.has(group.system) ? 'rotate-180' : ''
                ]"
              />
            </div>
          </button>

          <Transition name="expand">
            <div v-show="expandedGroups.has(group.system)">
              <div
                v-for="device in group.devices"
                :key="device.id"
                @click="handleDeviceSelect(device.id)"
                :class="[
                  'ml-4 mr-2 mb-1 px-3 py-2 rounded-lg cursor-pointer transition-all duration-200 flex items-center justify-between group',
                  deviceStore.selectedDeviceId === device.id
                    ? 'bg-sky-500/15 border border-sky-500/30'
                    : 'hover:bg-slate-800/40 border border-transparent'
                ]"
              >
                <div class="flex items-center gap-2.5 min-w-0">
                  <span
                    :class="[
                      'w-2 h-2 rounded-full flex-shrink-0',
                      getStatusDotClass(device.status)
                    ]"
                  />
                  <div class="min-w-0">
                    <div
                      :class="[
                        'text-sm truncate',
                        deviceStore.selectedDeviceId === device.id ? 'text-sky-300' : 'text-slate-300'
                      ]"
                    >
                      {{ device.name }}
                    </div>
                    <div class="text-xs text-slate-500">{{ device.inRoom }}</div>
                  </div>
                </div>
                <div class="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Navigation class="w-3.5 h-3.5 text-slate-400" />
                </div>
              </div>
            </div>
          </Transition>
        </div>
      </div>

      <div class="px-4 py-3 border-t border-slate-700/50 bg-slate-900/40">
        <div class="flex items-center justify-between text-xs">
          <div class="flex items-center gap-3">
            <span class="flex items-center gap-1 text-emerald-400">
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              正常 {{ normalTotal }}
            </span>
            <span class="flex items-center gap-1 text-red-400">
              <span class="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
              异常 {{ warningTotal }}
            </span>
            <span class="flex items-center gap-1 text-slate-400">
              <span class="w-1.5 h-1.5 rounded-full bg-slate-400" />
              离线 {{ offlineTotal }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import {
  Boxes,
  Search,
  ChevronDown,
  Navigation,
  Waves,
  Flame,
  Droplets,
  Sun
} from 'lucide-vue-next';
import { DeviceSystem, DeviceStatus } from '../../types';
import type { Device } from '../../types';
import { useDeviceStore } from '../../stores/deviceStore';

const emit = defineEmits<{
  (e: 'deviceSelect', deviceId: string): void;
}>();

const deviceStore = useDeviceStore();
const searchQuery = ref('');
const expandedGroups = ref<Set<DeviceSystem>>(new Set([
  DeviceSystem.WATER_CYCLE,
  DeviceSystem.TEMPERATURE,
  DeviceSystem.DISINFECT,
  DeviceSystem.LIGHTING
]));

interface DeviceGroup {
  system: DeviceSystem;
  devices: Device[];
  normalCount: number;
  warningCount: number;
  offlineCount: number;
}

const filteredDevices = computed(() => {
  if (!searchQuery.value.trim()) return deviceStore.devices;
  const q = searchQuery.value.toLowerCase();
  return deviceStore.devices.filter(d =>
    d.name.toLowerCase().includes(q) ||
    d.id.toLowerCase().includes(q) ||
    d.inRoom.toLowerCase().includes(q)
  );
});

const groupedDevices = computed<DeviceGroup[]>(() => {
  const groups: DeviceGroup[] = [];
  const systems = [DeviceSystem.WATER_CYCLE, DeviceSystem.TEMPERATURE, DeviceSystem.DISINFECT, DeviceSystem.LIGHTING];

  systems.forEach(sys => {
    const devices = filteredDevices.value.filter(d => d.system === sys);
    if (devices.length > 0) {
      groups.push({
        system: sys,
        devices,
        normalCount: devices.filter(d => d.status === DeviceStatus.NORMAL).length,
        warningCount: devices.filter(d => d.status === DeviceStatus.WARNING).length,
        offlineCount: devices.filter(d => d.status === DeviceStatus.OFFLINE).length
      });
    }
  });

  return groups;
});

const normalTotal = computed(() => deviceStore.devices.filter(d => d.status === DeviceStatus.NORMAL).length);
const warningTotal = computed(() => deviceStore.devices.filter(d => d.status === DeviceStatus.WARNING).length);
const offlineTotal = computed(() => deviceStore.devices.filter(d => d.status === DeviceStatus.OFFLINE).length);

const toggleGroup = (system: DeviceSystem) => {
  if (expandedGroups.value.has(system)) {
    expandedGroups.value.delete(system);
  } else {
    expandedGroups.value.add(system);
  }
};

const handleDeviceSelect = (deviceId: string) => {
  emit('deviceSelect', deviceId);
};

const getSystemIcon = (system: DeviceSystem) => {
  switch (system) {
    case DeviceSystem.WATER_CYCLE: return Waves;
    case DeviceSystem.TEMPERATURE: return Flame;
    case DeviceSystem.DISINFECT: return Droplets;
    case DeviceSystem.LIGHTING: return Sun;
    default: return Boxes;
  }
};

const getSystemName = (system: DeviceSystem) => {
  switch (system) {
    case DeviceSystem.WATER_CYCLE: return '水循环系统';
    case DeviceSystem.TEMPERATURE: return '温控系统';
    case DeviceSystem.DISINFECT: return '消毒系统';
    case DeviceSystem.LIGHTING: return '照明系统';
    default: return '未知系统';
  }
};

const getSystemBgClass = (system: DeviceSystem) => {
  switch (system) {
    case DeviceSystem.WATER_CYCLE: return 'bg-gradient-to-br from-cyan-500 to-blue-600';
    case DeviceSystem.TEMPERATURE: return 'bg-gradient-to-br from-red-500 to-orange-600';
    case DeviceSystem.DISINFECT: return 'bg-gradient-to-br from-purple-500 to-violet-600';
    case DeviceSystem.LIGHTING: return 'bg-gradient-to-br from-yellow-500 to-amber-600';
    default: return 'bg-slate-500';
  }
};

const getStatusDotClass = (status: DeviceStatus) => {
  switch (status) {
    case DeviceStatus.NORMAL: return 'bg-emerald-400';
    case DeviceStatus.WARNING: return 'bg-red-400 animate-pulse';
    case DeviceStatus.OFFLINE: return 'bg-slate-400';
    default: return 'bg-slate-400';
  }
};
</script>

<style scoped>
.expand-enter-active,
.expand-leave-active {
  transition: all 0.25s ease;
  overflow: hidden;
}

.expand-enter-from,
.expand-leave-to {
  opacity: 0;
  max-height: 0;
}

.expand-enter-to,
.expand-leave-from {
  opacity: 1;
  max-height: 500px;
}
</style>
