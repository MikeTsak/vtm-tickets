import { apiUrl } from './api'

const stamp = (d) => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

// Google Calendar "add event" link. UTC times, so no time zone parameter is needed.
export function googleUrl({ title, start, end, location, url }) {
  const s = new Date(start)
  const e = end ? new Date(end) : new Date(s.getTime() + 4 * 3600e3) // 4 h when no end time is set
  const q = new URLSearchParams({ action: 'TEMPLATE', text: title, dates: `${stamp(s)}/${stamp(e)}` })
  if (location) q.set('location', location)
  if (url) q.set('details', url)
  return `https://calendar.google.com/calendar/render?${q}`
}

// Apple Calendar / Outlook: the .ics the API serves
export const icsUrl = (ticketEventId) => apiUrl(`/api/tickets/events/${ticketEventId}/calendar.ics`)
