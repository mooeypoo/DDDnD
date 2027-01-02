import { expect, test, type Page } from '@playwright/test'
import { watchCookies } from './cookies'
import { visit } from './site'

/** A word that must never reach Plausible, wherever an author puts it. */
const SECRET = 'canary-7f3a'

/** A whole pack that's ready to export, as quickly as possible: a copy of the example. */
async function copyTheExample(page: Page) {
  await page.getByLabel('What will you call it?').fill(SECRET)
  await page.getByLabel('In a sentence, for players (optional)').fill(`About ${SECRET}`)
  await page.getByRole('button', { name: 'Make my copy' }).click()
  await expect(page).toHaveURL(/#\/draft\//)
}

test('from the welcome page to an exported pack: the right steps, and never what the author wrote', async ({ page }) => {
  const { sent, raw, errors, elsewhere, of, props, open } = await visit(page, { app: 'studio' })
  await open(`/?email=${SECRET}`, `https://moriel.tech/projects?x=${SECRET}`)
  await expect.poll(() => of('pageview')).toMatchObject([{ u: 'https://studio.dddnd.app/', d: 'dddnd.app', r: 'https://moriel.tech/' }])
  await page.getByRole('link', { name: 'Look inside' }).first().click()
  await expect.poll(() => of('pageview').at(-1)!.u).toMatch(/^https:\/\/studio\.dddnd\.app\/example\/(gilded_ledger|sre_on_call)$/)

  await page.evaluate(() => { location.hash = '#/new-from-example' })
  await copyTheExample(page)
  await expect.poll(() => props('Pack Started')).toEqual([{ kind: 'new_topic', how: 'example' }])
  await expect.poll(() => of('pageview').at(-1)!.u).toBe('https://studio.dddnd.app/draft')

  // A pack needs its author's name before it can be exported. It's in the file, and nowhere else.
  await page.getByRole('button', { name: 'Pack details', exact: true }).click()
  await page.getByLabel('Your name, as the author').fill(SECRET)
  await page.getByRole('button', { name: 'Export pack' }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: /^Download version/ }).click()
  await download
  await expect.poll(() => props('Pack Exported')).toEqual([{ format: 'pack_file' }])

  // Coming back to a pack isn't starting one.
  await page.reload()
  await expect.poll(() => of('pageview').length).toBe(5)
  expect(props('Pack Started')).toHaveLength(1)

  expect(raw.join('\n')).not.toContain(SECRET)
  expect(raw.join('\n')).not.toMatch(/"cookie"/i)
  expect(sent.every(({ u }) => !/[?#]|draft\//.test(u))).toBe(true)
  expect(elsewhere, 'requests to other sites, like fonts').toEqual([])
  expect(errors).toEqual([])
})

test('the privacy page, previews and ordinary builds send nothing', async ({ page, context }) => {
  const live = await visit(page, { app: 'studio' })
  await live.open('/#/privacy')
  await expect(page.getByText('I use Plausible to count visits')).toBeVisible()
  await page.waitForTimeout(500)

  const second = await context.newPage()
  await context.unrouteAll()
  const preview = await visit(second, { app: 'studio', host: 'deploy-preview-1--dddnd-studio.netlify.app' })
  await preview.open('/')
  await second.waitForTimeout(500)
  await context.unrouteAll()
  const off = await visit(second, { app: 'studio', counted: false })
  await off.open('/')
  await second.getByRole('link', { name: 'What the Studio knows about you' }).click()
  await expect(second.getByText('I don\'t count visits right now.')).toBeVisible()
  await second.waitForTimeout(500)
  expect([...live.sent, ...preview.sent, ...off.sent]).toEqual([])
  expect([...live.elsewhere, ...preview.elsewhere, ...off.elsewhere]).toEqual([])
})

test('the Studio works the same when Plausible is blocked, serves its own fonts, and uses no cookies', async ({ page }) => {
  const { errors, open } = await visit(page, { app: 'studio', blocked: true })
  const found = await watchCookies(page)
  await open('/#/new-from-example')
  await copyTheExample(page)
  await page.reload()
  await expect(page).toHaveTitle(/Pack Studio/)
  await expect(page.locator('#app')).toContainText(SECRET)
  const fonts = await page.evaluate(async () => {
    await Promise.all(['Cinzel', 'Inter', 'JetBrains Mono'].map((name) => document.fonts.load(`1rem "${name}"`)))
    return [...document.fonts].filter(({ status }) => status === 'loaded').map(({ family }) => family.replaceAll('"', ''))
  })
  expect([...new Set(fonts)].sort()).toEqual(['Cinzel', 'Inter', 'JetBrains Mono'])
  expect(await found()).toEqual([])
  expect(errors).toEqual([])
})
