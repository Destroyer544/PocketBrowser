import { useState } from 'react'
import { X } from 'lucide-react'
import { resolveInput } from '../engine/URLResolver'
import { useBrowser, wipe, type Settings } from '../stores/useBrowser'
import { IconButton } from './ui'

export function Panel({ onClose }: { onClose: () => void }) {
  const { settings, bookmarks, history, visit } = useBrowser()
  const [filter, setFilter] = useState('')
  const [confirming, setConfirming] = useState(false)
  const set = (patch: Partial<Settings>) => useBrowser.setState({ settings: { ...settings, ...patch } })
  const match = (text: string) => text.toLowerCase().includes(filter.toLowerCase())
  const open = (url: string) => { visit(url); onClose() }
  const setHome = (value: string) => {
    const r = resolveInput(value, settings.engine)
    set({ home: value.trim() && r.ok ? r.url : '' })
  }
  const rename = (url: string, old: string) => {
    const title = window.prompt('Bookmark title', old)
    if (title) useBrowser.setState({ bookmarks: bookmarks.map((b) => (b.url === url ? { ...b, title } : b)) })
  }
  return (
    <aside aria-label="Settings" className="fixed inset-y-0 right-0 z-10 w-full max-w-sm space-y-4 overflow-auto border-l border-line bg-panel p-4 shadow-2xl">
      <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Settings</h2><IconButton label="Close settings" onClick={onClose}><X /></IconButton></div>
      <label className="flex justify-between">Theme
        <select className="field" value={settings.theme} onChange={(e) => set({ theme: e.target.value as Settings['theme'] })}>
          <option value="dark">Dark</option><option value="light">Light</option><option value="system">System</option></select></label>
      <label className="block">Homepage (empty for the start page)
        <input className="field w-full" defaultValue={settings.home} onBlur={(e) => setHome(e.target.value)} /></label>
      <label className="block">Cloudflare Worker address (empty to use frames)
        <input className="field w-full" placeholder="https://pocketbrowser.NAME.workers.dev" defaultValue={settings.remote} onBlur={(e) => set({ remote: e.target.value.trim() })} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} /></label>
      <label className="flex justify-between">Restore tabs on startup<input type="checkbox" checked={settings.restore} onChange={(e) => set({ restore: e.target.checked })} /></label>
      <input className="field w-full" placeholder="Search bookmarks and history" value={filter} onChange={(e) => setFilter(e.target.value)} />
      <h3 className="font-semibold">Bookmarks</h3>
      {bookmarks.filter((b) => match(b.title + b.url)).map((b) => (
        <div key={b.url} className="flex items-center gap-2 text-sm">
          <button className="min-w-0 flex-1 truncate text-left" onClick={() => open(b.url)}>{b.title}</button>
          <button onClick={() => rename(b.url, b.title)}>Rename</button>
          <button onClick={() => useBrowser.getState().toggleBookmark(b.url)}>Delete</button>
        </div>))}
      <div className="flex justify-between"><h3 className="font-semibold">History</h3><button className="text-sm" onClick={() => useBrowser.setState({ history: [] })}>Clear history</button></div>
      {history.filter((h) => match(h.url)).slice(0, 100).map((h) => (
        <div key={h.id} className="flex items-center gap-2 text-sm">
          <button className="min-w-0 flex-1 truncate text-left" title={new Date(h.at).toLocaleString()} onClick={() => open(h.url)}>{h.url}</button>
          <button aria-label="Delete entry" onClick={() => useBrowser.setState({ history: history.filter((x) => x.id !== h.id) })}><X size={14} /></button>
        </div>))}
      <button className="field w-full rounded-lg text-red-400" onClick={() => { if (confirming) wipe(); setConfirming(!confirming) }}>
        {confirming ? 'Confirm: delete all PocketBrowser data' : 'Clear PocketBrowser data'}</button>
      <p className="text-sm text-muted">About: PocketBrowser shows sites in sandboxed frames. It is not a separate or remote browser. It cannot read or delete data your browser keeps for those sites, and cannot record links followed inside them.</p>
    </aside>
  )
}
