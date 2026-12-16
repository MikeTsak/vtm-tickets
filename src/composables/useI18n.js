import { ref } from 'vue'
import { en } from '../locales/en'
import { el } from '../locales/el'

const KEY = 'attlarp_lang' // the same key the main site uses, so the choice carries over
const dict = { en, el }

const initial = () => {
  const q = new URLSearchParams(location.search).get('lang')
  if (q === 'el' || q === 'en') return q
  const saved = localStorage.getItem(KEY)
  return saved === 'el' || saved === 'en' ? saved : 'el'
}

export const locale = ref(initial())
document.documentElement.lang = locale.value

export function setLocale(l) {
  if (l !== 'el' && l !== 'en') return
  locale.value = l
  localStorage.setItem(KEY, l)
  document.documentElement.lang = l
}

const lookup = (obj, path) => path.split('.').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), obj)

export function useI18n() {
  // t('a.b', { n: 3 }) fills {n}
  const t = (path, vars) => {
    let s = lookup(dict[locale.value], path) ?? lookup(dict.en, path) ?? path
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v)
    return s
  }
  const tag = () => (locale.value === 'el' ? 'el-GR' : 'en-GB')
  const date = (d, opts = { dateStyle: 'full', timeStyle: 'short' }) => new Intl.DateTimeFormat(tag(), { timeZone: 'Europe/Athens', ...opts }).format(new Date(d))
  // the pieces the big date is built from, on the Athens clock
  const parts = (d) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat(tag(), {
      timeZone: 'Europe/Athens', day: 'numeric', month: 'short', weekday: 'long', hour: '2-digit', minute: '2-digit', year: 'numeric', hourCycle: 'h23',
    }).formatToParts(new Date(d)).map((x) => [x.type, x.value]))
    return { day: p.day, month: p.month.replace('.', ''), weekday: p.weekday, time: `${p.hour}:${p.minute}`, year: p.year }
  }
  const short = (d) => new Intl.DateTimeFormat(tag(), { timeZone: 'Europe/Athens', day: '2-digit', month: '2-digit', year: '2-digit' }).format(new Date(d))
  const money = (cents) => new Intl.NumberFormat(tag(), { style: 'currency', currency: 'EUR' }).format(cents / 100)
  return { t, locale, setLocale, date, money, parts, short }
}
