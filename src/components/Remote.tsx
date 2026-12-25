import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, ExternalLink, LogOut, Maximize, RotateCw, Settings } from 'lucide-react'
import { REMOTE_SANDBOX, callWorker, type Session } from '../engine/RemoteEngine'
import { openExternal } from '../engine/SandboxManager'
import { ENGINES, resolveInput } from '../engine/URLResolver'
import { useBrowser } from '../stores/useBrowser'
import { IconButton } from './ui'

const KEY = 'pocketbrowser-password'
const savedPassword = () => { try { return localStorage.getItem(KEY) ?? '' } catch { return '' } }

export function Remote({ onSettings, onError }: { onSettings: () => void; onError: (m: string) => void }) {
  const settings = useBrowser((s) => s.settings)
  const [password, setPassword] = useState(savedPassword)
  const [remember, setRemember] = useState(() => savedPassword() !== '')
  const [session, setSession] = useState<Session | null>(null)
  const [busy, setBusy] = useState(false)
  const [seconds, setSeconds] = useState(0)
  // Search engines work here, so the frame-friendly default is replaced.
  const engine = settings.engine === 'wikipedia' ? 'duckduckgo' : settings.engine

  useEffect(() => {
    setSeconds(0)
    if (!session) return
    const started = Date.now()
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000)
    return () => clearInterval(timer)
  }, [session])

  const send = async (action: string, url?: string) => {
    setBusy(true)
    onError('')
    try {
      const data = await callWorker(settings.remote, password, { action, id: session?.id, url })
      if (action !== 'start') return
      setSession(data)
      // Stored on this device only when the user asks for it.
      try {
        if (remember) localStorage.setItem(KEY, password)
        else localStorage.removeItem(KEY)
      } catch {
        onError('This browser could not save the password.')
      }
    } catch (e) {
      onError((e as Error).message)
    } finally {
      if (action === 'stop') setSession(null)
      setBusy(false)
    }
  }
  const go = (input: string) => {
    const r = resolveInput(input, engine)
    if (r.ok) void send('go', r.url)
    else onError(r.error)
  }
  const leave = async () => {
    if (session) await send('stop')
    useBrowser.setState({ settings: { ...settings, remote: '' } })
  }
  const fullscreen = () =>
    (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())
      .catch(() => onError('Fullscreen is not available.'))

  if (!session) return (
    <main className="flex min-h-0 flex-1 flex-col overflow-auto">
      <div className="flex justify-end p-2">
        <IconButton label="Settings" onClick={onSettings}><Settings size={18} /></IconButton>
        <IconButton label="Back to frame mode" onClick={leave}><LogOut size={16} /></IconButton>
      </div>
      <div className="m-auto w-full max-w-md px-6 pb-16 text-center">
        <h1 className="text-4xl font-semibold tracking-tight">A browser that stays off your device</h1>
        <p className="mt-3 text-muted">Websites run in a disposable Chrome in the cloud. You only see its screen.</p>
        <form className="mt-8 space-y-3" onSubmit={(e) => { e.preventDefault(); void send('start', new URL(ENGINES[engine]).origin) }}>
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" aria-label="Password" className="field w-full rounded-xl text-center" />
          <label className="flex justify-center gap-2 text-sm text-muted"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />Remember on this device</label>
          <button disabled={busy} className="w-full rounded-xl bg-accent py-3 text-lg font-semibold text-bg disabled:opacity-60">{busy ? 'Starting your browser…' : 'Start session'}</button>
        </form>
        <p className="mt-6 text-sm text-muted">Nothing to install · Deleted when you end the session · About 10 free minutes a day</p>
      </div>
    </main>
  )
  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <header className="flex flex-wrap items-center gap-1 border-b border-line bg-panel p-1">
        <IconButton label="Back" disabled={busy} onClick={() => send('back')}><ArrowLeft size={18} /></IconButton>
        <IconButton label="Forward" disabled={busy} onClick={() => send('forward')}><ArrowRight size={18} /></IconButton>
        <IconButton label="Reload" disabled={busy} onClick={() => send('reload')}><RotateCw size={16} /></IconButton>
        <form className="order-first w-full sm:order-none sm:w-auto sm:flex-1" onSubmit={(e) => { e.preventDefault(); go(String(new FormData(e.currentTarget).get('q'))) }}>
          <input name="q" aria-label="Search or enter address" placeholder="Search or enter address" className="field w-full rounded-full px-4" />
        </form>
        <span className="px-2 text-sm tabular-nums text-muted" title="Session time">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</span>
        <IconButton label="Fullscreen" onClick={fullscreen}><Maximize size={16} /></IconButton>
        <IconButton label="Open view in new tab" onClick={() => openExternal(session.view)}><ExternalLink size={16} /></IconButton>
        <button disabled={busy} onClick={() => send('stop')} className="min-h-10 rounded-lg bg-red-700 px-3 text-sm font-semibold text-white">End session</button>
      </header>
      <iframe src={session.view} title="Isolated browser" sandbox={REMOTE_SANDBOX} allow="clipboard-read; clipboard-write; fullscreen" referrerPolicy="no-referrer" className="min-h-0 w-full flex-1 border-0" />
    </main>
  )
}
