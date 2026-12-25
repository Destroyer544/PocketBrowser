import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { go, navigate, newTab, reload, currentUrl, type Tab } from '../engine/NavigationEngine'
import { resolveInput, type Engine } from '../engine/URLResolver'
import { idbStorage } from '../storage/idb'

export interface Bookmark { url: string; title: string }
export interface Visit { id: string; url: string; at: number }
export interface Settings { theme: 'dark' | 'light' | 'system'; engine: Engine; home: string; restore: boolean; remote: string }

const initial = () => {
  const tab = newTab()
  return {
    tabs: [tab], activeId: tab.id, bookmarks: [] as Bookmark[], history: [] as Visit[],
    settings: { theme: 'dark', engine: 'wikipedia', home: '', remote: '', restore: true } as Settings,
  }
}
type Data = ReturnType<typeof initial>
interface State extends Data {
  ready: boolean
  open(url?: string): void
  close(id: string): void
  closeOthers(): void
  duplicate(): void
  submit(input: string): string | null
  visit(url: string): void
  update(fn: (t: Tab) => Tab): void
  back(): void
  forward(): void
  refresh(): void
  toggleBookmark(url: string): void
}
const add = (s: Data, tab: Tab) => ({ tabs: [...s.tabs, tab], activeId: tab.id })

export const useBrowser = create<State>()(persist((set, get) => ({
  ...initial(),
  ready: false,
  open: (url) => set((s) => add(s, newTab(url ?? s.settings.home))),
  close: (id) => set((s) => {
    const at = s.tabs.findIndex((t) => t.id === id)
    const tabs = s.tabs.filter((t) => t.id !== id)
    if (!tabs.length) tabs.push(newTab(s.settings.home))
    return { tabs, activeId: s.activeId === id ? tabs[Math.max(at - 1, 0)]!.id : s.activeId }
  }),
  closeOthers: () => set((s) => ({ tabs: s.tabs.filter((t) => t.id === s.activeId) })),
  duplicate: () => set((s) => {
    const t = s.tabs.find((x) => x.id === s.activeId)!
    return add(s, { ...t, id: crypto.randomUUID(), history: [...t.history], createdAt: Date.now() })
  }),
  update: (fn) => set((s) => ({ tabs: s.tabs.map((t) => (t.id === s.activeId ? fn(t) : t)) })),
  visit: (url) => {
    get().update((t) => ({ ...navigate(t, url), title: url === currentUrl(t) ? t.title : undefined }))
    if (url) set((s) => ({ history: [{ id: crypto.randomUUID(), url, at: Date.now() }, ...s.history].slice(0, 500) }))
  },
  submit: (input) => {
    const result = resolveInput(input, get().settings.engine)
    if (!result.ok) return result.error
    get().visit(result.url)
    return null
  },
  back: () => get().update((t) => go(t, -1)),
  forward: () => get().update((t) => go(t, 1)),
  refresh: () => get().update(reload),
  toggleBookmark: (url) => set((s) => ({
    bookmarks: s.bookmarks.some((b) => b.url === url)
      ? s.bookmarks.filter((b) => b.url !== url)
      : [...s.bookmarks, { url, title: new URL(url).hostname }],
  })),
}), {
  name: 'state',
  storage: createJSONStorage(() => idbStorage),
  partialize: ({ tabs, activeId, bookmarks, history, settings }) => ({ tabs, activeId, bookmarks, history, settings }),
  merge: (saved, current) => {
    const s = { ...current, ...(saved as Partial<Data> | undefined) }
    if (saved && !s.settings.restore) {
      const t = newTab(s.settings.home)
      return { ...s, tabs: [t], activeId: t.id }
    }
    return s
  },
  onRehydrateStorage: () => (_state, error) => {
    if (error) globalThis.dispatchEvent?.(new Event('storage-error'))
    queueMicrotask(() => useBrowser.setState({ ready: true }))
  },
}))
export const wipe = () => useBrowser.setState(initial())
