---
name: peak-performance
description: Machine-health, RAM/commit pressure, multi-agent runtime census, and workload preflight via @arcanea/peak-performance (pp). Use before heavy builds, local models, or swarms, or when triaging slowdowns, orphaned MCP servers, and runaway dev servers.
---

# Peak Performance (`pp`)

Portable skill for `@arcanea/peak-performance` — Ten Gate machine scoring, multi-harness process inspection, workload admission preflight, and safe process-receipt hygiene.

## When to Use

- Before launching heavy local builds, browser QA, local models, swarms, or overnight jobs (`pp preflight --workload <type>`).
- When RAM, CPU, disk, or Windows Memory Compression degrades (`pp audit`, `pp inspect`, `pp maintain`).
- When auditing duplicate or orphaned MCP trees across coding-agent harnesses (`claude`, `agy`/Antigravity, `codex`, `cursor`, `hermes`, `grok`, `opencode`).

## Core Commands

Run from the installed `pp` binary or repository `dist/cli.js`:

```bash
pp audit
pp inspect --all
pp maintain
pp preflight --workload build
pp preflight --workload browser-qa
pp preflight --workload local-model --reserve-gb 16
pp preflight --workload swarm
pp preflight --workload overnight
pp watch --seconds 60 --interval 5
pp fix
```

## Multi-Harness & Memory Telemetry Rules

1. **Read Working Set and Private Commit together.** On Windows, paged or compressed dev servers and MCP sidecars drop in `WS_MB` while holding gigabytes in `Commit` (`PrivatePageCount`). Always check both columns in `pp inspect`.
2. **Attribute MCP trees to all active runtimes.** Inspect `AGY`, `Claude`, `Codex`, `Cursor`, `Hermes`, `Grok`, and `OpenCode` session counts alongside `MCP` endpoints, `Dupes`, and `Orphans`.
3. **Never kill MCP children individually while their owning agent is live.** Reduce duplicate MCP fanout by closing idle agent sessions cleanly or disabling global stdio MCPs in harness configs so they load on demand.
4. **Orphan MCPs (`parentPid` missing) and runaway dev servers (`devServerCommitMB >= 1024`)** are the primary safe reclaim targets; use your project dev-server supervisor (such as `sds`) where available.

## Mandatory Process Action Receipt Contract

Before stopping any process:

1. Refresh `pp inspect` and verify each target PID, parent PID, command line, and age.
2. Write a receipt recording: timestamp, before-RAM, full PID tree, redacted command line, `WS_MB` + `Commit` MB, owning repo/path, reason, and exact recovery command.
3. Stop only unambiguously orphaned, hung, or stale runaway targets child-first; keep active coding agents, browsers, local model runtimes, and system processes protected unless the operator explicitly confirms.
4. Re-measure RAM and Memory Compression after cleanup and append the after-state to the receipt.

## Safety Boundaries

- `pp fix` is review/plan-only for user-owned artifacts and never executes destructive cleanup unconfirmed.
- Never bypass elevation prompts or kill Defender, Windows Error Reporting, or OS indexers.
- Honor `hold` / `pause-new-swarms` / `drain-and-handoff` admission postures before starting parallel work.
