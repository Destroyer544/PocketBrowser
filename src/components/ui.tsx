import { useState, type ReactNode } from 'react'
import { useBrowser } from '../stores/useBrowser'

export function IconButton({ label, children, onClick, disabled }: { label: string; children: ReactNode; onClick: () => void; disabled?: boolean }) {
  return <button type="button" title={label} aria-label={label} disabled={disabled} onClick={onClick}
    className="grid h-11 w-11 shrink-0 place-items-center rounded-lg hover:bg-line disabled:opacity-30 sm:h-9 sm:w-9">{children}</button>
}
export function AddressForm({ url = '', id, className = '' }: { url?: string; id: string; className?: string }) {
  const submit = useBrowser((s) => s.submit)
  const [error, setError] = useState<string | null>(null)
  return (
    <form className={className} onSubmit={(e) => { e.preventDefault(); setError(submit(String(new FormData(e.currentTarget).get('q')))) }}>
      <input key={url} id={id} name="q" defaultValue={url} aria-label="Search or enter address" placeholder="Search or enter address"
        autoComplete="off" spellCheck={false} onFocus={(e) => e.target.select()} className="field w-full rounded-full px-4" />
      {error && <p role="alert" className="px-4 pt-1 text-sm text-red-400">{error}</p>}
    </form>
  )
}
