// Bun preload used only by the disposable ownership-checker child.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import nodePath from 'node:path';

import * as durable from '../../../src/codex-plugin/durable-write.js';

const publish = durable.writeDurableFileExclusive;
const interruptBeforeLink: typeof publish = (file, content, options) => {
  if (nodePath.dirname(file) === process.env.TEST_RECEIPT_DIRECTORY && file.endsWith('.json')) {
    const headFile = process.env.TEST_RECEIPT_HEAD;
    assert.ok(headFile);
    assert.equal(JSON.parse(readFileSync(headFile, 'utf8')).pending, true);
    assert.equal(existsSync(file), false);
    process.kill(process.pid, 'SIGKILL');
  }
  publish(file, content, options);
};
// This preload runs only under Bun. Keep its test runtime local to the child.
const { spyOn } = createRequire(import.meta.url)('bun:test');
spyOn(durable, 'writeDurableFileExclusive').mockImplementation(interruptBeforeLink);
