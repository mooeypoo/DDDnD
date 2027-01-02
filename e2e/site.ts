import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import type { Page } from '@playwright/test'

/** The two apps, and the real security policy of each, so a forgotten address fails here and not in production. */
const APPS = { game: { host: 'dddnd.app', settings: 'netlify.toml' }, studio: { host: 'studio.dddnd.app', settings: 'studio/netlify.toml' } }
export type AppName = keyof typeof APPS
const policyOf = (app: AppName): string => /Content-Security-Policy = "([^"]+)"/.exec(readFileSync(APPS[app].settings, 'utf8'))![1]

export const folderOf = (counted: boolean, app: AppName = 'game'): string => resolve(`node_modules/.cache/dddnd-e2e/${app}-${counted ? 'counted' : 'ordinary'}`)

const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' }

export interface Sent { n: string; u: string; d: string; r?: string | null; p?: Record<string, string> }

/** Opens the built game, or the Studio, under its real address, without the internet. Collects what would go to Plausible and elsewhere. */
export async function visit(page: Page, { app = 'game' as AppName, counted = true, host = APPS[app].host, blocked = false } = {}) {
  const folder = folderOf(counted, app)
  const policy = policyOf(app)
  const sent: Sent[] = []
  const raw: string[] = []
  const elsewhere: string[] = []
  const errors: string[] = []
  page.on('pageerror', ({ message }) => errors.push(message))
  page.on('console', (message) => { if (/Content Security Policy/.test(message.text())) errors.push(message.text()) })
  // Plausible ignores automated browsers, unless this is set. The briefing would cover the table.
  await page.addInitScript(() => {
    Object.assign(window, { __plausible: true })
    localStorage.setItem('dddnd:briefing-dismissed', '1')
  })
  await page.context().route(/^https:/, async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.hostname === 'plausible.io') {
      raw.push(JSON.stringify(await request.allHeaders()) + request.postData())
      sent.push(request.postDataJSON() as Sent)
      return blocked ? route.abort() : route.fulfill({ status: 202, body: 'ok' })
    }
    if (url.hostname !== host) {
      elsewhere.push(url.href)
      return route.fulfill({ contentType: 'text/html', body: 'elsewhere' })
    }
    const file = join(folder, decodeURIComponent(url.pathname))
    const found = existsSync(file) && statSync(file).isFile() ? file : join(folder, 'index.html')
    return route.fulfill({ contentType: TYPES[extname(found)] ?? 'application/octet-stream', headers: { 'content-security-policy': policy }, body: readFileSync(found) })
  })
  return {
    sent, raw, elsewhere, errors,
    of: (name: string) => sent.filter(({ n }) => n === name),
    props: (name: string) => sent.filter(({ n }) => n === name).map(({ p }) => p),
    open: (path: string, referer?: string) => page.goto(`https://${host}${path}`, { referer }),
  }
}
