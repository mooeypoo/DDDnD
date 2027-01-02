import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { expect, test, type Page } from '@playwright/test'
import { watchCookies } from './cookies'
import { visit } from './site'

/** A word that must never reach Plausible, wherever a player puts it. */
const SECRET = 'canary-7f3a'

/** The game's own store, to get through a run quickly. The theater around each turn isn't what's tested here. */
const playTurns = (page: Page, turns: number) => page.evaluate(async (turns) => {
  const store = (document.querySelector('#app') as any).__vue_app__.config.globalProperties.$pinia._s.get('game')
  for (let i = 0; i < turns && !store.isRunComplete; i++) {
    const card = store.turnBriefing.hand_action_summaries.find((c: { is_playable: boolean }) => c.is_playable)
    if (card) await store.play_turn(card.card_id)
    else await store.consult_archives([store.turnBriefing.hand_action_summaries[0].card_id])
  }
  return store.isRunComplete as boolean
}, turns)

async function sitDown(page: Page) {
  await page.getByRole('button', { name: 'Enter the chamber' }).click()
  await page.getByRole('tab', { name: 'Adventures' }).click()
  await page.locator('.table-quest').first().click()
  await page.locator('.class-seat').first().click()
  await page.getByPlaceholder('optional').fill(SECRET)
  await page.getByRole('button', { name: 'Join this adventure' }).click()
  await expect(page).toHaveURL(/\/game$/)
}

test('a whole game: the right steps, once each, and never what the player typed', async ({ page, context }) => {
  const { sent, raw, errors, of, props, open } = await visit(page)
  await open(`/?email=${SECRET}#${SECRET}`, `https://moriel.tech/projects?x=${SECRET}`)
  await expect.poll(() => of('pageview')).toMatchObject([{ u: 'https://dddnd.app/', d: 'dddnd.app', r: 'https://moriel.tech/' }])
  await sitDown(page)
  await expect.poll(() => of('pageview').map(({ u }) => u)).toEqual(['https://dddnd.app/', 'https://dddnd.app/play', 'https://dddnd.app/game'])
  await expect.poll(() => props('Game Started')).toEqual([{ scenario: expect.any(String), start: 'new' }])
  const scenario = props('Game Started')[0]!.scenario

  await playTurns(page, 1)
  await expect.poll(() => props('First Turn Completed')).toEqual([{ scenario }])
  // Closing the page and coming back continues the saved game. It isn't a new one.
  await page.reload()
  await expect.poll(() => of('pageview').length).toBe(4)
  expect(await playTurns(page, 20)).toBe(true)
  await expect.poll(() => props('Game Completed')).toEqual([{ scenario, ending: expect.any(String) }])
  expect(props('Midpoint Reached')).toEqual([{ scenario }])
  expect(props('First Turn Completed')).toHaveLength(1)
  expect(props('Game Started')).toHaveLength(1)

  await page.evaluate(() => (document.querySelector('#app') as any).__vue_app__.config.globalProperties.$router.push('/end'))
  const card = page.getByRole('link', { name: 'See what else I make' })
  // Again and again, because the router scrolls a new page to its top, which can undo the first time.
  await expect.poll(async () => {
    await card.evaluate((link) => link.scrollIntoView({ block: 'end', behavior: 'instant' }))
    return props('Brand Link Visible')
  }).toEqual([{ place: 'results' }])
  await page.locator('.site-footer').scrollIntoViewIfNeeded()
  await expect.poll(() => props('Brand Link Visible')).toEqual([{ place: 'results' }, { place: 'footer' }])
  const [opened] = await Promise.all([context.waitForEvent('page'), card.click()])
  await expect.poll(() => props('Brand Link Clicked')).toEqual([{ place: 'results' }])
  expect(await opened.evaluate(() => document.referrer)).toBe('https://dddnd.app/')

  expect(raw.join('\n')).not.toContain(SECRET)
  expect(raw.join('\n')).not.toMatch(/"cookie"/i)
  expect(sent.every(({ u }) => !/[?#]/.test(u))).toBe(true)
  expect(errors).toEqual([])
})

test('a game with a community pack: only that it started, never which pack', async ({ page }) => {
  const { raw, errors, elsewhere, of, props, open } = await visit(page)
  await open('/community')
  await page.getByRole('button', { name: 'Import a pack' }).click()
  const pack = readFileSync('studio/examples/sre_on_call-v1.0.0.dddnd-pack.json', 'utf8').replaceAll('The Pager Storm', `The ${SECRET}`)
  await page.locator('input[type=file]').setInputFiles({ name: `${SECRET}.dddnd-pack.json`, mimeType: 'application/json', buffer: Buffer.from(pack) })
  await page.getByRole('button', { name: 'Import this pack' }).click()
  await page.getByRole('link', { name: 'Open', exact: true }).click()
  await page.locator('.table-quest').first().click()
  await page.locator('.class-seat').first().click()
  await page.getByRole('button', { name: 'Join this adventure' }).click()
  await expect(page).toHaveURL(/\/game$/)
  await expect.poll(() => of('Community Game Started')).toMatchObject([{ u: 'https://dddnd.app/community', p: { pack: 'other' } }])
  await expect.poll(() => of('pageview').map(({ u }) => u)).toEqual(['https://dddnd.app/community', 'https://dddnd.app/game'])
  await playTurns(page, 1)
  await page.waitForTimeout(300)
  expect([...props('Game Started'), ...props('First Turn Completed')]).toEqual([])
  expect(raw.join('\n')).not.toContain(SECRET)
  expect(elsewhere).toEqual([])
  expect(errors).toEqual([])
})

test('a tutorial: that it started and finished, and nothing in between', async ({ page }) => {
  const { raw, errors, of, props, open } = await visit(page)
  // Where the game's own invitation to the tutorial leads.
  await open(`/play?tutorial=basics&x=${SECRET}`)
  await expect(page).toHaveURL(/\/game$/)
  await expect.poll(() => props('Tutorial Started')).toEqual([{ tutorial: expect.stringMatching(/^tutorial_/) }])
  expect(await playTurns(page, 20)).toBe(true)
  await expect.poll(() => props('Tutorial Completed')).toEqual(props('Tutorial Started'))
  expect([...of('Game Started'), ...of('First Turn Completed'), ...of('Midpoint Reached'), ...of('Game Completed'), ...of('Community Game Started')]).toEqual([])
  expect(raw.join('\n')).not.toContain(SECRET)
  expect(errors).toEqual([])
})

test('the link in the Dungeon Master window', async ({ page }) => {
  const { props, open } = await visit(page)
  await open('/')
  await page.getByRole('button', { name: 'Dungeon Master' }).click()
  await expect.poll(() => props('Brand Link Visible')).toEqual([{ place: 'dungeon_master' }])
  await page.getByRole('link', { name: 'What this game knows about you' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What this game knows about you')
  await expect(page.locator('.dungeon-modal')).toHaveCount(0)
})

test('shared results, the privacy page, previews and ordinary builds send nothing', async ({ page, context }) => {
  const live = await visit(page)
  await live.open(`/share?d=${SECRET}`)
  await live.open('/privacy')
  await expect(page.getByText('I use Plausible to count visits')).toBeVisible()

  const second = await context.newPage()
  await context.unrouteAll()
  const preview = await visit(second, { host: 'deploy-preview-1--dddnd.netlify.app' })
  await preview.open('/')
  await second.waitForTimeout(500)
  await context.unrouteAll()
  const off = await visit(second, { counted: false })
  await off.open('/')
  await off.open('/privacy')
  await expect(second.getByText('I don\'t count visits right now.')).toBeVisible()
  await second.waitForTimeout(500)
  expect([...live.sent, ...preview.sent, ...off.sent]).toEqual([])
  expect([...live.elsewhere, ...preview.elsewhere, ...off.elsewhere], 'requests to other sites, like fonts').toEqual([])
})

test('the game works the same when Plausible is blocked, and keeps its saved game', async ({ page }) => {
  const { errors, open } = await visit(page, { blocked: true })
  await open('/')
  await sitDown(page)
  await playTurns(page, 2)
  await page.reload()
  await expect(page).toHaveURL(/\/game$/)
  await expect.poll(() => page.evaluate(() => (document.querySelector('#app') as any).__vue_app__.config.globalProperties.$pinia._s.get('game').gameState?.run_analytics.turns_completed)).toBe(2)
  expect(errors).toEqual([])
})

test('no page of the game tries to use a cookie', async ({ page }) => {
  const { open } = await visit(page)
  const found = await watchCookies(page)
  await open('/')
  await sitDown(page)
  await playTurns(page, 20)
  for (const path of ['/end', '/community', '/share', '/privacy', '/no-such-page']) {
    await open(path)
    await expect(page.locator('#app main')).not.toBeEmpty()
  }
  expect(await found()).toEqual([])
})

// Without this, a check that notices nothing would look like a game that does nothing.
test('the cookie check notices cookies', async ({ page }) => {
  const server = createServer((_, response) => response.writeHead(200, { 'content-type': 'text/html', 'set-cookie': 'a=1' }).end('<script>document.cookie="b=1";document.cookie="b=;max-age=0";cookieStore.set("c","1")</script>'))
  await new Promise<void>((done) => server.listen(0, done))
  const found = await watchCookies(page)
  await page.goto(`http://localhost:${(server.address() as AddressInfo).port}/`)
  await expect.poll(async () => (await found()).sort()).toEqual(['cookieStore.set', 'kept: a', 'set-cookie', 'write', 'write'])
  server.close()
})
