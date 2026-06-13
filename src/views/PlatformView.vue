<template>
  <div class="h-screen w-screen overflow-hidden bg-slate-950 relative">
    <TopNav />

    <AlertBanner @alert-click="handleAlertClick" />

    <SceneViewer
      ref="sceneViewerRef"
      @device-click="handleDeviceClick"
      @alert-click="handleAlertClick"
    />

    <WaterQualityPanel />

    <DevicePanel
      :device="selectedDevice"
      @close="handleClosePanel"
      @toggle-light="handleToggleLight"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import TopNav from '../components/platform/TopNav.vue';
import AlertBanner from '../components/platform/AlertBanner.vue';
import SceneViewer from '../components/platform/SceneViewer.vue';
import DevicePanel from '../components/platform/DevicePanel.vue';
import WaterQualityPanel from '../components/platform/WaterQualityPanel.vue';
import { useDeviceStore } from '../stores/deviceStore';
import { useAlertStore } from '../stores/alertStore';

const deviceStore = useDeviceStore();
const alertStore = useAlertStore();
const sceneViewerRef = ref<InstanceType<typeof SceneViewer> | null>(null);

const selectedDevice = computed(() => {
  if (!deviceStore.selectedDeviceId) return null;
  return deviceStore.devices.find(d => d.id === deviceStore.selectedDeviceId) || null;
});

const handleDeviceClick = (deviceId: string) => {
  deviceStore.setSelectedDevice(deviceId);
};

const handleAlertClick = (alertId: string) => {
  const alert = alertStore.alerts.find(a => a.id === alertId);
  if (alert && alert.deviceId !== 'water-quality') {
    deviceStore.setSelectedDevice(alert.deviceId);
  }
};

const handleClosePanel = () => {
  deviceStore.setSelectedDevice(null);
};

const handleToggleLight = (deviceId: string) => {
  if (sceneViewerRef.value) {
  }
};

onMounted(() => {
});
</script>
