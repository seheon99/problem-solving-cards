import type { CardRequestMetrics } from '../types'
import sha256 from 'crypto-js/sha256'
import { readFile, writeFile } from 'fs/promises'
import { join } from 'path'

const DEBUG = process.env.NODE_ENV === 'development'

export default class CacheManager {
  async generateCachedCard<T>(
    params: T,
    generate: (params: T) => Promise<string>,
    metrics?: CardRequestMetrics | null,
  ) {
    const hash = sha256(JSON.stringify(params)).toString()
    const file = join(__dirname, `../../cache/${hash}.svg`)

    if (!DEBUG) {
      const cached = await readFile(file, 'utf-8').catch(() => null)
      if (metrics) metrics.cardCacheHit = cached !== null
      if (cached !== null) return cached
    }

    const started = performance.now()
    let svg: string
    try {
      svg = await generate(params)
    } finally {
      if (metrics) metrics.renderMs = performance.now() - started
    }
    await writeFile(file, svg)
    return svg
  }
}
