<template>
  <Transition name="slide-down">
    <div
      v-if="alertStore.showBanner && alertStore.currentAlert && !alertStore.currentAlert.resolved"
      class="fixed top-[60px] left-0 right-0 z-50 system-alert px-6 py-3 shadow-2xl"
    >
      <div class="max-w-7xl mx-auto flex items-center justify-between">
        <div
          class="flex items-center gap-4 cursor-pointer hover:opacity-90 transition-opacity"
          @click="handleAlertClick"
        >
          <div class="relative">
            <AlertTriangle class="w-6 h-6 text-white animate-pulse" />
            <div class="absolute inset-0 bg-red-400 rounded-full blur-lg opacity-60 animate-ping" />
          </div>

          <div>
            <div class="flex items-center gap-2">
              <span class="text-white font-bold">
                {{ alertStore.currentAlert.level === 'critical' ? '严重警报' : '警告' }}
              </span>
              <span class="text-red-200 text-sm">
                {{ alertStore.currentAlert.deviceName }}
              </span>
            </div>
            <p class="text-red-100 text-sm">
              {{ alertStore.currentAlert.message }}
            </p>
          </div>

          <div class="flex items-center gap-2 text-red-200 text-sm ml-4">
            <Navigation class="w-4 h-4" />
            <span>点击定位</span>
          </div>
        </div>

        <div class="flex items-center gap-4">
          <span class="text-red-200 text-xs">
            {{ formatTime(alertStore.currentAlert.timestamp) }}
          </span>

          <div class="flex items-center gap-1">
            <button
              v-for="alert in recentAlerts"
              :key="alert.id"
              @click.stop="handleJumpToAlert(alert)"
              :class="[
                'w-2 h-2 rounded-full transition-all',
                alert.id === alertStore.currentAlert?.id
                  ? 'bg-white scale-125'
                  : 'bg-red-300/50 hover:bg-red-200'
              ]"
            />
          </div>

          <button
            @click.stop="handleDismiss"
            class="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-colors"
          >
            <X class="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { AlertTriangle, Navigation, X } from 'lucide-vue-next';
import { useAlertStore } from '../../stores/alertStore';

const emit = defineEmits<{
  (e: 'alertClick', alertId: string): void;
}>();

const alertStore = useAlertStore();

const recentAlerts = computed(() => {
  return alertStore.alerts
    .filter(a => !a.resolved)
    .slice(0, 5);
});

const formatTime = (timestamp: number): string => {
  const date = new Date(timestamp);
  return date.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
};

const handleAlertClick = () => {
  if (alertStore.currentAlert) {
    emit('alertClick', alertStore.currentAlert.id);
  }
};

const handleJumpToAlert = (alert: any) => {
  alertStore.showAlertBanner(alert);
  emit('alertClick', alert.id);
};

const handleDismiss = () => {
  alertStore.dismissBanner();
};
</script>

<style scoped>
.slide-down-enter-active,
.slide-down-leave-active {
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

.slide-down-enter-from,
.slide-down-leave-to {
  opacity: 0;
  transform: translateY(-100%);
}
</style>
