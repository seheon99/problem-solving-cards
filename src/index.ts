import { leetcodeCard } from './cards/leetcode'
import { problemCard } from './cards/problems'
import { profileCard } from './cards/profile'
import { ratingCard } from './cards/rating'
import { kstToday, streakCard, streakRange } from './cards/streak'
import { summaryCard } from './cards/summary'
import { tagCard } from './cards/tags'
import CacheManager from './structures/Cache'
import RequestManager, {
  isValidHandle,
  isValidLeetCodeHandle,
} from './structures/Request'
import type { CardRequestMetrics } from './types'
import fastify from 'fastify'
import type { RouteShorthandOptions } from 'fastify'
import { readFile } from 'fs/promises'
import { join } from 'path'

export const app = fastify({
  disableRequestLogging: true,
  logger:
    process.env.NODE_ENV === 'development'
      ? {
          transport: {
            target: 'pino-pretty',
            options: {
              translateTime: 'HH:MM:ss.l mm/dd/yyyy (Z)',
              ignore: 'pid,hostname',
            },
          },
        }
      : true,
})

export const logger = app.log

const cacheManager = new CacheManager()
const requestManager = new RequestManager()

declare module 'fastify' {
  interface FastifyRequest {
    cardMetrics: CardRequestMetrics | null
  }
}

app.decorateRequest('cardMetrics', null)

const cardRoute: RouteShorthandOptions = {
  onRequest: async (request) => {
    request.cardMetrics = {
      upstreamCalls: [],
      upstreamAbort: new AbortController(),
      cardCacheHit: null,
    }
  },
  onResponse: async (request, reply) => {
    const metrics = request.cardMetrics
    if (!metrics) return

    // A parallel call can still be running after a sibling fails the request.
    const totalMs = reply.getResponseTime()
    const abortPending = setTimeout(() => metrics.upstreamAbort.abort(), 10_000)
    const upstreamCalls = await Promise.all(metrics.upstreamCalls).finally(() =>
      clearTimeout(abortPending),
    )
    logger.info({
      event: 'card_request_completed',
      route: request.routeOptions.url,
      status_code: reply.statusCode,
      total_ms: totalMs,
      upstream_calls: upstreamCalls,
      card_cache_hit: metrics.cardCacheHit,
      render_ms: metrics.renderMs,
    })
  },
}

app.get('/', async (_, reply) => {
  reply.redirect('https://github.com/seheon99/problem-solving-cards')
})

app.get('/favicon.ico', async (_, reply) => {
  reply
    .code(200)
    .type('image/x-icon')
    .send(await readFile(join(__dirname, '../assets/favicon.ico')))
})

app.get('/solvedac/profile/:handle', cardRoute, async (request, reply) => {
  const { handle } = request.params as { handle?: string }
  const { size, color } = request.query as {
    size?: string
    color?: string
  }

  if (!handle || !isValidHandle(handle))
    return reply.code(400).send('Invalid User ID')

  if (color && color !== 'dark' && color !== 'light')
    return reply.code(400).send('Invalid Color, Must be dark or light')
  const isDark = color === 'light' ? false : true

  // 200 → 720×200, the same width as the summary and streak cards
  const _size = parseInt(size ?? '200')
  if (_size < 100 || _size > 1000)
    return reply.code(400).send('Invalid Size, Must be between 100 and 1000')

  const data = await requestManager.getUser(handle, request.cardMetrics)

  if (!data) return reply.code(404).send('User Not Found')

  reply
    .code(200)
    .type('image/svg+xml')
    .header('Cache-Control', 'public, max-age=0, must-revalidate')
    .send(
      await cacheManager.generateCachedCard(
        {
          data,
          size: _size,
          isDark,
        },
        profileCard,
        request.cardMetrics,
      ),
    )
})

app.get('/solvedac/problems/:handle', cardRoute, async (request, reply) => {
  const { handle } = request.params as { handle?: string }
  const { size, color } = request.query as {
    size?: string
    color?: string
  }

  if (!handle || !isValidHandle(handle))
    return reply.code(400).send('Invalid User ID')

  if (color && color !== 'dark' && color !== 'light')
    return reply.code(400).send('Invalid Color, Must be dark or light')
  const isDark = color === 'light' ? false : true

  const _size = parseInt(size ?? '200')
  if (_size < 200 || _size > 1000)
    return reply.code(400).send('Invalid Size, Must be between 200 and 1000')

  const user = await requestManager.getUser(handle, request.cardMetrics)
  const stats = await requestManager.getProblemStats(
    handle,
    request.cardMetrics,
  )

  if (!user || !stats) return reply.code(404).send('User Not Found')

  reply
    .code(200)
    .type('image/svg+xml')
    .header('Cache-Control', 'public, max-age=0, must-revalidate')
    .send(
      await cacheManager.generateCachedCard(
        {
          user,
          stats,
          size: _size,
          isDark,
        },
        problemCard,
        request.cardMetrics,
      ),
    )
})

app.get('/solvedac/tags/:handle', cardRoute, async (request, reply) => {
  const { handle } = request.params as { handle?: string }
  const { size, color, top, text } = request.query as {
    size?: string
    color?: string
    top?: boolean
    text?: boolean
  }

  if (!handle || !isValidHandle(handle))
    return reply.code(400).send('Invalid User ID')

  if (color && color !== 'dark' && color !== 'light')
    return reply.code(400).send('Invalid Color, Must be dark or light')
  const isDark = color === 'light' ? false : true

  const _size = parseInt(size ?? '200')
  if (_size < 200 || _size > 1000)
    return reply.code(400).send('Invalid Size, Must be between 200 and 1000')

  const user = await requestManager.getUser(handle, request.cardMetrics)
  const stats = await requestManager.getTagRatingStats(
    handle,
    request.cardMetrics,
  )

  if (!user || !stats) return reply.code(404).send('User Not Found')

  reply
    .code(200)
    .type('image/svg+xml')
    .header('Cache-Control', 'public, max-age=0, must-revalidate')
    .send(
      await cacheManager.generateCachedCard(
        {
          user,
          stats,
          size: _size,
          isDark,
          top: !!top,
          text: !!text,
        },
        tagCard,
        request.cardMetrics,
      ),
    )
})

const parseCommon = (
  query: { size?: string; color?: string },
  min: number,
  max: number,
  fallback: number,
) => {
  const { size, color } = query
  if (color && color !== 'dark' && color !== 'light')
    return 'Invalid Color, Must be dark or light'
  const _size = parseInt(size ?? String(fallback))
  if (!(_size >= min && _size <= max))
    return `Invalid Size, Must be between ${min} and ${max}`
  return { size: _size, isDark: color !== 'light' }
}

app.get('/solvedac/streak/:handle', cardRoute, async (request, reply) => {
  const { handle } = request.params as { handle?: string }
  if (!handle || !isValidHandle(handle))
    return reply.code(400).send('Invalid User ID')
  const opts = parseCommon(request.query as object, 200, 1000, 200)
  if (typeof opts === 'string') return reply.code(400).send(opts)

  const today = kstToday()
  const { from, to } = streakRange(today)
  const [user, activity] = await Promise.all([
    requestManager.getUser(handle, request.cardMetrics),
    requestManager.getActivity(handle, from, to, request.cardMetrics),
  ])
  if (!user || !activity) return reply.code(404).send('User Not Found')

  reply
    .code(200)
    .type('image/svg+xml')
    .header('Cache-Control', 'public, max-age=0, must-revalidate')
    .send(
      await cacheManager.generateCachedCard(
        { user, activity, today, ...opts },
        streakCard,
        request.cardMetrics,
      ),
    )
})

app.get('/solvedac/rating/:handle', cardRoute, async (request, reply) => {
  const { handle } = request.params as { handle?: string }
  if (!handle || !isValidHandle(handle))
    return reply.code(400).send('Invalid User ID')
  const opts = parseCommon(request.query as object, 200, 1000, 200)
  if (typeof opts === 'string') return reply.code(400).send(opts)

  const [user, history] = await Promise.all([
    requestManager.getUser(handle, request.cardMetrics),
    requestManager.getRatingHistory(handle, request.cardMetrics),
  ])
  if (!user || !history) return reply.code(404).send('User Not Found')

  reply
    .code(200)
    .type('image/svg+xml')
    .header('Cache-Control', 'public, max-age=0, must-revalidate')
    .send(
      await cacheManager.generateCachedCard(
        { user, history, today: kstToday(), ...opts },
        ratingCard,
        request.cardMetrics,
      ),
    )
})

app.get('/solvedac/summary/:handle', cardRoute, async (request, reply) => {
  const { handle } = request.params as { handle?: string }
  if (!handle || !isValidHandle(handle))
    return reply.code(400).send('Invalid User ID')
  const opts = parseCommon(request.query as object, 200, 1000, 200)
  if (typeof opts === 'string') return reply.code(400).send(opts)

  const user = await requestManager.getUser(handle, request.cardMetrics)
  if (!user) return reply.code(404).send('User Not Found')

  reply
    .code(200)
    .type('image/svg+xml')
    .header('Cache-Control', 'public, max-age=0, must-revalidate')
    .send(
      await cacheManager.generateCachedCard(
        { user, ...opts },
        summaryCard,
        request.cardMetrics,
      ),
    )
})

app.get('/leetcode/:handle', cardRoute, async (request, reply) => {
  const { handle } = request.params as { handle?: string }
  if (!handle || !isValidLeetCodeHandle(handle))
    return reply.code(400).send('Invalid User ID')
  const opts = parseCommon(request.query as object, 200, 1000, 200)
  if (typeof opts === 'string') return reply.code(400).send(opts)

  const stats = await requestManager.getLeetCode(handle, request.cardMetrics)
  if (!stats) return reply.code(404).send('User Not Found')

  reply
    .code(200)
    .type('image/svg+xml')
    .header('Cache-Control', 'public, max-age=0, must-revalidate')
    .send(
      await cacheManager.generateCachedCard(
        { stats, ...opts },
        leetcodeCard,
        request.cardMetrics,
      ),
    )
})

if (require.main === module) {
  app.listen({ port: 8000, host: '0.0.0.0' }, (err) => {
    if (err) throw err
  })
}
