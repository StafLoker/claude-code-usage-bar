declare module 'claude-code' {
  interface PluginState {
    'usage-bar': { now: number }
  }
}
export type UsageBarState = { now: number }
