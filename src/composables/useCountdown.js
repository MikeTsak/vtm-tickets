import { ref, computed, onMounted, onBeforeUnmount, unref } from 'vue'

// Time left until a date, ticking once a second. -> { left: {d,h,m,s} | null (when passed) }
export function useCountdown(when) {
  const now = ref(Date.now())
  let timer = null
  onMounted(() => { timer = setInterval(() => { now.value = Date.now() }, 1000) })
  onBeforeUnmount(() => clearInterval(timer))
  const left = computed(() => {
    const target = unref(when)
    if (!target) return null
    let ms = new Date(target).getTime() - now.value
    if (ms <= 0) return null
    const d = Math.floor(ms / 864e5); ms -= d * 864e5
    const h = Math.floor(ms / 36e5); ms -= h * 36e5
    const m = Math.floor(ms / 6e4); ms -= m * 6e4
    return { d, h, m, s: Math.floor(ms / 1000) }
  })
  return { left }
}

export const two = (n) => String(n).padStart(2, '0')
