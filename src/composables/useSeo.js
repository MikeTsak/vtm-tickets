// Per-page head: title, description, canonical, Open Graph / Twitter, language alternates and JSON-LD.
// The static tags in index.html are the fallback for crawlers that do not run JavaScript; Google does, and reads these.
// Pages that must stay out of search (orders, admin, login, payment return) pass noindex.
import { watchEffect, onBeforeUnmount, unref } from 'vue'
import { locale } from './useI18n'

const BASE = 'https://tickets.attlarp.gr'

function meta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el) }
  el.setAttribute('content', content)
}
function link(rel, href, extra = {}) {
  const sel = `link[rel="${rel}"]` + Object.entries(extra).map(([k, v]) => `[${k}="${v}"]`).join('')
  let el = document.head.querySelector(sel)
  if (!el) { el = document.createElement('link'); el.rel = rel; for (const [k, v] of Object.entries(extra)) el.setAttribute(k, v); document.head.appendChild(el) }
  el.href = href
}

// useSeo(() => ({ title, description, path: '/event/1', image, noindex, jsonld: {...} }))
export function useSeo(get) {
  watchEffect(() => {
    const s = typeof get === 'function' ? get() : unref(get)
    if (!s) return
    const url = BASE + (s.path || '/')
    const image = s.image || `${BASE}/img/og.jpg`
    document.title = s.title
    meta('name', 'description', s.description)
    meta('name', 'robots', s.noindex ? 'noindex,nofollow' : 'index,follow,max-image-preview:large')
    link('canonical', url)
    link('alternate', `${url}?lang=el`, { hreflang: 'el' })
    link('alternate', `${url}?lang=en`, { hreflang: 'en' })
    meta('property', 'og:title', s.title)
    meta('property', 'og:description', s.description)
    meta('property', 'og:url', url)
    meta('property', 'og:image', image)
    meta('property', 'og:type', s.ogType || 'website')
    meta('property', 'og:locale', locale.value === 'el' ? 'el_GR' : 'en_GB')
    meta('name', 'twitter:title', s.title)
    meta('name', 'twitter:description', s.description)
    meta('name', 'twitter:image', image)

    let ld = document.head.querySelector('script#ld-page')
    if (s.jsonld) {
      if (!ld) { ld = document.createElement('script'); ld.type = 'application/ld+json'; ld.id = 'ld-page'; document.head.appendChild(ld) }
      ld.textContent = JSON.stringify(s.jsonld)
    } else ld?.remove()
  })
  onBeforeUnmount(() => document.head.querySelector('script#ld-page')?.remove())
}

// schema.org Event for a night: what Google needs for the "Events" rich result (date, place, price, availability).
export function eventJsonLd(ev, { name, description, tickets = true } = {}) {
  const prices = (ev.types || []).filter((x) => x.left !== 0).map((x) => x.price_cents)
  const soldOut = ev.types?.length && ev.types.every((x) => x.left === 0)
  const start = new Date(ev.starts_at)
  const end = ev.ends_at ? new Date(ev.ends_at) : new Date(start.getTime() + 4 * 3600e3)
  const out = {
    '@type': 'Event',
    name: name || ev.title,
    description: description || ev.description || undefined,
    startDate: start.toISOString(),
    endDate: end.toISOString(),
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    image: [`${BASE}/img/og.jpg`],
    url: `${BASE}/event/${ev.id}`,
    organizer: { '@type': 'Organization', name: 'Athens Through Time', url: 'https://attlarp.gr' },
    inLanguage: 'el',
  }
  if (ev.location) out.location = { '@type': 'Place', name: ev.location, address: { '@type': 'PostalAddress', addressLocality: 'Athens', addressCountry: 'GR' } }
  if (tickets && prices.length) {
    out.offers = {
      '@type': 'Offer', url: `${BASE}/event/${ev.id}`, priceCurrency: 'EUR', price: (Math.min(...prices) / 100).toFixed(2),
      availability: soldOut ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock',
      validFrom: ev.sales_open_at || undefined,
    }
  }
  return out
}
