import { rm } from 'node:fs/promises'
import { resolve } from 'node:path'

export function buildOutputPlugin(root) {
  const outputRoot = resolve(root, 'public')
  return {
    name: 'spppapd-public-build-output',
    apply: 'build',
    async buildStart() {
      await Promise.all([
        rm(resolve(outputRoot, 'assets'), { recursive: true, force: true }),
        rm(resolve(outputRoot, 'index.html'), { force: true }),
      ])
    },
    async closeBundle() {
      await rm(resolve(root, 'dist'), { recursive: true, force: true })
    },
  }
}
