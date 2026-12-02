export type Reading = { percent: number | null; resetsAt: number | null; tokens: number | null }
export type UsageBarState = { now: number; last: Reading }

declare module 'claude-code' {
  interface PluginState {
    'usage-bar': UsageBarState
  }
}
