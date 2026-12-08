// The OS owns the confirmation dialog. Terminal input and hook JSON carry no spending authority.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const biometricConfirmation = `
import Foundation
import LocalAuthentication

let context = LAContext()
context.touchIDAuthenticationAllowableReuseDuration = 0
context.localizedFallbackTitle = ""
var error: NSError?
guard context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &error) else {
    exit(2)
}
let semaphore = DispatchSemaphore(value: 0)
var confirmed = false
context.evaluatePolicy(.deviceOwnerAuthenticationWithBiometrics,
    localizedReason: CommandLine.arguments.last!) { success, _ in
    confirmed = success
    semaphore.signal()
}
guard semaphore.wait(timeout: .now() + 90) == .success else { exit(1) }
exit(confirmed ? 0 : 1)
`;

export function hasSeparateConfirmation(): boolean {
  return process.platform === 'darwin' && process.stdin.isTTY;
}

export function confirmPaidReplacement(warning: string): boolean {
  if (process.platform !== 'darwin') return false;
  const directory = mkdtempSync(path.join(tmpdir(), 'safeword-confirm-'));
  try {
    const verified = spawnSync('/usr/bin/swift', ['-', warning], {
      input: biometricConfirmation,
      cwd: directory,
      env: { PATH: '/usr/bin:/bin', HOME: directory, TMPDIR: directory },
      encoding: 'utf8',
      timeout: 120_000,
      killSignal: 'SIGKILL',
    });
    return verified.status === 0;
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}
