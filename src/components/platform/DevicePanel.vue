<template>
  <Transition name="slide">
    <div
      v-if="device"
      class="absolute top-20 right-4 w-96 glass-bg rounded-2xl border border-slate-700/50 shadow-2xl z-30 overflow-hidden"
    >
      <div
        :class="[
          'px-5 py-4 border-b border-slate-700/50',
          statusClass
        ]"
      >
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div
              :class="[
                'w-10 h-10 rounded-xl flex items-center justify-center',
                systemBgClass
              ]"
            >
              <component :is="systemIcon" class="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 class="font-bold text-lg text-white">{{ device.name }}</h3>
              <p class="text-xs text-slate-300/80">{{ device.inRoom }} · {{ systemName }}</p>
            </div>
          </div>
          <button
            @click="handleClose"
            class="w-8 h-8 rounded-lg bg-slate-800/60 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-700/60 transition-colors"
          >
            <X class="w-4 h-4" />
          </button>
        </div>

        <div class="flex items-center gap-2 mt-3">
          <span
            :class="[
              'px-2.5 py-1 rounded-lg text-xs font-medium',
              statusBgClass
            ]"
          >
            {{ statusText }}
          </span>
          <span class="text-xs text-slate-400">
            ID: {{ device.id }}
          </span>
        </div>
      </div>

      <div class="p-5 space-y-5">
        <div class="grid grid-cols-2 gap-3">
          <div class="bg-slate-800/40 rounded-xl p-3 border border-slate-700/30">
            <div class="flex items-center gap-2 text-xs text-slate-400 mb-1">
              <Gauge class="w-3.5 h-3.5" />
              <span>实时流量</span>
            </div>
            <div class="text-2xl font-bold font-mono text-cyan-300">
              {{ device.metrics.flowRate.toFixed(1) }}
              <span class="text-sm text-slate-500">m³/h</span>
            </div>
          </div>

          <div class="bg-slate-800/40 rounded-xl p-3 border border-slate-700/30">
            <div class="flex items-center gap-2 text-xs text-slate-400 mb-1">
              <ArrowUpFromLine class="w-3.5 h-3.5" />
              <span>扬程</span>
            </div>
            <div class="text-2xl font-bold font-mono text-emerald-300">
              {{ device.metrics.head.toFixed(1) }}
              <span class="text-sm text-slate-500">m</span>
            </div>
          </div>

          <div class="bg-slate-800/40 rounded-xl p-3 border border-slate-700/30">
            <div class="flex items-center gap-2 text-xs text-slate-400 mb-1">
              <Thermometer class="w-3.5 h-3.5" />
              <span>电机温度</span>
            </div>
            <div
              :class="[
                'text-2xl font-bold font-mono',
                device.metrics.motorTemp > 75 ? 'text-red-400' :
                device.metrics.motorTemp > 65 ? 'text-orange-400' : 'text-emerald-300'
              ]"
            >
              {{ device.metrics.motorTemp.toFixed(1) }}
              <span class="text-sm text-slate-500">°C</span>
            </div>
          </div>

          <div class="bg-slate-800/40 rounded-xl p-3 border border-slate-700/30">
            <div class="flex items-center gap-2 text-xs text-slate-400 mb-1">
              <Clock class="w-3.5 h-3.5" />
              <span>运行时长</span>
            </div>
            <div class="text-2xl font-bold font-mono text-amber-300">
              {{ formatRunHours(device.metrics.runHours) }}
              <span class="text-sm text-slate-500">h</span>
            </div>
          </div>
        </div>

        <div class="bg-slate-800/40 rounded-xl p-4 border border-slate-700/30">
          <div class="flex items-center justify-between mb-3">
            <div class="flex items-center gap-2">
              <TrendingUp class="w-4 h-4 text-sky-400" />
              <span class="text-sm font-medium text-slate-200">24小时趋势</span>
            </div>
            <span class="text-xs text-slate-500">{{ chartMetricLabel }}</span>
          </div>
          <div class="h-40">
            <Line :data="chartData" :options="chartOptions" />
          </div>
        </div>

        <div
          v-if="device.system === DeviceSystem.LIGHTING"
          class="bg-slate-800/40 rounded-xl p-4 border border-slate-700/30"
        >
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <Lightbulb class="w-4 h-4 text-yellow-400" />
              <span class="text-sm font-medium text-slate-200">照明控制</span>
            </div>
            <button
              @click="toggleLight"
              :class="[
                'relative w-14 h-7 rounded-full transition-colors duration-300',
                device.isLightOn ? 'bg-yellow-500' : 'bg-slate-600'
              ]"
            >
              <span
                :class="[
                  'absolute top-1 w-5 h-5 rounded-full bg-white shadow-lg transition-transform duration-300',
                  device.isLightOn ? 'translate-x-8' : 'translate-x-1'
                ]"
              />
            </button>
          </div>
        </div>

        <div class="flex items-center justify-between pt-2 border-t border-slate-700/30">
          <div class="text-xs text-slate-500">
            最后更新: {{ formatLastUpdate(device.lastUpdate) }}
          </div>
          <div
            v-if="!deviceStore.websocketConnected"
            class="text-xs text-orange-400 flex items-center gap-1"
          >
            <WifiOff class="w-3 h-3" />
            <span>离线数据</span>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import {
  X,
  Gauge,
  ArrowUpFromLine,
  Thermometer,
  Clock,
  TrendingUp,
  Lightbulb,
  WifiOff,
  Waves,
  Flame,
  Droplets,
  Sun
} from 'lucide-vue-next';
import { Line } from 'vue-chartjs';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Filler
} from 'chart.js';
import { DeviceSystem, DeviceStatus } from '../../types';
import type { Device } from '../../types';
import { useDeviceStore } from '../../stores/deviceStore';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Filler
);

const props = defineProps<{
  device: Device | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'toggleLight', deviceId: string): void;
}>();

const deviceStore = useDeviceStore();

const systemName = computed(() => {
  if (!props.device) return '';
  switch (props.device.system) {
    case DeviceSystem.WATER_CYCLE: return '水循环系统';
    case DeviceSystem.TEMPERATURE: return '温控系统';
    case DeviceSystem.DISINFECT: return '消毒系统';
    case DeviceSystem.LIGHTING: return '照明系统';
    default: return '未知系统';
  }
});

const systemIcon = computed(() => {
  if (!props.device) return Waves;
  switch (props.device.system) {
    case DeviceSystem.WATER_CYCLE: return Waves;
    case DeviceSystem.TEMPERATURE: return Flame;
    case DeviceSystem.DISINFECT: return Droplets;
    case DeviceSystem.LIGHTING: return Sun;
    default: return Waves;
  }
});

const systemBgClass = computed(() => {
  if (!props.device) return 'bg-slate-500';
  switch (props.device.system) {
    case DeviceSystem.WATER_CYCLE: return 'bg-gradient-to-br from-cyan-500 to-blue-600';
    case DeviceSystem.TEMPERATURE: return 'bg-gradient-to-br from-red-500 to-orange-600';
    case DeviceSystem.DISINFECT: return 'bg-gradient-to-br from-purple-500 to-violet-600';
    case DeviceSystem.LIGHTING: return 'bg-gradient-to-br from-yellow-500 to-amber-600';
    default: return 'bg-slate-500';
  }
});

const statusText = computed(() => {
  if (!props.device) return '';
  switch (props.device.status) {
    case DeviceStatus.NORMAL: return '运行正常';
    case DeviceStatus.WARNING: return '状态异常';
    case DeviceStatus.OFFLINE: return '离线';
    default: return '未知';
  }
});

const statusClass = computed(() => {
  if (!props.device) return '';
  switch (props.device.status) {
    case DeviceStatus.NORMAL: return 'bg-gradient-to-r from-emerald-500/10 to-cyan-500/10';
    case DeviceStatus.WARNING: return 'bg-gradient-to-r from-red-500/20 to-orange-500/10 animate-pulse-fast';
    case DeviceStatus.OFFLINE: return 'bg-gradient-to-r from-slate-500/10 to-slate-600/10';
    default: return '';
  }
});

const statusBgClass = computed(() => {
  if (!props.device) return '';
  switch (props.device.status) {
    case DeviceStatus.NORMAL: return 'bg-emerald-500/20 text-emerald-300';
    case DeviceStatus.WARNING: return 'bg-red-500/20 text-red-300';
    case DeviceStatus.OFFLINE: return 'bg-slate-500/20 text-slate-400';
    default: return '';
  }
});

const chartMetricLabel = computed(() => {
  if (!props.device) return '';
  switch (props.device.system) {
    case DeviceSystem.WATER_CYCLE: return '流量 (m³/h)';
    case DeviceSystem.TEMPERATURE: return '温度 (°C)';
    case DeviceSystem.DISINFECT: return '浓度 (mg/L)';
    case DeviceSystem.LIGHTING: return '亮度 (%)';
    default: return '数值';
  }
});

const chartData = computed(() => {
  if (!props.device) {
    return { labels: [], datasets: [] };
  }

  const labels = props.device.history24h.map(p => p.time);
  const data = props.device.history24h.map(p => p.value);

  let borderColor = '#06b6d4';
  let bgColor = 'rgba(6, 182, 212, 0.1)';

  switch (props.device.system) {
    case DeviceSystem.WATER_CYCLE:
      borderColor = '#06b6d4';
      bgColor = 'rgba(6, 182, 212, 0.15)';
      break;
    case DeviceSystem.TEMPERATURE:
      borderColor = '#ef4444';
      bgColor = 'rgba(239, 68, 68, 0.15)';
      break;
    case DeviceSystem.DISINFECT:
      borderColor = '#a855f7';
      bgColor = 'rgba(168, 85, 247, 0.15)';
      break;
    case DeviceSystem.LIGHTING:
      borderColor = '#f59e0b';
      bgColor = 'rgba(245, 158, 11, 0.15)';
      break;
  }

  return {
    labels,
    datasets: [
      {
        label: chartMetricLabel.value,
        data,
        borderColor,
        backgroundColor: bgColor,
        borderWidth: 2,
        fill: true,
        tension: 0.4,
        pointRadius: 0,
        pointHoverRadius: 4,
        pointHoverBackgroundColor: borderColor
      }
    ]
  };
});

const chartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      display: false
    },
    tooltip: {
      backgroundColor: 'rgba(15, 23, 42, 0.95)',
      titleColor: '#e2e8f0',
      bodyColor: '#94a3b8',
      borderColor: 'rgba(56, 189, 248, 0.3)',
      borderWidth: 1,
      padding: 10,
      displayColors: false,
      callbacks: {
        label: (context: any) => `${context.parsed.y.toFixed(2)}`
      }
    }
  },
  scales: {
    x: {
      grid: {
        color: 'rgba(100, 116, 139, 0.1)',
        drawBorder: false
      },
      ticks: {
        color: '#64748b',
        maxTicksLimit: 6,
        font: {
          size: 10
        }
      }
    },
    y: {
      grid: {
        color: 'rgba(100, 116, 139, 0.1)',
        drawBorder: false
      },
      ticks: {
        color: '#64748b',
        font: {
          size: 10
        }
      }
    }
  },
  interaction: {
    intersect: false,
    mode: 'index' as const
  }
}));

const formatRunHours = (hours: number): string => {
  if (hours >= 1000) {
    return (hours / 1000).toFixed(1) + 'K';
  }
  return hours.toFixed(0);
};

const formatLastUpdate = (timestamp: number): string => {
  const diff = Date.now() - timestamp;
  if (diff < 60000) return '刚刚';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`;
  return new Date(timestamp).toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const handleClose = () => {
  deviceStore.setSelectedDevice(null);
  emit('close');
};

const toggleLight = () => {
  if (props.device) {
    emit('toggleLight', props.device.id);
  }
};
</script>

<style scoped>
.slide-enter-active,
.slide-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.slide-enter-from,
.slide-leave-to {
  opacity: 0;
  transform: translateX(100%);
}
</style>
