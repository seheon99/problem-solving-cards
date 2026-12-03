import type {
  Activity,
  CardRequestMetrics,
  LeetCodeStats,
  ProblemStat,
  RatingPoint,
  TagRatingStat,
  UpstreamCall,
  User,
} from '../types'
import axios from 'axios'
import type { AxiosError, AxiosInstance } from 'axios'

const { SOLVEDAC_CLIENT_ID, SOLVEDAC_CLIENT_SECRET } = process.env
if (!SOLVEDAC_CLIENT_ID || !SOLVEDAC_CLIENT_SECRET)
  throw new Error('SOLVEDAC_CLIENT_ID and SOLVEDAC_CLIENT_SECRET must be set')

// solved.ac handles are alphanumerics and underscores; anything else never reaches the API
// LeetCode usernames also allow hyphens
export const isValidLeetCodeHandle = (handle: string) =>
  /^[A-Za-z0-9_-]{1,64}$/.test(handle)

export const isValidHandle = (handle: string) =>
  /^[A-Za-z0-9_]{1,64}$/.test(handle)

type V4User = Omit<User, 'classDecoration'> & {
  classPlus: boolean
  tagRatings: (Omit<TagRatingStat, 'tag'> & { key: string })[]
}

type V4ProblemPage = {
  total: number
  pageSize: number
  problems: { level: number }[]
}

async function trackUpstream<T>(
  metrics: CardRequestMetrics | null | undefined,
  provider: UpstreamCall['provider'],
  operation: string,
  call: () => Promise<T>,
  succeeded: (result: T) => boolean = () => true,
): Promise<T> {
  if (!metrics) return call()

  const started = performance.now()
  const result = Promise.resolve().then(call)
  const complete = (success: boolean): UpstreamCall => ({
    provider,
    operation,
    duration_ms: performance.now() - started,
    success,
  })
  metrics.upstreamCalls.push(
    result.then(
      (value) => complete(succeeded(value)),
      () => complete(false),
    ),
  )
  return result
}

export default class RequestManager {
  private rest: AxiosInstance

  constructor() {
    this.rest = axios.create({
      baseURL: 'https://solved.ac/api/v4',
      headers: {
        Accept: 'application/json',
        'x-client-id': SOLVEDAC_CLIENT_ID,
        'x-client-secret': SOLVEDAC_CLIENT_SECRET,
      },
    })
  }

  // ponytail: in-process 10-minute cache, unbounded keys; swap for an LRU if handle count grows
  private cache = new Map<string, { at: number; data: unknown }>()

  private async get<T>(
    operation: string,
    path: string,
    params: Record<string, string | number> | undefined,
    metrics?: CardRequestMetrics | null,
  ) {
    const key = `${path}?${new URLSearchParams(
      params as Record<string, string>,
    )}`
    const hit = this.cache.get(key)
    if (hit && Date.now() - hit.at < 10 * 60 * 1000) return hit.data as T | null

    const { data } = await trackUpstream(metrics, 'solvedac', operation, () =>
      this.rest.get<T>(path, { params, signal: metrics?.upstreamAbort.signal }),
    ).catch((err: AxiosError | Error) => {
      if (axios.isAxiosError(err) && err.response?.status === 404)
        return { data: null }

      throw err
    })

    this.cache.set(key, { at: Date.now(), data })
    return data
  }

  private getV4User(handle: string, metrics?: CardRequestMetrics | null) {
    return this.get<V4User>(
      'user',
      `/users/${encodeURIComponent(handle)}`,
      undefined,
      metrics,
    )
  }

  // v4 users carry no rank; the rankings search does. A failed lookup just leaves rank unset.
  private async getRank(handle: string, metrics?: CardRequestMetrics | null) {
    const res = await this.get<{
      exact: { handle: string; rank: number } | null
    }>(
      'rank',
      '/rankings/users/search',
      { q: handle, sort: 'rating' },
      metrics,
    ).catch(() => null)
    const exact = res?.exact
    return exact && exact.handle.toLowerCase() === handle.toLowerCase()
      ? exact.rank
      : undefined
  }

  async getUser(
    handle: string,
    metrics?: CardRequestMetrics | null,
  ): Promise<User | null> {
    const [user, rank] = await Promise.all([
      this.getV4User(handle, metrics),
      this.getRank(handle, metrics),
    ])
    if (!user) return null

    // ponytail: v4 only says whether class has a plus, so "+" maps to silver
    return {
      ...user,
      rank,
      classDecoration: user.classPlus ? 'silver' : 'none',
      // static.solved.ac blocks servers (Cloudflare 403), and the card shows the tier crest instead
      profileImageUrl: null,
    }
  }

  // v4 has no per-level stats endpoint: page through the user's solved problems and count levels.
  // ponytail: one request per 50 solved problems; cache per handle if rate limits bite
  // Callers check the user exists first. One search per level, reading only `total`,
  // so the cost is 31 requests however many problems the user has solved.
  async getProblemStats(
    handle: string,
    metrics?: CardRequestMetrics | null,
  ): Promise<ProblemStat[] | null> {
    const totals = await Promise.all(
      Array.from({ length: 31 }, (_, level) =>
        this.get<V4ProblemPage>(
          'problems_by_level',
          '/problems',
          { q: `s@${handle} *${level}`, page: 1 },
          metrics,
        ),
      ),
    )
    if (totals.some((t) => !t)) return null

    const solved = totals.map((t) => t!.total)

    // tried/partial aren't available in v4; the card only draws solved counts
    return solved.map((count, level) => ({
      level,
      solved: count,
      tried: 0,
      partial: 0,
      total: count,
    }))
  }

  async getTagRatingStats(
    handle: string,
    metrics?: CardRequestMetrics | null,
  ): Promise<TagRatingStat[] | null> {
    const user = await this.getV4User(handle, metrics)
    if (!user) return null

    return user.tagRatings.map(({ key, ...rest }) => ({
      ...rest,
      tag: { key },
    }))
  }

  async getActivity(
    handle: string,
    from: string,
    to: string,
    metrics?: CardRequestMetrics | null,
  ) {
    return this.get<Activity>(
      'activity',
      `/users/${encodeURIComponent(handle)}/activity/days`,
      { from, to },
      metrics,
    )
  }

  async getRatingHistory(
    handle: string,
    metrics?: CardRequestMetrics | null,
  ): Promise<RatingPoint[] | null> {
    const res = await this.get<{ history: RatingPoint[] }>(
      'rating_history',
      `/users/${encodeURIComponent(handle)}/rating/history`,
      { range: '1y' },
      metrics,
    )
    return res?.history ?? null
  }

  // LeetCode's public GraphQL API; null when the user doesn't exist.
  async getLeetCode(
    handle: string,
    metrics?: CardRequestMetrics | null,
  ): Promise<LeetCodeStats | null> {
    const key = `leetcode:${handle}`
    const hit = this.cache.get(key)
    if (hit && Date.now() - hit.at < 10 * 60 * 1000)
      return hit.data as LeetCodeStats | null

    const query = `query($u: String!) {
      matchedUser(username: $u) {
        username
        profile { ranking }
        submitStatsGlobal { acSubmissionNum { difficulty count } }
      }
      userContestRanking(username: $u) { rating attendedContestsCount topPercentage }
      allQuestionsCount { difficulty count }
    }`
    type Count = { difficulty: LeetCodeDifficultyKey; count: number }
    type GraphQLResponse = {
      errors?: unknown[]
      data?: {
        matchedUser: {
          username: string
          profile: { ranking: number | null }
          submitStatsGlobal: { acSubmissionNum: Count[] }
        } | null
        userContestRanking: {
          rating: number
          attendedContestsCount: number
          topPercentage: number
        } | null
        allQuestionsCount: Count[]
      }
    }
    const { data } = await trackUpstream(
      metrics,
      'leetcode',
      'user_stats',
      () =>
        axios.post<GraphQLResponse>(
          'https://leetcode.com/graphql',
          { query, variables: { u: handle } },
          {
            headers: { Referer: 'https://leetcode.com' },
            timeout: 10000,
            signal: metrics?.upstreamAbort.signal,
          },
        ),
      ({ data }) => !!data?.data && !data.errors?.length,
    )

    const user = data.data?.matchedUser
    const toRecord = (counts: Count[]) =>
      Object.fromEntries(
        ['All', 'Easy', 'Medium', 'Hard'].map((d) => [
          d,
          counts.find((c) => c.difficulty === d)?.count ?? 0,
        ]),
      ) as LeetCodeStats['solved']
    const contest = data.data?.userContestRanking
    const stats: LeetCodeStats | null = user
      ? {
          username: user.username,
          ranking: user.profile.ranking,
          solved: toRecord(user.submitStatsGlobal.acSubmissionNum),
          total: toRecord(data.data?.allQuestionsCount ?? []),
          contest: contest
            ? {
                rating: contest.rating,
                attended: contest.attendedContestsCount,
                topPercentage: contest.topPercentage,
              }
            : null,
        }
      : null

    this.cache.set(key, { at: Date.now(), data: stats })
    return stats
  }
}

type LeetCodeDifficultyKey = 'All' | 'Easy' | 'Medium' | 'Hard'
