import type { Page } from '@playwright/test'

/** Notices every attempt to use a cookie, even one that failed or was deleted right away. */
export async function watchCookies(page: Page) {
  const attempts: string[] = []
  await page.exposeFunction('reportCookie', (how: string) => { attempts.push(how) })
  await page.addInitScript(() => {
    const report = (window as any).reportCookie
    const real = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie')!
    Object.defineProperty(document, 'cookie', {
      get() { report('read'); return real.get!.call(document) },
      set(value) { report('write'); real.set!.call(document, value) },
    })
    const store = (window as any).cookieStore
    for (const name of ['get', 'getAll', 'set', 'delete']) if (store) store[name] = () => { report(`cookieStore.${name}`); return Promise.resolve(null) }
  })
  page.on('response', async (response) => {
    for (const { name } of await response.headersArray().catch(() => [])) if (name.toLowerCase() === 'set-cookie') attempts.push('set-cookie')
  })
  return async () => [...attempts, ...(await page.context().cookies()).map(({ name }) => `kept: ${name}`)]
}
