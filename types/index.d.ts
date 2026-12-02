export type Reading = { percent: number | null; resetsAt: number | null; tokens: number | null }

declare module 'claude-code' {
  interface PluginState {
    'usage-bar': { now: number; last: Reading }
  }
}
