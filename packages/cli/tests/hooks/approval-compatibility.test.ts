import { spawnSync } from 'node:child_process';
import { readFileSync, realpathSync, renameSync, rmSync, symlinkSync } from 'node:fs';
import path from 'node:path';

import { afterEach, expect, it } from 'vitest';

import {
  inFlightProject,
  invoke,
  recordPriorApproval,
} from '../fixtures/approval-compatibility.js';
import { cleanupTrustedReviewerDirectories } from '../review-fixtures.js';

const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
  cleanupTrustedReviewerDirectories();
});

it.each(['claude', 'codex'])(
  'protects approval state while allowing ordinary edits in %s',
  async host => {
    const root = inFlightProject();
    roots.push(root);
    const ticket = path.join(root, '.project/tickets/ABC123-feature/ticket.md');
    const original = readFileSync(ticket, 'utf8');
    const hook = path.resolve(
      import.meta.dirname,
      '../../templates/hooks',
      host === 'claude' ? 'pre-tool-quality.ts' : 'codex/pre-tool-quality.ts',
    );
    const evaluate = (file: string, content?: string) => {
      const result = spawnSync('bun', [hook], {
        cwd: root,
        encoding: 'utf8',
        env: { ...process.env, CLAUDE_PROJECT_DIR: root, SAFEWORD_AGENT_RUNTIME: host },
        input: JSON.stringify({
          cwd: root,
          tool_name: content === undefined ? 'Edit' : 'Write',
          tool_input: { file_path: file, content },
        }),
      });
      expect(result.status, result.stderr).toBe(0);
      return result.stdout.trim()
        ? (JSON.parse(result.stdout).hookSpecificOutput?.permissionDecisionReason as
            string | undefined)
        : undefined;
    };
    expect(evaluate(ticket)).toBeUndefined();
    await recordPriorApproval(root);
    const forwardSave = original.replace('phase: implement', 'phase: verify');
    const ordinaryForwardDecision = evaluate(ticket, forwardSave);
    const activation = await invoke(root, 'project', 'activate-approval-compatibility');
    expect(activation.exitCode).toBe(0);
    const ledger = path.join(root, '.project/skill-invocations.log');
    const marker = path.join(root, '.safeword/state/approval-compatibility.json');
    expect(evaluate(marker, 'changed')).toContain('Safeword CLI');
    expect(evaluate(ledger, 'changed')).toContain('Safeword CLI');
    const alias = path.join(root, 'fixture-alias');
    symlinkSync(realpathSync(root), alias);
    const shellCheck = spawnSync('bun', [hook], {
      cwd: root,
      encoding: 'utf8',
      env: { ...process.env, CLAUDE_PROJECT_DIR: root, SAFEWORD_AGENT_RUNTIME: host },
      input: JSON.stringify({
        cwd: alias,
        tool_name: 'Bash',
        tool_input: { command: 'tee .project/skill-invocations.log' },
      }),
    });
    expect(shellCheck.status, shellCheck.stderr).toBe(0);
    expect(JSON.parse(shellCheck.stdout).hookSpecificOutput.permissionDecision).toBe('deny');
    const originals = [ledger, marker, `${ledger}.approval-fence`].map(file => readFileSync(file));
    for (const evidence of ['available', 'missing ledger', 'missing marker']) {
      const missing = evidence === 'missing marker' ? marker : ledger;
      if (evidence !== 'available') renameSync(missing, `${missing}.offline`);
      const forwardDecision = evaluate(ticket, forwardSave);
      if (evidence === 'available') expect(forwardDecision).toBe(ordinaryForwardDecision);
      else expect(forwardDecision).toContain('return-to-planning ABC123');
      expect(evaluate(ticket)).toContain('return-to-planning ABC123');
      expect(
        evaluate(ticket, original.replace('phase: implement', 'phase: plan-implementation')),
      ).toContain('return-to-planning ABC123');
      expect(evaluate(ticket, `${original}\nOrdinary work note.\n`)).toBeUndefined();
      expect(readFileSync(ticket, 'utf8')).toEqual(original);
      if (evidence !== 'available') renameSync(`${missing}.offline`, missing);
      expect([ledger, marker, `${ledger}.approval-fence`].map(file => readFileSync(file))).toEqual(
        originals,
      );
    }
  },
);
