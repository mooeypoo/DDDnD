/**
 * Both sites look right when someone shares a link (docs/PACK_STUDIO.md, M4.34):
 * a favicon and a home-screen icon that exist, and a link preview (Open Graph
 * and its Twitter twin) whose image is a 1200×630 file the site ships.
 *
 * Crawlers fetch the image from the address in the tag, so the Studio's must
 * be absolute; the game's is filled in at build time from VITE_SITE_URL.
 */

import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const SITES = [
  { name: 'the game', html: 'index.html', publicDir: 'public', origin: '%SITE_URL%' },
  { name: 'the Studio', html: 'studio/index.html', publicDir: 'studio/public', origin: 'https://studio.dddnd.app' },
]

function meta(html: string, key: string): string | undefined {
  const tag = html.match(new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`))
  return tag?.[1]
}
function link(html: string, rel: string): string | undefined {
  return html.match(new RegExp(`<link rel="${rel}"[^>]* href="([^"]*)"`))?.[1]
}
/** A PNG's size, from its IHDR chunk. */
function pngSize(file: string): { width: number; height: number } {
  const bytes = readFileSync(file)
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }
}

describe.each(SITES)('$name', ({ html: htmlFile, publicDir, origin }) => {
  const html = readFileSync(path.resolve(htmlFile), 'utf8')
  const shipped = (url: string) => path.resolve(publicDir, url.replace(origin, '').replace(/^\//, ''))

  it('has a favicon and a home-screen icon that it ships', () => {
    for (const rel of ['icon', 'apple-touch-icon']) {
      const href = link(html, rel)
      expect(href, rel).toMatch(/^\//)
      expect(existsSync(shipped(href!)), `${rel}: ${href}`).toBe(true)
    }
    expect(pngSize(shipped(link(html, 'apple-touch-icon')!))).toEqual({ width: 180, height: 180 })
  })

  it('has a link preview: a title, a description, and a 1200×630 image at an absolute address', () => {
    for (const key of ['og:title', 'og:description', 'og:image:alt', 'twitter:title', 'twitter:description', 'twitter:image:alt']) {
      expect(meta(html, key), key).toBeTruthy()
    }
    expect(meta(html, 'twitter:card')).toBe('summary_large_image')
    const image = meta(html, 'og:image')!
    expect(image.startsWith(`${origin}/`), image).toBe(true)
    expect(meta(html, 'twitter:image')).toBe(image)
    expect(pngSize(shipped(image))).toEqual({ width: 1200, height: 630 })
    expect([meta(html, 'og:image:width'), meta(html, 'og:image:height')]).toEqual(['1200', '630'])
  })
})
