import { describe, expect, it } from 'vitest';

import { publicFixtureEnvironment } from '../../features/steps/public-fixture-environment.js';

describe('public CLI BDD fixture environment', () => {
  it('keeps native profile state inside the fixture when run from a host hook', () => {
    const environment = publicFixtureEnvironment(
      '/tmp/safeword-cli-bdd-fixture',
      { SAFEWORD_NO_UPDATE_CHECK: '1' },
      {
        CODEX_HOME: '/Users/developer/.codex',
        CLAUDE_CONFIG_DIR: '/host/claude-profile',
        CLAUDE_PLUGIN_DATA: '/host/plugin-data',
        NODE_OPTIONS: '--inspect',
      },
    );

    expect(environment).toMatchObject({
      CLAUDE_CONFIG_DIR: '/tmp/safeword-cli-bdd-fixture/claude-profile',
      CODEX_HOME: '/tmp/safeword-cli-bdd-fixture/codex-profile',
      SAFEWORD_NO_UPDATE_CHECK: '1',
      SAFEWORD_SKIP_INSTALL: '1',
    });
    expect(environment.CLAUDE_PLUGIN_DATA).toBeUndefined();
    expect(environment.NODE_OPTIONS).toBeUndefined();
  });
});
