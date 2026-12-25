export interface Tab { id: string; history: string[]; index: number; title?: string; nonce: number; createdAt: number }
// An empty URL is the start page.
export const newTab = (url = ''): Tab => ({ id: crypto.randomUUID(), history: [url], index: 0, nonce: 0, createdAt: Date.now() })
export const currentUrl = (t: Tab) => t.history[t.index] ?? ''
export const reload = (t: Tab): Tab => ({ ...t, nonce: t.nonce + 1 })
export const navigate = (t: Tab, url: string): Tab =>
  url === currentUrl(t) ? reload(t) : { ...reload(t), history: [...t.history.slice(0, t.index + 1), url], index: t.index + 1 }
export const go = (t: Tab, delta: number): Tab => {
  const index = Math.min(Math.max(t.index + delta, 0), t.history.length - 1)
  return index === t.index ? t : { ...reload(t), index }
}
export const label = (t: Tab) => t.title || (currentUrl(t) ? new URL(currentUrl(t)).hostname : 'New tab')
