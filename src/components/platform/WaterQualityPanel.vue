<template>
  <div class="absolute top-20 left-4 z-20">
    <div
      :class="[
        'glass-bg rounded-2xl border shadow-2xl overflow-hidden transition-all duration-500',
        hasWarning
          ? 'border-orange-500/50 shadow-orange-500/20'
          : 'border-cyan-500/30 shadow-cyan-500/10'
      ]"
    >
      <div
        :class="[
          'px-5 py-3 border-b flex items-center justify-between',
          hasWarning
            ? 'bg-gradient-to-r from-orange-500/20 to-amber-500/10 border-orange-500/30'
            : 'bg-gradient-to-r from-cyan-500/20 to-sky-500/10 border-cyan-500/30'
        ]"
      >
        <div class="flex items-center gap-2">
          <Waves
            :class="[
              'w-5 h-5',
              hasWarning ? 'text-orange-400' : 'text-cyan-400'
            ]"
          />
          <span class="font-bold text-white">泳池水质监测</span>
        </div>
        <div
          v-if="hasWarning"
          class="flex items-center gap-1.5 px-2.5 py-1 bg-orange-500/20 rounded-lg"
        >
          <AlertTriangle class="w-3.5 h-3.5 text-orange-400 animate-pulse" />
          <span class="text-xs text-orange-300 font-medium">超标</span>
        </div>
      </div>

      <div class="p-4 space-y-3">
        <div class="flex items-center justify-between gap-6">
          <div class="flex items-center gap-2">
            <div
              :class="[
                'w-9 h-9 rounded-xl flex items-center justify-center',
                tempBad
                  ? 'bg-orange-500/20'
                  : 'bg-cyan-500/20'
              ]"
            >
              <Thermometer
                :class="[
                  'w-4.5 h-4.5',
                  tempBad ? 'text-orange-400' : 'text-cyan-300'
                ]"
              />
            </div>
            <div>
              <p class="text-xs text-slate-400">水温</p>
              <p
                :class="[
                  'text-xl font-bold font-mono',
                  tempBad ? 'text-orange-400' : 'text-cyan-300'
                ]"
              >
                {{ waterQuality.temperature.toFixed(1) }}°C
              </p>
            </div>
          </div>
          <div class="text-right">
            <p class="text-[10px] text-slate-500 mb-0.5">标准范围</p>
            <p class="text-xs text-slate-400 font-mono">24°C ~ 29°C</p>
          </div>
        </div>

        <div class="h-1 bg-slate-700/50 rounded-full overflow-hidden">
          <div
            :class="[
              'h-full rounded-full transition-all duration-500',
              tempBad
                ? 'bg-gradient-to-r from-orange-500 to-red-500'
                : 'bg-gradient-to-r from-cyan-500 to-sky-500'
            ]"
            :style="{ width: tempPercent + '%' }"
          />
        </div>

        <div class="flex items-center justify-between gap-6">
          <div class="flex items-center gap-2">
            <div
              :class="[
                'w-9 h-9 rounded-xl flex items-center justify-center',
                phBad
                  ? 'bg-orange-500/20'
                  : 'bg-purple-500/20'
              ]"
            >
              <Droplets
                :class="[
                  'w-4.5 h-4.5',
                  phBad ? 'text-orange-400' : 'text-purple-300'
                ]"
              />
            </div>
            <div>
              <p class="text-xs text-slate-400">pH值</p>
              <p
                :class="[
                  'text-xl font-bold font-mono',
                  phBad ? 'text-orange-400' : 'text-purple-300'
                ]"
              >
                {{ waterQuality.ph.toFixed(2) }}
              </p>
            </div>
          </div>
          <div class="text-right">
            <p class="text-[10px] text-slate-500 mb-0.5">标准范围</p>
            <p class="text-xs text-slate-400 font-mono">6.8 ~ 8.0</p>
          </div>
        </div>

        <div class="h-1 bg-slate-700/50 rounded-full overflow-hidden">
          <div
            :class="[
              'h-full rounded-full transition-all duration-500',
              phBad
                ? 'bg-gradient-to-r from-orange-500 to-red-500'
                : 'bg-gradient-to-r from-purple-500 to-violet-500'
            ]"
            :style="{ width: phPercent + '%' }"
          />
        </div>

        <div class="flex items-center justify-between gap-6">
          <div class="flex items-center gap-2">
            <div
              :class="[
                'w-9 h-9 rounded-xl flex items-center justify-center',
                clBad
                  ? 'bg-orange-500/20'
                  : 'bg-emerald-500/20'
              ]"
            >
              <FlaskConical
                :class="[
                  'w-4.5 h-4.5',
                  clBad ? 'text-orange-400' : 'text-emerald-300'
                ]"
              />
            </div>
            <div>
              <p class="text-xs text-slate-400">余氯浓度</p>
              <p
                :class="[
                  'text-xl font-bold font-mono',
                  clBad ? 'text-orange-400' : 'text-emerald-300'
                ]"
              >
                {{ waterQuality.chlorine.toFixed(3) }}
                <span class="text-xs text-slate-500">mg/L</span>
              </p>
            </div>
          </div>
          <div class="text-right">
            <p class="text-[10px] text-slate-500 mb-0.5">标准范围</p>
            <p class="text-xs text-slate-400 font-mono">0.2 ~ 0.6 mg/L</p>
          </div>
        </div>

        <div class="h-1 bg-slate-700/50 rounded-full overflow-hidden">
          <div
            :class="[
              'h-full rounded-full transition-all duration-500',
              clBad
                ? 'bg-gradient-to-r from-orange-500 to-red-500'
                : 'bg-gradient-to-r from-emerald-500 to-teal-500'
            ]"
            :style="{ width: clPercent + '%' }"
          />
        </div>

        <div class="pt-2 border-t border-slate-700/30 flex items-center justify-between">
          <div class="text-xs text-slate-500 flex items-center gap-1">
            <Clock class="w-3 h-3" />
            <span>更新于 {{ formatTime(waterQuality.lastUpdate) }}</span>
          </div>
          <div
            v-if="!deviceStore.websocketConnected"
            class="text-xs text-orange-400 flex items-center gap-1"
          >
            <WifiOff class="w-3 h-3" />
            <span>离线</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import {
  Waves,
  Thermometer,
  Droplets,
  FlaskConical,
  AlertTriangle,
  Clock,
  WifiOff
} from 'lucide-vue-next';
import { useDeviceStore } from '../../stores/deviceStore';

const deviceStore = useDeviceStore();

const waterQuality = computed(() => deviceStore.waterQuality);

const tempBad = computed(() => {
  const t = waterQuality.value.temperature;
  return t < 24 || t > 29;
});

const phBad = computed(() => {
  const ph = waterQuality.value.ph;
  return ph < 6.8 || ph > 8.0;
});

const clBad = computed(() => {
  const cl = waterQuality.value.chlorine;
  return cl < 0.2 || cl > 0.6;
});

const hasWarning = computed(() => tempBad.value || phBad.value || clBad.value);

const tempPercent = computed(() => {
  const t = waterQuality.value.temperature;
  return Math.min(100, Math.max(0, ((t - 20) / 12) * 100));
});

const phPercent = computed(() => {
  const ph = waterQuality.value.ph;
  return Math.min(100, Math.max(0, ((ph - 6) / 3) * 100));
});

const clPercent = computed(() => {
  const cl = waterQuality.value.chlorine;
  return Math.min(100, Math.max(0, (cl / 0.8) * 100));
});

const formatTime = (timestamp: number): string => {
  const date = new Date(timestamp);
  return date.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
};
</script>
