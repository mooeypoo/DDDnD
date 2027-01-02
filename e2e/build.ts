import { execFileSync } from 'node:child_process'
import { folderOf } from './site'

/** The game twice: an ordinary build, and one with statistics on, the way Netlify would make it. Neither is published. */
export default function build(): void {
  for (const counted of [false, true]) {
    const env = { ...process.env, COUNT_VISITS: counted ? 'on' : '', CONTEXT: counted ? 'production' : '' }
    execFileSync('npx', ['vite', 'build', '--logLevel', 'error', '--emptyOutDir', '--outDir', folderOf(counted)], { env, stdio: 'pipe' })
    // The same step as in "npm run build".
    execFileSync('cp', ['-r', 'content', `${folderOf(counted)}/content`])
  }
}
