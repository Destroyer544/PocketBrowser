import { useEffect, useState } from 'react'
import { Chrome } from '../components/Chrome'
import { Remote } from '../components/Remote'
import { Panel } from '../components/Panel'
import { Viewport } from '../components/Viewport'
import { useBrowser } from '../stores/useBrowser'

export function App() {
  const ready = useBrowser((s) => s.ready)
  const theme = useBrowser((s) => s.settings.theme)
  const remote = useBrowser((s) => s.settings.remote)
  const [panel, setPanel] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: light)')
    const apply = () => { document.documentElement.dataset.theme = theme === 'system' ? (media.matches ? 'light' : 'dark') : theme }
    apply()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [theme])
  useEffect(() => {
    const failed = () => setError('Your data could not be saved or loaded on this device.')
    addEventListener('storage-error', failed)
    // Keyboard shortcuts only fire while the app, not an embedded page, has focus.
    const keys = (e: KeyboardEvent) => {
      if (!e.altKey) return
      const s = useBrowser.getState()
      const action = { KeyT: () => s.open(), KeyW: () => s.close(s.activeId), KeyL: () => document.getElementById('address')?.focus(), ArrowLeft: s.back, ArrowRight: s.forward }[e.code]
      if (action) { e.preventDefault(); action() }
    }
    addEventListener('keydown', keys)
    return () => { removeEventListener('storage-error', failed); removeEventListener('keydown', keys) }
  }, [])
  if (!ready) return <p className="p-6" role="status">Loading your tabs…</p>
  return (
    <div className="flex h-dvh flex-col">
      {!remote && <Chrome onSettings={() => setPanel(true)} onError={setError} />}
      {error && <button role="alert" className="bg-red-900 p-2 text-sm text-white" onClick={() => setError('')}>{error} Dismiss</button>}
      {remote ? <Remote onSettings={() => setPanel(true)} onError={setError} /> : <Viewport />}
      {panel && <Panel onClose={() => setPanel(false)} />}
    </div>
  )
}
