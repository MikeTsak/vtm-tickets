import { createRouter, createWebHistory } from 'vue-router'
import { session, loadSession } from './api'

const routes = [
  { path: '/', component: () => import('./pages/Home.vue') },
  { path: '/event/:id', component: () => import('./pages/Event.vue'), props: true },
  // Viva sends the buyer back here (?t=transactionId&s=orderCode)
  { path: '/return', component: () => import('./pages/Order.vue'), props: { fromPayment: true } },
  { path: '/order/:token', component: () => import('./pages/Order.vue'), props: true },
  { path: '/terms', component: () => import('./pages/Legal.vue'), props: { kind: 'terms' } },
  { path: '/privacy', component: () => import('./pages/Legal.vue'), props: { kind: 'privacy' } },
  { path: '/contact', component: () => import('./pages/Legal.vue'), props: { kind: 'contact' } },
  { path: '/login', component: () => import('./pages/Login.vue') },
  { path: '/mine', component: () => import('./pages/Mine.vue'), meta: { auth: true } },
  { path: '/admin', component: () => import('./pages/Admin.vue'), meta: { admin: true } },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

router.beforeEach(async (to) => {
  if (!to.meta.auth && !to.meta.admin) return true
  await loadSession()
  if (!session.user) return { path: '/login', query: { next: to.fullPath } }
  if (to.meta.admin && session.user.role !== 'admin') return '/'
  return true
})

export default router
