import { defineStore } from 'pinia';
import type { Alert } from '../types';

export const useAlertStore = defineStore('alert', {
  state: () => ({
    alerts: [] as Alert[],
    showBanner: false,
    currentAlert: null as Alert | null
  }),
  getters: {
    unresolvedCount(): number {
      return this.alerts.filter(a => !a.resolved).length;
    }
  },
  actions: {
    addAlert(alert: Omit<Alert, 'id' | 'timestamp' | 'resolved'>) {
      const newAlert: Alert = {
        ...alert,
        id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        timestamp: Date.now(),
        resolved: false
      };
      this.alerts.unshift(newAlert);
      this.currentAlert = newAlert;
      this.showBanner = true;
    },
    resolveAlert(id: string) {
      const alert = this.alerts.find(a => a.id === id);
      if (alert) {
        alert.resolved = true;
        if (this.currentAlert?.id === id) {
          const unresolved = this.alerts.find(a => !a.resolved);
          this.currentAlert = unresolved || null;
          if (!unresolved) {
            this.showBanner = false;
          }
        }
      }
    },
    showAlertBanner(alert: Alert) {
      this.currentAlert = alert;
      this.showBanner = true;
    },
    dismissBanner() {
      this.showBanner = false;
      this.currentAlert = null;
    },
    clearAll() {
      this.alerts = [];
      this.showBanner = false;
      this.currentAlert = null;
    }
  }
});
