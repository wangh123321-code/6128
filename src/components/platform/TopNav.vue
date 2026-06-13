<script setup lang="ts">
import { Waves, Map, Navigation, Bell, LogOut, User } from 'lucide-vue-next'
import { useSceneStore } from '../../stores/sceneStore'
import { useAlertStore } from '../../stores/alertStore'
import { useRouter } from 'vue-router'
import { ref } from 'vue'

const sceneStore = useSceneStore()
const alertStore = useAlertStore()
const router = useRouter()

const showUserMenu = ref(false)

const toggleMode = () => sceneStore.toggleMode()

const logout = () => {
  router.push('/login')
}
</script>

<template>
  <header class="h-[60px] fixed top-0 left-0 right-0 z-40 glass-bg flex items-center px-6 justify-between">
    <div class="flex items-center gap-3">
      <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500/30 to-cyan-500/20 flex items-center justify-center border border-sky-400/30">
        <Waves class="w-6 h-6 text-sky-300" :stroke-width="2" />
      </div>
      <span class="font-display font-bold text-natatorium-300 text-2xl tracking-wide">
        数字孪生运维平台
      </span>
    </div>

    <div class="flex items-center gap-1 p-1 rounded-xl bg-slate-900/50 border border-slate-700/40">
      <button
        @click="toggleMode"
        :class="[
          'flex items-center gap-2 px-5 py-2 rounded-lg font-medium transition-all duration-200',
          sceneStore.mode === 'birdseye'
            ? 'bg-gradient-to-r from-sky-500/80 to-cyan-500/70 text-white shadow-lg shadow-sky-500/20'
            : 'text-slate-400 hover:text-sky-300 hover:bg-slate-800/50'
        ]"
      >
        <Map class="w-4 h-4" />
        <span class="text-sm">鸟瞰模式</span>
      </button>
      <button
        @click="toggleMode"
        :class="[
          'flex items-center gap-2 px-5 py-2 rounded-lg font-medium transition-all duration-200',
          sceneStore.mode === 'firstperson'
            ? 'bg-gradient-to-r from-sky-500/80 to-cyan-500/70 text-white shadow-lg shadow-sky-500/20'
            : 'text-slate-400 hover:text-sky-300 hover:bg-slate-800/50'
        ]"
      >
        <Navigation class="w-4 h-4" />
        <span class="text-sm">漫游模式</span>
      </button>
    </div>

    <div class="flex items-center gap-4">
      <button class="relative w-10 h-10 rounded-xl bg-slate-800/60 border border-slate-700/40 flex items-center justify-center text-slate-300 hover:text-sky-300 hover:border-sky-500/30 transition-all">
        <Bell class="w-5 h-5" />
        <span
          v-if="alertStore.unresolvedCount > 0"
          class="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 bg-red-500 text-white text-[11px] font-bold rounded-full flex items-center justify-center"
        >
          {{ alertStore.unresolvedCount }}
        </span>
      </button>

      <div class="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800/40 border border-slate-700/30">
        <div class="w-4 h-4 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center">
          <div class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
        </div>
        <span class="text-xs font-mono text-emerald-300">{{ sceneStore.fps }}</span>
        <span class="text-[10px] text-slate-500 uppercase tracking-wider">FPS</span>
      </div>

      <div class="relative">
        <button
          @click="showUserMenu = !showUserMenu"
          class="flex items-center gap-2 pl-1 pr-3 py-1 rounded-xl hover:bg-slate-800/60 border border-transparent hover:border-slate-700/50 transition-all"
        >
          <div class="w-9 h-9 rounded-lg bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-sky-500/20">
            <User class="w-4 h-4 text-white" />
          </div>
          <div class="text-left">
            <div class="text-sm font-medium text-slate-200">Admin</div>
            <div class="text-[10px] text-slate-500">超级管理员</div>
          </div>
        </button>
        <div
          v-if="showUserMenu"
          class="absolute right-0 top-full mt-2 w-44 glass-bg rounded-xl border border-slate-700/40 overflow-hidden shadow-2xl"
        >
          <button
            @click="logout"
            class="w-full flex items-center gap-2 px-4 py-3 text-sm text-slate-300 hover:bg-red-500/15 hover:text-red-400 transition-all"
          >
            <LogOut class="w-4 h-4" />
            <span>退出登录</span>
          </button>
        </div>
      </div>
    </div>
  </header>
</template>
