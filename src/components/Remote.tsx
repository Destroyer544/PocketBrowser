import { useState } from 'react'
import { ArrowLeft, ArrowRight, ExternalLink, LogOut, Power, RotateCw, Settings } from 'lucide-react'
import { REMOTE_SANDBOX, callWorker, type Session } from '../engine/RemoteEngine'
import { openExternal } from '../engine/SandboxManager'
import { resolveInput } from '../engine/URLResolver'
import { useBrowser } from '../stores/useBrowser'
import { IconButton } from './ui'

export function Remote({ onSettings, onError }: { onSettings: () => void; onError: (m: string) => void }) {
  const settings = useBrowser((s) => s.settings)
  // Kept in memory only: the password is never written to storage.
  const [password, setPassword] = useState('')
  const [session, setSession] = useState<Session | null>(null)
  const [busy, setBusy] = useState(false)

  const send = async (action: string, url?: string) => {
    setBusy(true)
    onError('')
    try {
      const data = await callWorker(settings.remote, password, { action, id: session?.id, url })
      if (action === 'start') setSession(data)
    } catch (e) {
      onError((e as Error).message)
    } finally {
      if (action === 'stop') setSession(null)
      setBusy(false)
    }
  }
  const go = (input: string) => {
    // Search engines work here, so the frame-friendly default is replaced.
    const r = resolveInput(input, settings.engine === 'wikipedia' ? 'duckduckgo' : settings.engine)
    if (r.ok) void send('go', r.url)
    else onError(r.error)
  }
  const leave = async () => {
    if (session) await send('stop')
    useBrowser.setState({ settings: { ...settings, remote: '' } })
  }
  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <header className="flex flex-wrap items-center gap-1 border-b border-line bg-panel p-1">
        {session && <>
          <IconButton label="Back" disabled={busy} onClick={() => send('back')}><ArrowLeft size={18} /></IconButton>
          <IconButton label="Forward" disabled={busy} onClick={() => send('forward')}><ArrowRight size={18} /></IconButton>
          <IconButton label="Reload" disabled={busy} onClick={() => send('reload')}><RotateCw size={16} /></IconButton>
        </>}
        <form className="order-first w-full sm:order-none sm:w-auto sm:flex-1" onSubmit={(e) => { e.preventDefault(); go(String(new FormData(e.currentTarget).get('q'))) }}>
          <input name="q" aria-label="Search or enter address" placeholder={session ? 'Search or enter address' : 'Isolated browser'} disabled={!session} className="field w-full rounded-full px-4" />
        </form>
        {session && <>
          <IconButton label="Open view in new tab" onClick={() => openExternal(session.view)}><ExternalLink size={16} /></IconButton>
          <IconButton label="End session" disabled={busy} onClick={() => send('stop')}><Power size={16} /></IconButton>
        </>}
        <IconButton label="Settings" onClick={onSettings}><Settings size={18} /></IconButton>
        <IconButton label="Back to frame mode" disabled={busy} onClick={leave}><LogOut size={16} /></IconButton>
      </header>
      {session ? (
        <iframe src={session.view} title="Isolated browser" sandbox={REMOTE_SANDBOX} referrerPolicy="no-referrer" className="min-h-0 w-full flex-1 border-0" />
      ) : (
        <form className="m-auto w-full max-w-sm space-y-3 p-6" onSubmit={(e) => { e.preventDefault(); void send('start') }}>
          <h1 className="text-xl font-semibold">Start an isolated session</h1>
          <p className="text-sm text-muted">A Chrome runs on Cloudflare. End the session when you finish to save your daily time.</p>
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Worker password" aria-label="Worker password" className="field w-full rounded-lg" />
          <button disabled={busy} className="field w-full rounded-lg">{busy ? 'Starting…' : 'Start browser'}</button>
        </form>
      )}
    </main>
  )
}
