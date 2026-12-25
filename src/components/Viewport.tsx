import { useEffect, useState } from 'react'
import { currentUrl, type Tab } from '../engine/NavigationEngine'
import { ENGINES, type Engine } from '../engine/URLResolver'
import { SANDBOX, blockReason, openExternal } from '../engine/SandboxManager'
import { useBrowser } from '../stores/useBrowser'
import { AddressForm } from './ui'

function StartPage() {
  const { bookmarks, history, settings, visit } = useBrowser()
  const [now, setNow] = useState(new Date())
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 10000); return () => clearInterval(t) }, [])
  const recent = [...new Set(history.map((h) => h.url))].slice(0, 5)
  const links = bookmarks.length ? bookmarks : [{ title: 'Wikipedia', url: 'https://en.wikipedia.org/' }, { title: 'Example', url: 'https://example.com/' }]
  return (
    <main className="h-full overflow-auto px-5 py-[8vh]">
      <div className="mx-auto max-w-xl">
        <p className="text-5xl font-light tabular-nums">{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
        <p className="mb-8 text-muted">{now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1 className="mb-3 text-xl font-semibold">PocketBrowser</h1>
        <AddressForm id="start-search" />
        <label className="mt-2 block text-sm text-muted">Search with{' '}
          <select className="field" value={settings.engine} onChange={(e) => useBrowser.setState({ settings: { ...settings, engine: e.target.value as Engine } })}>
            {Object.keys(ENGINES).map((k) => <option key={k}>{k}</option>)}
          </select>
        </label>
        <div className="mt-8 flex flex-wrap gap-2">
          {links.map((b) => <button key={b.url} className="field rounded-xl px-4" onClick={() => visit(b.url)}>{b.title}</button>)}
        </div>
        {recent.length > 0 && <><h2 className="mb-2 mt-8 text-sm text-muted">Recently visited</h2>
          {recent.map((u) => <button key={u} className="block w-full truncate border-b border-line py-3 text-left" onClick={() => visit(u)}>{u}</button>)}</>}
      </div>
    </main>
  )
}

function Frame({ tab, active }: { tab: Tab; active: boolean }) {
  const refresh = useBrowser((s) => s.refresh)
  const url = currentUrl(tab)
  const key = `${tab.nonce} ${url}`
  const [seen, setSeen] = useState(active)
  const [loaded, setLoaded] = useState('')
  useEffect(() => { if (active) setSeen(true) }, [active])
  if (!seen && !active) return null
  const reason = blockReason(url, location.protocol)
  const actions = (
    <div className="flex flex-wrap justify-center gap-2">
      <button className="field rounded-lg px-3" onClick={() => openExternal(url)}>Open in new tab</button>
      <button className="field rounded-lg px-3" onClick={refresh}>Retry</button>
      <button className="field rounded-lg px-3" onClick={() => document.getElementById('address')?.focus()}>Edit address</button>
    </div>
  )
  return (
    <div className={active ? 'flex h-full flex-col' : 'hidden'}>
      {reason ? (
        <div className="m-auto max-w-md p-6 text-center">
          <h2 className="mb-2 text-xl font-semibold">This page can’t be shown here</h2>
          <p className="mb-5 text-muted">{reason}</p>{actions}
        </div>
      ) : (
        <>
          {loaded !== key && <div role="status" aria-label="Loading" className="h-0.5 animate-pulse bg-accent" />}
          <iframe key={key} src={url} title={url} sandbox={SANDBOX} referrerPolicy="no-referrer" allow=""
            onLoad={() => setLoaded(key)} className="min-h-0 w-full flex-1 border-0 bg-white" />
          <footer className="flex flex-wrap items-center justify-center gap-2 border-t border-line p-1 text-sm">
            <span className="text-muted">Blank or broken? The site may restrict embedding.</span>{actions}
          </footer>
        </>
      )}
    </div>
  )
}

export function Viewport() {
  const { tabs, activeId } = useBrowser()
  return <div className="min-h-0 flex-1">{tabs.map((t) =>
    currentUrl(t) ? <Frame key={t.id} tab={t} active={t.id === activeId} /> : t.id === activeId && <StartPage key={t.id} />)}</div>
}
