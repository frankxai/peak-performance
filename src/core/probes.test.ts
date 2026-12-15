import { test, describe } from 'node:test';
import * as assert from 'node:assert/strict';

import { inspectProcessClassification, finalizeProcessInfo, type ProcessConsumer, type ProcessInfo } from './probes.js';
import { detectAgents } from '../agents/detector.js';

function makeConsumer(overrides: Partial<ProcessConsumer> & Pick<ProcessConsumer, 'pid' | 'parentPid' | 'name' | 'command'>): ProcessConsumer {
  const classification = inspectProcessClassification(overrides.name, overrides.command);
  return {
    memMB: 50,
    commitMB: 50,
    reasoning: 'test',
    actionHint: 'test',
    ...classification,
    ...overrides,
  };
}

describe('Process Probes & Multi-Harness Classification', () => {
  test('classifies Antigravity, Hermes, Grok, and OpenCode as protected ai-agent', () => {
    for (const [name, cmd] of [
      ['agy.exe', '"C:\\Users\\frank\\AppData\\Local\\agy\\bin\\agy.exe" --dangerously-skip-permissions'],
      ['hermes.exe', '"C:\\Program Files\\WindowsApps\\HermesAgent\\hermes.exe" gateway run'],
      ['grok.exe', 'grok --mcp'],
      ['opencode.exe', 'opencode'],
    ]) {
      const res = inspectProcessClassification(name, cmd);
      assert.equal(res.role, 'ai-agent', name);
      assert.equal(res.protected, true, name);
    }
  });

  test('recognizes Starlight sidecar MCP bridges and modern MCP servers', () => {
    for (const cmd of [
      'node C:/Users/frank/.gemini/config/sidecars/refero-mcp-bridge.mjs',
      'node C:/Users/frank/.starlight/research/bin/mcp-bridge.mjs',
      'node C:/Users/frank/starlight/repos/starlight-memory/bin/starlight-memory.mjs mcp serve --vault x',
      'node C:/Users/frank/starlight/repos/arcanea-infogenius/mcp-server/dist/index.js',
      'node C:/Users/frank/starlight/tools/observability-mcp-server.mjs',
      'node C:/Users/frank/AppData/Local/npm-cache/_npx/x/node_modules/@upstash/context7-mcp/dist/index.js',
    ]) {
      const res = inspectProcessClassification('node.exe', cmd);
      assert.equal(res.role, 'mcp', cmd);
      assert.equal(res.protected, true, cmd);
    }
  });

  test('finalizeProcessInfo accounts for commitMB, orphan MCPs, dev servers, and agent subtrees', () => {
    const processes: ProcessConsumer[] = [
      makeConsumer({
        pid: 100,
        parentPid: 10,
        name: 'agy.exe',
        memMB: 300,
        commitMB: 500,
        command: 'agy.exe --dangerously-skip-permissions',
      }),
      makeConsumer({
        pid: 101,
        parentPid: 100,
        name: 'node.exe',
        memMB: 10,
        commitMB: 90,
        command: 'node C:/Users/frank/starlight/repos/starlight-memory/bin/starlight-memory.mjs mcp serve',
      }),
      makeConsumer({
        pid: 201,
        parentPid: 99999, // dead parent -> orphan
        name: 'node.exe',
        memMB: 1,
        commitMB: 80,
        command: 'node C:/Users/frank/AppData/Local/npm-cache/_npx/x/@upstash/context7-mcp/dist/index.js',
      }),
      makeConsumer({
        pid: 301,
        parentPid: 100,
        name: 'node.exe',
        memMB: 15,
        commitMB: 5400,
        command: 'node C:/Users/frank/starlight/repos/gencreator.ai/node_modules/next/dist/server/lib/start-server.js',
      }),
    ];

    const info: ProcessInfo = {
      status: 'measured',
      totalProcesses: processes.length,
      nodeCount: 3,
      claudeCount: 0,
      cursorCount: 0,
      codexCount: 0,
      vscodeCount: 0,
      agyCount: 1,
      hermesCount: 0,
      grokCount: 0,
      opencodeCount: 0,
      edgeChromeTabs: 0,
      protectedCount: 3,
      codexTaskRuntimeCount: 0,
      mcpCount: 0,
      mcpProcessCount: 0,
      mcpMemoryMB: 0,
      mcpCommitMB: 0,
      duplicateMcpProcesses: 0,
      orphanMcpCount: 0,
      devServerCount: 0,
      devServerCommitMB: 0,
      agentTreeMemoryMB: 0,
      agentTreeCommitMB: 0,
      processes,
      topConsumers: processes,
    };

    finalizeProcessInfo(info);
    assert.equal(info.mcpCount, 2);
    assert.equal(info.mcpMemoryMB, 11);
    assert.equal(info.mcpCommitMB, 170);
    assert.equal(info.orphanMcpCount, 1);
    assert.equal(info.devServerCount, 1);
    assert.equal(info.devServerCommitMB, 5400);
    assert.equal(info.agentTreeMemoryMB, 325);
    assert.equal(info.agentTreeCommitMB, 5990);

    const detected = detectAgents(info);
    assert.equal(detected.some(a => a.name === 'Antigravity' && a.count === 1), true);
  });
});
