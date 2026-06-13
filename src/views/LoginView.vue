<template>
  <div class="relative min-h-screen w-full overflow-hidden" style="background: linear-gradient(180deg, #0A1628 0%, #1E3A8A 100%);">
    <div class="absolute top-[10%] left-[8%] w-40 h-40 rounded-full opacity-30 blur-3xl animate-float" style="background: #3B82F6; animation-delay: 0s;"></div>
    <div class="absolute top-[25%] right-[12%] w-32 h-32 rounded-full opacity-25 blur-3xl animate-float" style="background: #60A5FA; animation-delay: 0.8s;"></div>
    <div class="absolute bottom-[15%] left-[18%] w-48 h-48 rounded-full opacity-20 blur-3xl animate-float" style="background: #2563EB; animation-delay: 1.6s;"></div>
    <div class="absolute bottom-[28%] right-[22%] w-28 h-28 rounded-full opacity-35 blur-2xl animate-float" style="background: #93C5FD; animation-delay: 2.4s;"></div>
    <div class="absolute top-[55%] left-[45%] w-20 h-20 rounded-full opacity-25 blur-2xl animate-float" style="background: #1D4ED8; animation-delay: 1.2s;"></div>

    <div class="relative z-10 flex items-center justify-center min-h-screen px-4">
      <div class="w-full max-w-md rounded-2xl glass-bg p-8 shadow-2xl">
        <div class="flex flex-col items-center mb-8">
          <div class="w-16 h-16 mb-4 flex items-center justify-center">
            <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" class="w-full h-full">
              <rect x="8" y="16" width="48" height="32" rx="4" stroke="#60A5FA" stroke-width="2"/>
              <line x1="8" y1="26" x2="56" y2="26" stroke="#3B82F6" stroke-width="1.5"/>
              <line x1="8" y1="36" x2="56" y2="36" stroke="#3B82F6" stroke-width="1.5"/>
              <line x1="20" y1="16" x2="20" y2="48" stroke="#60A5FA" stroke-width="1.5" stroke-dasharray="2 2"/>
              <line x1="32" y1="16" x2="32" y2="48" stroke="#60A5FA" stroke-width="1.5" stroke-dasharray="2 2"/>
              <line x1="44" y1="16" x2="44" y2="48" stroke="#60A5FA" stroke-width="1.5" stroke-dasharray="2 2"/>
              <path d="M14 20 C18 18, 22 22, 26 20 C30 18, 34 22, 38 20 C42 18, 46 22, 50 20" stroke="#93C5FD" stroke-width="1.5" stroke-linecap="round"/>
            </svg>
          </div>
          <h1 class="font-display font-bold text-3xl text-natatorium-400 tracking-wider" style="font-size: 32px;">奥体中心游泳馆</h1>
          <p class="mt-2 text-natatorium-200 text-sm tracking-widest">数字孪生运维平台</p>
        </div>

        <form @submit.prevent="handleLogin" class="space-y-5">
          <div>
            <label class="block text-sm font-medium text-natatorium-100 mb-2">账号</label>
            <input
              v-model="username"
              type="text"
              class="w-full px-4 py-3 rounded-xl bg-natatorium-950/60 border border-natatorium-700/40 text-white placeholder-natatorium-500/50 focus:outline-none focus:border-natatorium-500 focus:ring-2 focus:ring-natatorium-500/30 transition-all"
              placeholder="请输入账号"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-natatorium-100 mb-2">密码</label>
            <input
              v-model="password"
              type="password"
              class="w-full px-4 py-3 rounded-xl bg-natatorium-950/60 border border-natatorium-700/40 text-white placeholder-natatorium-500/50 focus:outline-none focus:border-natatorium-500 focus:ring-2 focus:ring-natatorium-500/30 transition-all"
              placeholder="请输入密码"
            />
          </div>
          <button
            type="submit"
            class="bg-natatorium-500 hover:bg-natatorium-600 shadow-glow-blue rounded-xl py-3 w-full mt-6 text-white font-medium transition-all active:scale-[0.98]"
          >
            登 录
          </button>
        </form>

        <p class="mt-6 text-center text-xs text-natatorium-400/70">演示环境，任意账号密码均可登录</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const username = ref('admin')
const password = ref('123456')

const handleLogin = () => {
  router.push('/platform')
}
</script>
