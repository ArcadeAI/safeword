import { mkdirSync } from 'node:fs';
import nodePath from 'node:path';

import { expect, it } from 'vitest';

import hostReleases from '../../src/lifecycle/host-releases.json';
import {
  createSafewordBasePackageJson,
  createTemporaryDirectory,
  removeTemporaryDirectory,
  runCliWithLiteralArguments,
  runCliWithoutInstall,
  TIMEOUT_SYNC,
} from '../helpers.js';
import { selectOpenCodePackage } from '../helpers/selected-opencode.js';

it(
  'preserves selected package facts and gives recovery when the observed host is unlisted',
  async () => {
    const root = createTemporaryDirectory();
    try {
      const project = nodePath.join(root, 'project');
      mkdirSync(project);
      createSafewordBasePackageJson(project);
      const setup = await runCliWithoutInstall(
        ['install', '--json', '--no-input', '--offline', '--agents=none', '--no-modify'],
        { cwd: project },
      );
      expect(setup.exitCode, setup.stdout + setup.stderr).toBe(0);
      const environment = selectOpenCodePackage(root, project);
      const status = (version: string) =>
        runCliWithLiteralArguments(
          ['status', '--json', '--no-input', '--offline', '--agents=opencode'],
          { cwd: project, env: environment(version), timeout: TIMEOUT_SYNC },
        );
      const selectedUnproved = expect.objectContaining({
        name: 'opencode',
        data: expect.objectContaining({ installed: true, activated: false, conformant: false }),
      });

      const current = await status(hostReleases.opencode.version);
      expect(current.exitCode, current.stderr).toBe(2);
      const currentStatus = JSON.parse(current.stdout);
      expect(currentStatus, current.stdout).toMatchObject({
        findings: expect.arrayContaining([
          expect.objectContaining({ code: 'OPENCODE_V2_CONFORMANCE_REQUIRED' }),
        ]),
        data: {
          surfaces: expect.arrayContaining([
            expect.objectContaining({ name: 'project', state: 'healthy' }),
            selectedUnproved,
          ]),
        },
      });
      const updateInstruction = expect.stringMatching(/update Safeword/iu);
      const updateAction = expect.objectContaining({ instruction: updateInstruction });
      expect(currentStatus.next_actions).not.toEqual(expect.arrayContaining([updateAction]));

      const unlisted = await status('2.999.0');
      expect(unlisted.exitCode, unlisted.stderr).toBe(2);
      const recovery = expect.objectContaining({
        instruction: expect.stringMatching(/update Safeword.*restart/iu),
      });
      expect(JSON.parse(unlisted.stdout), 'UNLISTED_HOST_RECOVERY_MISSING').toMatchObject({
        state: 'action_required',
        next_actions: expect.arrayContaining([recovery]),
        data: { surfaces: expect.arrayContaining([selectedUnproved]) },
      });

      const older = await status('2.0.0');
      expect(older.exitCode, older.stderr).toBe(2);
      const supportedVersion = expect.stringContaining(
        `Use OpenCode ${hostReleases.opencode.version}`,
      );
      const useSupportedVersion = expect.objectContaining({ instruction: supportedVersion });
      expect(JSON.parse(older.stdout)).toMatchObject({
        state: 'action_required',
        next_actions: expect.arrayContaining([useSupportedVersion]),
        data: { surfaces: expect.arrayContaining([selectedUnproved]) },
      });
    } finally {
      removeTemporaryDirectory(root);
    }
  },
  TIMEOUT_SYNC,
);
