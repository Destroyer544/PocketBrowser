// The live view needs its own origin. That is safe because it is never the app's origin.
export const REMOTE_SANDBOX = 'allow-scripts allow-same-origin allow-forms'
export interface Session { id: string; view: string }

export function parseWorkerUrl(input: string): string | null {
  try {
    const u = new URL(input.includes('://') ? input : `https://${input}`)
    return u.protocol === 'https:' && !u.username && !u.password ? u.href : null
  } catch {
    return null
  }
}
export async function callWorker(address: string, password: string, body: { action: string; id?: string; url?: string }): Promise<Session> {
  const url = parseWorkerUrl(address)
  if (!url) throw new Error('The Worker address must be an https URL. Change it in Settings.')
  const res = await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${password}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`)
  return data
}
