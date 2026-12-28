import { expect, mock, test } from 'claude-code/testing'
import type { On, SessionUsage } from 'claude-code'

const START = Date.parse('2026-12-02T12:00:00Z')

const STATUS_LINE = {
  plugin: 'usage-bar',
  surface: 'terminal',
  component: 'StatusLine',
  props: { text: null, isManaged: false, isWorking: false, maxRows: 5, columns: 80 },
} as const

function usageOf(on: On, usage: { current: SessionUsage }): void {
  on('session.usage', () => ({ value: usage.current }))
  on('session.model', () => ({ value: 'claude-opus-5-6' }))
}

test('draws the full line from live usage', async ($, on) => {
  mock.clock(on, { now: START })
  usageOf(on, {
    current: {
      startedAt: START,
      context: { tokens: 42_400, window: 200_000 },
      rateLimits: [{ kind: 'five_hour', percentUsed: 37, resetsAt: '2026-12-02T14:05:00Z' }],
    },
  })

  const ui = await $.ui.mount(STATUS_LINE)
  const line = await ui.find({ type: 'Text', text: /5h/ })

  expect(line?.text.trim()).toBe('Opus · 5h ████░░░░░░ 37% · resets 2h05m · ctx 42K')
  await ui.unmount()
})

test('missing usage shows dashes, never NaN', async ($, on) => {
  mock.clock(on, { now: START })
  usageOf(on, { current: { startedAt: START, context: { window: 200_000 }, rateLimits: [{ kind: 'five_hour', percentUsed: 150, resetsAt: 'garbage' }] } })

  const ui = await $.ui.mount(STATUS_LINE)
  const line = await ui.find({ type: 'Text', text: /5h/ })

  expect(line?.text.trim()).toBe('Opus · 5h ██████████ 150% · resets -- · ctx --')
  await ui.unmount()
})

test('after a tick, a render with no usage keeps the last good reading', async ($, on) => {
  const clock = mock.clock(on, { now: START })
  const usage = {
    current: {
      startedAt: START,
      context: { tokens: 10_000, window: 200_000 },
      rateLimits: [{ kind: 'five_hour', percentUsed: 50, resetsAt: '2026-12-02T13:00:00Z' }],
    } as SessionUsage,
  }
  usageOf(on, usage)
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await clock.advance(60_000)
  usage.current = { startedAt: START, context: { window: 200_000 }, rateLimits: [] }

  const ui = await $.ui.mount(STATUS_LINE)
  const line = await ui.find({ type: 'Text', text: /5h/ })

  expect(line?.text.trim()).toBe('Opus · 5h █████░░░░░ 50% · resets 0h59m · ctx 10K')
  await ui.unmount()
})

test('a reset time already past is dropped, not shown as 0h00m forever', async ($, on) => {
  const clock = mock.clock(on, { now: START })
  const usage = {
    current: {
      startedAt: START,
      context: { tokens: 10_000, window: 200_000 },
      rateLimits: [{ kind: 'five_hour', percentUsed: 50, resetsAt: '2026-12-02T12:30:00Z' }],
    } as SessionUsage,
  }
  usageOf(on, usage)
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await clock.advance(60_000)
  usage.current = { startedAt: START, context: { window: 200_000 }, rateLimits: [] }
  await clock.advance(31 * 60_000)

  const ui = await $.ui.mount(STATUS_LINE)
  const line = await ui.find({ type: 'Text', text: /5h/ })

  expect(line?.text.trim()).toBe('Opus · 5h █████░░░░░ 50% · resets -- · ctx 10K')
  await ui.unmount()
})

test('only a seven_day window: five-hour part shows dashes', async ($, on) => {
  mock.clock(on, { now: START })
  usageOf(on, {
    current: {
      startedAt: START,
      context: { tokens: 1_000, window: 200_000 },
      rateLimits: [{ kind: 'seven_day', percentUsed: 80, resetsAt: '2026-12-05T12:00:00Z' }],
    },
  })

  const ui = await $.ui.mount(STATUS_LINE)
  const line = await ui.find({ type: 'Text', text: /5h/ })

  expect(line?.text.trim()).toBe('Opus · 5h -- · resets -- · ctx 1K')
  await ui.unmount()
})
