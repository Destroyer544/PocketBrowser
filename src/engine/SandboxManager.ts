// Security: never add allow-same-origin. With allow-scripts, a same-origin frame could remove its own sandbox.
export const SANDBOX = 'allow-scripts allow-forms'

// A page cannot detect that a site refused framing, so this only covers well-known cases.
const REFUSES = ['google.com', 'duckduckgo.com', 'github.com', 'youtube.com', 'facebook.com', 'instagram.com', 'x.com', 'reddit.com', 'linkedin.com', 'amazon.com']

export function blockReason(url: string, appProtocol: string): string | null {
  const { protocol, hostname } = new URL(url)
  if (protocol === 'http:' && appProtocol === 'https:') return 'Browsers block HTTP pages inside an HTTPS app.'
  if (REFUSES.some((d) => hostname === d || hostname.endsWith('.' + d))) return `${hostname} does not allow other sites to embed it.`
  return null
}
export const openExternal = (url: string) => { window.open(url, '_blank', 'noopener,noreferrer') }
