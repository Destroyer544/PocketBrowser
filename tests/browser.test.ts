import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { resolveInput } from '../src/engine/URLResolver'
import { currentUrl, go, navigate, newTab } from '../src/engine/NavigationEngine'
import { SANDBOX, blockReason } from '../src/engine/SandboxManager'
import { idbStorage } from '../src/storage/idb'
import { useBrowser } from '../src/stores/useBrowser'

const url = (input: string) => { const r = resolveInput(input, 'wikipedia'); return r.ok ? r.url : null }

describe('URL resolution', () => {
  it('accepts addresses and searches', () => {
    expect(url('example.com')).toBe('https://example.com/')
    expect(url('localhost:3000')).toBe('https://localhost:3000/')
    expect(url('two words')).toContain('search=two%20words')
  })
  it.each(['javascript:alert(1)', 'JavaScript: x', 'data:text/html,a', 'file:///etc', 'ftp://a.com', 'https://u:p@a.com'])('rejects %s', (i) => expect(url(i)).toBeNull())
})
describe('engine', () => {
  it('keeps per-tab history', () => {
    const t = navigate(navigate(newTab(), 'https://a.com/'), 'https://b.com/')
    expect(currentUrl(go(t, -1))).toBe('https://a.com/')
    expect(navigate(go(t, -1), 'https://c.com/').history).toEqual(['', 'https://a.com/', 'https://c.com/'])
  })
  it('keeps the sandbox strict', () => {
    expect(SANDBOX).toBe('allow-scripts allow-forms')
    expect(blockReason('http://a.com', 'https:')).toBeTruthy()
    expect(blockReason('https://www.google.com', 'https:')).toBeTruthy()
    expect(blockReason('https://notgoogle.com', 'https:')).toBeNull()
  })
})
describe('store and storage', () => {
  it('writes and reads IndexedDB', async () => {
    await idbStorage.setItem('k', 'v')
    expect(await idbStorage.getItem('k')).toBe('v')
  })
  it('creates, closes and bookmarks', () => {
    const s = useBrowser.getState()
    s.open('https://a.com/')
    expect(useBrowser.getState().tabs).toHaveLength(2)
    s.close(useBrowser.getState().activeId)
    expect(useBrowser.getState().tabs).toHaveLength(1)
    s.toggleBookmark('https://a.com/')
    expect(useBrowser.getState().bookmarks[0]?.title).toBe('a.com')
  })
})

import { parseWorkerUrl } from '../src/engine/RemoteEngine'
describe('Worker address', () => {
  it('requires HTTPS', () => {
    expect(parseWorkerUrl('me.workers.dev')).toBe('https://me.workers.dev/')
    expect(parseWorkerUrl('http://me.workers.dev')).toBeNull()
    expect(parseWorkerUrl('javascript:alert(1)')).toBeNull()
  })
})
