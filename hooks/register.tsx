import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

const REFRESH_MS = 60_000
const MS_PER_MINUTE = 60_000
const BAR_CELLS = 10

const now = atom({ plugin: 'usage-bar', key: 'now' } as const, 0)

type Reading = { percent: number | null; resetsAt: number | null; tokens: number | null }

function formatText(reading: Reading, at: number): string {
  const filled = Math.round(((reading.percent ?? 0) / 100) * BAR_CELLS)
  const minutes = Math.max(0, Math.ceil(((reading.resetsAt ?? at) - at) / MS_PER_MINUTE))
  const used = reading.percent === null ? '5h --' : `5h ${'█'.repeat(filled)}${'░'.repeat(BAR_CELLS - filled)} ${Math.round(reading.percent)}%`
  const resets = reading.resetsAt === null ? 'resets --' : `resets ${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, '0')}m`
  const context = reading.tokens === null ? 'ctx --' : `ctx ${Math.round(reading.tokens / 1000)}K`

  return `${used} · ${resets} · ${context}`
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    $.clock.every(REFRESH_MS, async () => {
      await update($, now, () => $.clock.now())
    })

    return next(e)
  })

  on('ui.render', { component: 'StatusLine' }, async ($, e, next) => {
    const usage = await $.session.usage()
    const window = usage.rateLimits.find(limit => limit.kind === 'five_hour')
    const at = (await read($, now)) || (await $.clock.now())
    const { Box, Text } = $.ui.resolve(e)
    const text = formatText(
      {
        percent: window?.percentUsed ?? null,
        resetsAt: window?.resetsAt ? Date.parse(window.resetsAt) : null,
        tokens: usage.context.tokens ?? null,
      },
      at,
    )

    return (
      <Box flexDirection="column">
        {await next(e)}
        <Text dimColor>{text.padStart(e.props.columns)}</Text>
      </Box>
    )
  })
}
