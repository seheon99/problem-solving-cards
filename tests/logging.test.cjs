/* eslint-env node */
/* eslint-disable @typescript-eslint/no-var-requires -- CommonJS test runner loads TypeScript through ts-node. */
const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const { setImmediate } = require('node:timers/promises')
const { test } = require('node:test')
const axios = require('axios')

test('production writes one safe JSON event per completed card request', async (t) => {
  const handle = 'private_handle'
  const user = {
    handle,
    solvedCount: 1234,
    tier: 16,
    rating: 1650,
    class: 5,
    classPlus: true,
    maxStreak: 42,
    tagRatings: [],
  }
  let finishRank
  const slowRank = new Promise((resolve) => (finishRank = resolve))
  t.mock.method(axios, 'create', () => ({
    get: async (path, { params, signal }) => {
      if (params?.q === 'failed') await slowRank
      if (params?.q === 'stalled' && signal) {
        await new Promise((_, reject) => {
          signal.addEventListener('abort', () => reject(signal.reason), {
            once: true,
          })
        })
      }
      if (path === '/rankings/users/search') return { data: { exact: null } }
      if (path === '/users/failed' || path === '/users/stalled')
        throw new Error('private_upstream_body')
      return { data: user }
    },
  }))
  t.mock.method(axios, 'post', async () => ({
    data: { errors: [{ message: 'private_graphql_body' }] },
  }))

  const cache = new Map()
  const readFile = fs.readFile
  t.mock.method(fs, 'readFile', async (file, ...opts) => {
    if (!String(file).endsWith('.svg')) return readFile(file, ...opts)
    if (!cache.has(file)) throw new Error('cache miss')
    return cache.get(file)
  })
  t.mock.method(fs, 'writeFile', async (file, svg) => {
    cache.set(file, svg)
  })

  const previousEnv = process.env
  process.env = {
    ...previousEnv,
    NODE_ENV: 'production',
    SOLVEDAC_CLIENT_ID: 'test',
    SOLVEDAC_CLIENT_SECRET: 'test',
  }
  t.after(() => (process.env = previousEnv))

  const lines = []
  const stdout = process.stdout
  const write = stdout.write
  t.mock.method(stdout, 'write', function (chunk, ...args) {
    if (String(chunk).startsWith('{')) {
      lines.push(...String(chunk).trimEnd().split('\n'))
      return true
    }
    return write.call(this, chunk, ...args)
  })

  const { app } = require('../src')
  t.after(() => app.close())
  const completed = () =>
    lines
      .map((line) => JSON.parse(line))
      .filter((line) => line.event === 'card_request_completed')
  async function request(url, status) {
    const before = completed().length
    const response = await app.inject(url)
    assert.equal(response.statusCode, status)
    await setImmediate()
    const events = completed().slice(before)
    assert.equal(events.length, 1)
    assert.equal(events[0].status_code, status)
    assert.ok(Number.isFinite(events[0].total_ms) && events[0].total_ms >= 0)
    return events[0]
  }

  const profile = `/solvedac/profile/${handle}`
  const cold = await request(`${profile}?marker=private_query`, 200)
  assert.equal(cold.route, '/solvedac/profile/:handle')
  assert.equal(cold.card_cache_hit, false)
  assert.ok(Number.isFinite(cold.render_ms) && cold.render_ms >= 0)
  assert.deepEqual(
    cold.upstream_calls.map(({ provider, operation, success }) => [
      provider,
      operation,
      success,
    ]),
    [
      ['solvedac', 'user', true],
      ['solvedac', 'rank', true],
    ],
  )
  assert.ok(cold.upstream_calls.every((call) => call.duration_ms >= 0))

  const dataHit = await request(`${profile}?color=light`, 200)
  assert.deepEqual(dataHit.upstream_calls, [])
  assert.equal(dataHit.card_cache_hit, false)
  assert.ok(Number.isFinite(dataHit.render_ms))

  const svgHit = await request(profile, 200)
  assert.deepEqual(svgHit.upstream_calls, [])
  assert.equal(svgHit.card_cache_hit, true)
  assert.equal('render_ms' in svgHit, false)

  const validation = await request(`${profile}?color=invalid`, 400)
  assert.deepEqual(validation.upstream_calls, [])
  assert.equal(validation.card_cache_hit, null)
  assert.equal('render_ms' in validation, false)

  const beforeFailure = completed().length
  assert.equal((await app.inject('/solvedac/profile/failed')).statusCode, 500)
  assert.equal(completed().length, beforeFailure)
  finishRank()
  await setImmediate()
  const failures = completed().slice(beforeFailure)
  assert.equal(failures.length, 1)
  assert.equal(failures[0].status_code, 500)
  assert.deepEqual(
    failures[0].upstream_calls.map(({ operation, success }) => [
      operation,
      success,
    ]),
    [
      ['user', false],
      ['rank', true],
    ],
  )
  assert.equal(failures[0].card_cache_hit, null)
  assert.equal('render_ms' in failures[0], false)

  const leetcode = await request(`/leetcode/${handle}`, 404)
  assert.equal(leetcode.route, '/leetcode/:handle')
  assert.equal(leetcode.upstream_calls.length, 1)
  assert.equal(leetcode.upstream_calls[0].provider, 'leetcode')
  assert.equal(leetcode.upstream_calls[0].success, false)

  const schedule = globalThis.setTimeout
  let expireUpstream
  t.mock.method(globalThis, 'setTimeout', (callback, ms, ...args) => {
    if (ms !== 10_000) return schedule(callback, ms, ...args)
    expireUpstream = () => callback(...args)
    return schedule(() => {}, ms).unref()
  })
  const beforeStall = completed().length
  assert.equal((await app.inject('/solvedac/profile/stalled')).statusCode, 500)
  assert.equal(completed().length, beforeStall)
  expireUpstream()
  await setImmediate()
  const stalled = completed().slice(beforeStall)
  assert.equal(stalled.length, 1)
  assert.equal(stalled[0].upstream_calls.length, 2)
  assert.ok(stalled[0].upstream_calls.every((call) => !call.success))

  const beforeNonCards = completed().length
  assert.equal((await app.inject('/')).statusCode, 302)
  assert.equal((await app.inject('/unknown')).statusCode, 404)
  await setImmediate()
  assert.equal(completed().length, beforeNonCards)
  assert.doesNotMatch(
    JSON.stringify(completed()),
    /private_handle|private_query|private_upstream_body|private_graphql_body/,
  )
})
