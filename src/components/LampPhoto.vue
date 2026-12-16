<script setup>
// A photo from one of the nights, kept dark, with one pool of light that follows the pointer, the way the
// rooms in those photos are lit: single coloured lamps, dark around them. On touch screens the light
// wanders by itself; with reduced motion it stays put. The content slot sits on top, always readable.
import { ref, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({
  src: { type: String, required: true },
  small: { type: String, default: '' },
  radius: { type: Number, default: 280 },
  focus: { type: String, default: '65% 40%' }, // where the light rests before anyone moves
  pos: { type: String, default: '50% 50%' }, // object-position: keep the photo's subject clear of the text
})

const el = ref(null)
let raf = 0
let target = null
const set = (x, y) => { el.value?.style.setProperty('--lx', `${x}px`); el.value?.style.setProperty('--ly', `${y}px`) }

function onMove(e) {
  const r = el.value.getBoundingClientRect()
  target = [e.clientX - r.left, e.clientY - r.top]
  if (!raf) raf = requestAnimationFrame(() => { raf = 0; set(...target) })
}

onMounted(() => {
  const r = el.value.getBoundingClientRect()
  const [fx, fy] = props.focus.split(' ').map((v) => parseFloat(v) / 100)
  set(r.width * fx, r.height * fy)
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const touch = matchMedia('(hover: none)').matches
  if (touch && !still) {
    const t0 = performance.now()
    const drift = (t) => {
      const s = (t - t0) / 1000; const b = el.value?.getBoundingClientRect()
      if (!b) return
      set(b.width * (0.55 + 0.3 * Math.sin(s * 0.31)), b.height * (0.45 + 0.25 * Math.sin(s * 0.47 + 1)))
      raf = requestAnimationFrame(drift)
    }
    raf = requestAnimationFrame(drift)
  }
})
onBeforeUnmount(() => cancelAnimationFrame(raf))
</script>

<template>
  <div ref="el" class="lamp relative isolate overflow-hidden" :style="{ '--r': `${radius}px` }" @pointermove="onMove">
    <picture class="absolute inset-0 -z-20">
      <source v-if="small" :srcset="small" media="(max-width: 820px)" />
      <img :src="src" alt="" class="h-full w-full object-cover" :style="{ objectPosition: pos, filter: 'brightness(.3) saturate(1.1)' }" />
    </picture>
    <picture class="lit absolute inset-0 -z-10" aria-hidden="true">
      <source v-if="small" :srcset="small" media="(max-width: 820px)" />
      <img :src="src" alt="" class="h-full w-full object-cover" :style="{ objectPosition: pos, filter: 'brightness(1.25) saturate(1.25) contrast(1.05)' }" />
    </picture>
    <div class="warm absolute inset-0 -z-10" aria-hidden="true"></div>
    <div class="absolute inset-y-0 left-0 -z-10 w-2/3 bg-gradient-to-r from-night/90 via-night/50 to-transparent"></div>
    <div class="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-night to-transparent"></div>
    <slot />
  </div>
</template>

<style scoped>
.lit {
  -webkit-mask-image: radial-gradient(circle var(--r) at var(--lx, 65%) var(--ly, 40%), #000 0%, rgba(0, 0, 0, .55) 45%, transparent 75%);
  mask-image: radial-gradient(circle var(--r) at var(--lx, 65%) var(--ly, 40%), #000 0%, rgba(0, 0, 0, .55) 45%, transparent 75%);
}
.warm {
  background: radial-gradient(circle calc(var(--r) * .9) at var(--lx, 65%) var(--ly, 40%), rgba(226, 165, 74, .22), transparent 70%);
  mix-blend-mode: soft-light;
}
</style>
