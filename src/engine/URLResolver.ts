export const ENGINES = {
  wikipedia: 'https://en.wikipedia.org/w/index.php?search=',
  duckduckgo: 'https://duckduckgo.com/?q=',
  google: 'https://www.google.com/search?q=',
  bing: 'https://www.bing.com/search?q=',
}
export type Engine = keyof typeof ENGINES
export type Resolved = { ok: true; url: string } | { ok: false; error: string }

export function resolveInput(input: string, engine: Engine): Resolved {
  const text = input.trim()
  const fail = (error: string): Resolved => ({ ok: false, error })
  if (!text) return fail('Enter a web address or search terms.')
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(text)?.[1]?.toLowerCase()
  const hostPort = /^[^\s/:]+:\d+([/?#]|$)/.test(text)
  const web = scheme === 'http' || scheme === 'https'
  // Security: only http(s) may ever reach an iframe or a new window.
  if (/^(javascript|data|file|vbscript|blob|about):/i.test(text) || (scheme && !web && !hostPort && !/\s/.test(text)))
    return fail('Only http and https addresses are supported.')
  const looksLikeHost = /^(([\p{L}\d-]+\.)+\p{L}{2,}|localhost)(:\d+)?([/?#]\S*)?$/iu.test(text)
  if (!web && !looksLikeHost) return { ok: true, url: ENGINES[engine] + encodeURIComponent(text) }
  try {
    const url = new URL(web ? text : `https://${text}`)
    if (url.username || url.password) return fail('Addresses containing credentials are not allowed.')
    return { ok: true, url: url.href }
  } catch {
    return fail('That address is not valid.')
  }
}
