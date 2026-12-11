import { existsSync } from 'node:fs'
import { extname, isAbsolute, relative, resolve, sep } from 'node:path'

function isWithin(parent, candidate) {
  const pathFromParent = relative(parent, candidate)
  return pathFromParent !== '..' && !pathFromParent.startsWith(`..${sep}`) && !isAbsolute(pathFromParent)
}

function extensionCandidates(basePath) {
  const extension = extname(basePath)
  if (extension === '.jsx') return [basePath, basePath.slice(0, -4) + '.js']
  if (extension === '.js') return [basePath, basePath.slice(0, -3) + '.jsx']
  return [basePath]
}

function firstExisting(root, candidates) {
  for (const candidate of candidates) {
    if (isWithin(root, candidate) && existsSync(candidate)) return candidate
  }
  return null
}

export function createSourceResolver(root) {
  const projectRoot = resolve(root)
  const sourceRoot = resolve(projectRoot, 'src')
  const coreRoot = resolve(projectRoot, 'core')

  return {
    name: 'spppapd-source-overrides',
    enforce: 'pre',
    configureServer(server) {
      if (!existsSync(sourceRoot)) return
      server.watcher.add(sourceRoot)
      const reloadForOverride = (file) => {
        const filename = resolve(file)
        if (!isWithin(sourceRoot, filename) || !/\.(?:js|jsx|css)$/i.test(filename)) return
        const graph = server.moduleGraph
        if (typeof graph.invalidateAll === 'function') graph.invalidateAll()
        else for (const moduleNode of graph.idToModuleMap.values()) graph.invalidateModule(moduleNode)
        server.ws.send({ type: 'full-reload', path: '*' })
      }
      for (const event of ['add', 'change', 'unlink']) server.watcher.on(event, reloadForOverride)
    },
    resolveId(source) {
      if (!source.startsWith('@app/')) return null
      const relativePath = source.slice('@app/'.length)
      const sourcePath = resolve(sourceRoot, relativePath)
      const corePath = resolve(coreRoot, relativePath)
      if (!isWithin(sourceRoot, sourcePath) || !isWithin(coreRoot, corePath)) return null
      const sourceFile = firstExisting(sourceRoot, extensionCandidates(sourcePath))
      if (sourceFile) return sourceFile
      return firstExisting(coreRoot, extensionCandidates(corePath))
    },
  }
}

