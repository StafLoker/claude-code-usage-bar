import { atom, read, update } from 'claude-code'
import type { Register, SessionUsage } from 'claude-code'
import type { Reading } from '../types'

const REFRESH_MS = 60_000
const MS_PER_MINUTE = 60_000
const BAR_CELLS = 10

const now = atom({ plugin: 'usage-bar', key: 'now' } as const, 0)

const last = atom({ plugin: 'usage-bar', key: 'last' } as const, { percent: null, resetsAt: null, tokens: null } as Reading)

function formatText(model: string, reading: Reading, at: number): string {
  const filled = Math.min(BAR_CELLS, Math.max(0, Math.round(((reading.percent ?? 0) / 100) * BAR_CELLS)))
  const minutes = Math.max(0, Math.ceil(((reading.resetsAt ?? at) - at) / MS_PER_MINUTE))
  const used = reading.percent === null ? '5h --' : `5h ${'█'.repeat(filled)}${'░'.repeat(BAR_CELLS - filled)} ${Math.round(reading.percent)}%`
  const resets = reading.resetsAt === null ? 'resets --' : `resets ${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, '0')}m`
  const context = reading.tokens === null ? 'ctx --' : `ctx ${Math.round(reading.tokens / 1000)}K`

  return `${familyName(model)} · ${used} · ${resets} · ${context}`
}

function familyName(model: string): string {
  const family = /opus|sonnet|haiku|fable/i.exec(model)?.[0]

  return family === undefined ? model : family.charAt(0).toUpperCase() + family.slice(1).toLowerCase()
}

function finiteOrNull(value: number): number | null {
  return Number.isFinite(value) ? value : null
}

function futureOrNull(value: number | null, at: number): number | null {
  return value !== null && value > at ? value : null
}

function merge(usage: SessionUsage, previous: Reading, at: number): Reading {
  const window = usage.rateLimits.find(limit => limit.kind === 'five_hour')

  return {
    percent: window?.percentUsed ?? previous.percent,
    resetsAt: finiteOrNull(Date.parse(window?.resetsAt ?? '')) ?? futureOrNull(previous.resetsAt, at),
    tokens: usage.context.tokens ?? previous.tokens,
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    $.clock.every(REFRESH_MS, async () => {
      const at = Number(await $.clock.now())
      const fresh = merge(await $.session.usage(), await read($, last), at)

      await update($, now, () => at)
      await update($, last, () => fresh)
    })

    return next(e)
  })

  on('ui.render', { component: 'StatusLine' }, async ($, e, next) => {
    const usage = await $.session.usage()
    const at = Number(await read($, now)) || Number(await $.clock.now()) || Date.now()
    const { Box, Text } = $.ui.resolve(e)
    const text = formatText(await $.session.model(), merge(usage, await read($, last), at), at)

    return (
      <Box flexDirection="column">
        {await next(e)}
        <Text dimColor>{text.padStart(e.props.columns)}</Text>
      </Box>
    )
  })
}
