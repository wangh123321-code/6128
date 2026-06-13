<template>
  <div class="relative w-full h-full">
    <canvas
      ref="canvasElement"
      class="w-full h-full block"
      @click="handleCanvasClick"
    />

    <div
      v-if="sceneStore.mode === 'firstperson' && !sceneStore.isPointerLocked"
      class="absolute inset-0 flex items-center justify-center bg-slate-900/70 z-20 pointer-events-auto"
    >
      <div class="text-center glass-bg p-8 rounded-2xl border border-sky-500/30">
        <Navigation class="w-16 h-16 text-sky-400 mx-auto mb-4" />
        <h2 class="text-2xl font-bold text-sky-300 mb-2 font-display">漫游模式</h2>
        <p class="text-slate-400 mb-4">点击屏幕开始，使用 WASD 移动，鼠标控制视角</p>
        <p class="text-sm text-slate-500">按 ESC 退出 | 按 E 与设备交互</p>
      </div>
    </div>

    <div
      v-if="sceneStore.mode === 'firstperson' && sceneStore.isPointerLocked"
      class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 pointer-events-none z-10"
    >
      <div class="absolute top-1/2 left-0 w-full h-0.5 bg-white/40" />
      <div class="absolute left-1/2 top-0 h-full w-0.5 bg-white/40" />
      <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full border-2 border-sky-400/60" />
    </div>

    <div class="absolute bottom-4 left-4 flex flex-col gap-2 z-10">
      <div class="glass-bg px-4 py-2 rounded-xl border border-slate-700/40">
        <div class="flex items-center gap-2 text-sm">
          <span class="w-3 h-3 rounded-full bg-cyan-400" />
          <span class="text-slate-300">水循环系统</span>
        </div>
        <div class="flex items-center gap-2 text-sm mt-1">
          <span class="w-3 h-3 rounded-full bg-red-400" />
          <span class="text-slate-300">温控系统</span>
        </div>
        <div class="flex items-center gap-2 text-sm mt-1">
          <span class="w-3 h-3 rounded-full bg-purple-400" />
          <span class="text-slate-300">消毒系统</span>
        </div>
        <div class="flex items-center gap-2 text-sm mt-1">
          <span class="w-3 h-3 rounded-full bg-yellow-400" />
          <span class="text-slate-300">照明系统</span>
        </div>
      </div>

      <div class="glass-bg px-4 py-2 rounded-xl border border-slate-700/40 text-xs text-slate-400">
        <div v-if="sceneStore.mode === 'birdseye'">
          <p>鼠标左键：旋转视角</p>
          <p>鼠标滚轮：缩放</p>
          <p>鼠标右键：平移</p>
          <p>点击设备：查看详情</p>
        </div>
        <div v-else>
          <p>WASD：移动</p>
          <p>鼠标：转向</p>
          <p>空格/Shift：上下</p>
          <p>E：交互</p>
          <p>ESC：退出</p>
        </div>
      </div>
    </div>

    <div
      v-if="!deviceStore.websocketConnected"
      class="absolute top-20 right-4 glass-bg px-4 py-2 rounded-xl border border-orange-500/30 flex items-center gap-2 z-10"
    >
      <WifiOff class="w-5 h-5 text-orange-400" />
      <span class="text-sm text-orange-300">WebSocket 连接已断开</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch, onBeforeUnmount } from 'vue';
import { Navigation, WifiOff } from 'lucide-vue-next';
import { useBabylonScene } from '../../composables/useBabylonScene';
import { useSceneStore } from '../../stores/sceneStore';
import { useDeviceStore } from '../../stores/deviceStore';
import { useAlertStore } from '../../stores/alertStore';
import { DeviceStatus, DeviceSystem } from '../../types';
import { MockWebSocket } from '../../services/wsClient';

const emit = defineEmits<{
  (e: 'deviceClick', deviceId: string): void;
  (e: 'alertClick', alertId: string): void;
}>();

const canvasElement = ref<HTMLCanvasElement | null>(null);
const sceneStore = useSceneStore();
const deviceStore = useDeviceStore();
const alertStore = useAlertStore();

const { initScene, switchCameraMode, flyToDevice, updateDeviceVisualState } = useBabylonScene();

let ws: MockWebSocket | null = null;

onMounted(() => {
  if (canvasElement.value) {
    deviceStore.initMockDevices();
    initScene(canvasElement.value);

    setTimeout(() => {
      deviceStore.devices.forEach(device => {
        updateDeviceVisualState(device);
      });
    }, 100);

    ws = new MockWebSocket();
    ws.onopen = () => {
      console.log('WebSocket connected');
    };

    let statusUpdateTimeout: number | null = null;
    const scheduleStatusUpdate = () => {
      if (statusUpdateTimeout) clearTimeout(statusUpdateTimeout);
      statusUpdateTimeout = window.setTimeout(() => {
        deviceStore.devices.forEach(device => {
          updateDeviceVisualState(device);
        });
      }, 50);
    };

    const stopWatcher = watch(
      () => deviceStore.devices.map(d => d.status),
      () => {
        scheduleStatusUpdate();
      },
      { deep: true }
    );

    const selectedWatcher = watch(
      () => alertStore.currentAlert,
      (alert) => {
        if (alert && alert.deviceId !== 'water-quality') {
          flyToDevice(alert.deviceId);
        }
      }
    );

    onBeforeUnmount(() => {
      stopWatcher();
      selectedWatcher();
      if (statusUpdateTimeout) clearTimeout(statusUpdateTimeout);
      if (ws) {
        ws.destroy();
        ws = null;
      }
    });
  }
});

watch(
  () => sceneStore.mode,
  (newMode) => {
    switchCameraMode(newMode);
  }
);

const handleCanvasClick = () => {
  if (sceneStore.mode === 'firstperson' && !sceneStore.isPointerLocked) {
    canvasElement.value?.requestPointerLock();
  }
};

defineExpose({
  flyToDevice
});
</script>
