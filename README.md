<div align="center">
   <h1><b>Claude Code Usage Bar</b></h1>
   <p><i>~ Know your 5h limit and context size without leaving the prompt ~</i></p>
   <p align="center">
      <a href="https://github.com/StafLoker/claude-code-usage-bar/releases">Releases</a>
   </p>
</div>

<div align="center">
   <a href="https://github.com/StafLoker/claude-code-usage-bar/blob/main/LICENSE"><img src="https://img.shields.io/github/license/StafLoker/claude-code-usage-bar.svg?style=flat" alt="license"/></a>

   <p>A Claude Code mod that adds a right-aligned usage line under the prompt.</p>

<img src="assets/screenshot.png" width="824" alt="Screenshot">
</div>


# Features

- `Opus`: the model family the session is using (Opus, Sonnet, Haiku or Fable).
- `5h ███░░░░░░░ 34%`: how much of the 5-hour usage window you have used.
- `resets 2h09m`: time left until that window resets.
- `ctx 45K`: tokens in the current context.
- Refreshes after every turn and once a minute.
- Drawn under your own `statusLine`, if you have one; it does not replace it.

Shows `--` for a value Claude Code has not reported yet. The 5h part stays `--` when you are not on a subscription.


# Installation

```
/plugin marketplace add StafLoker/claude-plugins
/plugin install usage-bar@stafloker
```
