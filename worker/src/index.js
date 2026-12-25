import puppeteer from '@cloudflare/puppeteer'

// Any origin may call: access is protected by the bearer password, and no cookies are used.
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'POST' }
const reply = (body, status = 200) => Response.json(body, { status, headers: cors })
const same = (a, b) => {
  const e = new TextEncoder(), x = e.encode(a), y = e.encode(b)
  return x.length === y.length && crypto.subtle.timingSafeEqual(x, y)
}
const isWeb = (u) => { try { return ['http:', 'https:'].includes(new URL(u).protocol) } catch { return false } }

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors })
    if (request.method !== 'POST') return reply({ error: 'PocketBrowser Worker is running.' }, 405)
    if (!env.PASSWORD || !same(request.headers.get('Authorization') ?? '', `Bearer ${env.PASSWORD}`)) return reply({ error: 'Wrong password' }, 401)
    let browser, action
    try {
      const body = await request.json()
      action = body.action
      if (body.url !== undefined && !isWeb(body.url)) return reply({ error: 'Only http and https addresses are allowed' }, 400)
      browser = action === 'start' ? await puppeteer.launch(env.BROWSER, { keep_alive: 600000 }) : await puppeteer.connect(env.BROWSER, body.id)
      if (action === 'stop') { await browser.close(); browser = undefined; return reply({}) }
      const page = (await browser.pages())[0] ?? (await browser.newPage())
      // Open a first page so the session does not start blank; a slow page must not kill it.
      if (action === 'start' && body.url) await page.goto(body.url, { waitUntil: 'domcontentloaded' }).catch((e) => console.error(e))
      if (action === 'go') await page.goto(body.url, { waitUntil: 'domcontentloaded' })
      if (action === 'back') await page.goBack()
      if (action === 'forward') await page.goForward()
      if (action === 'reload') await page.reload()
      if (action !== 'start') return reply({})
      const cdp = await page.createCDPSession()
      const live = await cdp.send('Cloudflare.getLiveView', { mode: 'full', expiresInMs: 3600000 })
      return reply({ id: browser.sessionId(), view: live.devtoolsFrontendUrl })
    } catch (error) {
      console.error(error)
      // A failed start must not keep using the daily allowance.
      if (action === 'start') { await browser?.close(); browser = undefined }
      return reply({ error: String(error.message ?? error) }, 502)
    } finally {
      browser?.disconnect()
    }
  },
}
