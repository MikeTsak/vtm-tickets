<script setup>
// A photo from one of our nights in an arched window, like a doorway in the rooms where we play.
// It stays dark; a pool of light follows the pointer (drifts by itself on touch, rests with reduced motion).
// The Greek-key (meander) frame under it is drawn here, not taken from anywhere.
import { ref, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({
  src: { type: String, required: true },
  pos: { type: String, default: '50% 50%' },
  tone: { type: String, default: 'neon' }, // 'neon' (blue-lit modern night) | 'sepia' (a night in the past)
  alt: { type: String, default: '' },
})

const el = ref(null)
let raf = 0
const set = (x, y) => { el.value?.style.setProperty('--lx', `${x}px`); el.value?.style.setProperty('--ly', `${y}px`) }
function onMove(e) {
  const r = el.value.getBoundingClientRect()
  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(() => set(e.clientX - r.left, e.clientY - r.top))
}
onMounted(() => {
  const r = el.value.getBoundingClientRect()
  set(r.width * 0.5, r.height * 0.38)
  if (matchMedia('(hover: none)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const t0 = performance.now()
    const drift = (t) => {
      const b = el.value?.getBoundingClientRect(); if (!b) return
      const s = (t - t0) / 1000
      set(b.width * (0.5 + 0.28 * Math.sin(s * 0.5)), b.height * (0.4 + 0.22 * Math.sin(s * 0.7 + 1)))
      raf = requestAnimationFrame(drift)
    }
    raf = requestAnimationFrame(drift)
  }
})
onBeforeUnmount(() => cancelAnimationFrame(raf))
</script>

<template>
  <figure class="arch-wrap" :class="`tone-${tone}`">
    <div ref="el" class="arch" role="img" :aria-label="alt" @pointermove="onMove">
      <img :src="src" alt="" class="base" :style="{ objectPosition: pos }" />
      <img :src="src" alt="" class="lit" :style="{ objectPosition: pos }" aria-hidden="true" />
      <div class="glow"></div>
    </div>
    <!-- the frame: Greek key, one continuous line -->
    <div class="meander" aria-hidden="true"></div>
  </figure>
</template>

<style scoped>
.arch-wrap { width: min(100%, 400px); margin: 0; }
.arch {
  position: relative; aspect-ratio: 4 / 5; overflow: hidden; background: #000;
  border-radius: 999px 999px 0 0 / 52% 52% 0 0;
  box-shadow: 0 0 0 1px rgba(226, 165, 74, .35), 0 0 0 7px #0e0809, 0 0 0 8px rgba(226, 165, 74, .22), 0 40px 80px -30px #000;
}
.arch img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.base { filter: brightness(.32) saturate(.9); }
.lit {
  filter: brightness(1.35) saturate(1.25) contrast(1.05);
  -webkit-mask-image: radial-gradient(circle 190px at var(--lx, 50%) var(--ly, 38%), #000 0%, rgba(0, 0, 0, .55) 45%, transparent 78%);
  mask-image: radial-gradient(circle 190px at var(--lx, 50%) var(--ly, 38%), #000 0%, rgba(0, 0, 0, .55) 45%, transparent 78%);
}
.glow { position: absolute; inset: 0; mix-blend-mode: soft-light; pointer-events: none;
  background: radial-gradient(circle 170px at var(--lx, 50%) var(--ly, 38%), rgba(226, 165, 74, .5), transparent 70%); }
.tone-sepia .base { filter: brightness(.3) sepia(.4); }
.meander {
  height: 22px; margin-top: 10px; opacity: .8;
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='22' height='22' viewBox='0 0 22 22' fill='none' stroke='%23e2a54a' stroke-width='2' stroke-linecap='square'><path d='M0 20H2V2H20V16H6V8H14V12'/><path d='M20 20H22'/></svg>");
  background-size: 22px 22px; background-repeat: repeat-x;
}
</style>
