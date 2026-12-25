import { ArrowLeft, ArrowRight, Copy, Home, Maximize, Plus, RotateCw, Settings, Star, X, ListX } from 'lucide-react'
import { currentUrl, label } from '../engine/NavigationEngine'
import { useBrowser } from '../stores/useBrowser'
import { AddressForm, IconButton } from './ui'

export function Chrome({ onSettings, onError }: { onSettings: () => void; onError: (m: string) => void }) {
  const s = useBrowser()
  const tab = s.tabs.find((t) => t.id === s.activeId)!
  const url = currentUrl(tab)
  const fullscreen = () =>
    (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())
      .catch(() => onError('Fullscreen is not available in this browser.'))
  const rename = (id: string, old: string) => {
    const title = window.prompt('Tab name', old)
    if (title !== null) useBrowser.setState({ tabs: s.tabs.map((t) => (t.id === id ? { ...t, title } : t)) })
  }
  return (
    <header className="border-b border-line bg-panel">
      <div className="flex items-center gap-1 px-2 pt-2">
        <div role="tablist" className="flex min-w-0 flex-1 gap-1 overflow-x-auto">
          {s.tabs.map((t) => (
            <div key={t.id} className={`flex w-40 shrink-0 items-center rounded-t-lg ${t.id === s.activeId ? 'bg-bg' : 'text-muted'}`}>
              <button role="tab" aria-selected={t.id === s.activeId} className="min-w-0 flex-1 truncate px-3 py-2 text-left text-sm"
                onClick={() => useBrowser.setState({ activeId: t.id })} onDoubleClick={() => rename(t.id, label(t))}>{label(t)}</button>
              <button aria-label={`Close ${label(t)}`} className="p-2" onClick={() => s.close(t.id)}><X size={14} /></button>
            </div>
          ))}
        </div>
        <IconButton label="New tab" onClick={() => s.open()}><Plus size={18} /></IconButton>
        <IconButton label="Duplicate tab" onClick={s.duplicate}><Copy size={16} /></IconButton>
        <IconButton label="Close other tabs" onClick={s.closeOthers} disabled={s.tabs.length < 2}><ListX size={18} /></IconButton>
      </div>
      <nav className="flex flex-wrap items-center gap-1 bg-bg p-2">
        <IconButton label="Back" onClick={s.back} disabled={tab.index === 0}><ArrowLeft size={18} /></IconButton>
        <IconButton label="Forward" onClick={s.forward} disabled={tab.index >= tab.history.length - 1}><ArrowRight size={18} /></IconButton>
        <IconButton label="Reload" onClick={s.refresh} disabled={!url}><RotateCw size={16} /></IconButton>
        <IconButton label="Home" onClick={() => s.visit(s.settings.home)}><Home size={18} /></IconButton>
        <AddressForm id="address" url={url} className="order-first w-full sm:order-none sm:w-auto sm:flex-1" />
        <IconButton label="Bookmark" onClick={() => s.toggleBookmark(url)} disabled={!url}>
          <Star size={18} className={s.bookmarks.some((b) => b.url === url) ? 'fill-accent text-accent' : ''} /></IconButton>
        <IconButton label="Fullscreen" onClick={fullscreen}><Maximize size={16} /></IconButton>
        <IconButton label="Settings" onClick={onSettings}><Settings size={18} /></IconButton>
      </nav>
    </header>
  )
}
