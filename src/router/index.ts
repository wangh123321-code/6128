import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import LoginView from '@/views/LoginView.vue'
import PlatformView from '@/views/PlatformView.vue'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    redirect: '/login'
  },
  {
    path: '/login',
    name: 'login',
    component: LoginView
  },
  {
    path: '/platform',
    name: 'platform',
    component: PlatformView
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

export default router
