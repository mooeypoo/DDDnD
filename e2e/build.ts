import { execFile } from 'node:child_process'
import { cpSync } from 'node:fs'
import { promisify } from 'node:util'
import { folderOf } from './site'

const run = promisify(execFile)

/** The game and the Studio, each twice: an ordinary build, and one with statistics on, the way Netlify would make it. None is published. */
export default async function build(): Promise<void> {
  await Promise.all([false, true].flatMap((counted) => {
    const env = { ...process.env, COUNT_VISITS: counted ? 'on' : '', CONTEXT: counted ? 'production' : '' }
    const vite = (...args: string[]) => run('npx', ['vite', 'build', '--logLevel', 'error', '--emptyOutDir', ...args], { env })
    return [
      // The same step as in "npm run build".
      vite('--outDir', folderOf(counted)).then(() => cpSync('content', `${folderOf(counted)}/content`, { recursive: true })),
      vite('--config', 'studio/vite.config.ts', '--outDir', folderOf(counted, 'studio')),
    ]
  }))
}
