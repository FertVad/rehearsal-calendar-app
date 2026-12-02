import { constants } from 'node:fs';
import { access } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const serverDirectory = fileURLToPath(new URL('../', import.meta.url));
const appDirectory = resolve(serverDirectory, '..');
const requireServer = createRequire(join(serverDirectory, 'package.json'));
const [mode, ...args] = process.argv.slice(2);

// Always use the Node executable that started npm, including for the installer
// and Jest. Mixing Node majors breaks the native better-sqlite3 binding.
function runNode(nodeArgs, cwd = serverDirectory, environment = {}) {
  const result = spawnSync(process.execPath, nodeArgs, {
    cwd,
    stdio: 'inherit',
    env: { ...process.env, ...environment },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`Test command failed (${result.signal || `exit ${result.status}`}).`);
  }
}

async function prepareBrowser({ withDeps = false } = {}) {
  const explicitBrowser = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  if (explicitBrowser !== undefined) {
    if (!explicitBrowser.trim()) throw new Error('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH must not be empty.');
    const executablePath = resolve(explicitBrowser);
    await access(executablePath, constants.X_OK);
    // Keep relative paths stable when child tests run from the server directory.
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH = executablePath;
    console.log('[browser] Using the explicitly configured Chromium executable.');
    return;
  }

  console.log('[browser] Preparing the Chromium version pinned by Playwright.');
  const playwrightDirectory = dirname(requireServer.resolve('playwright/package.json'));
  // Installation is idempotent: an existing matching browser needs no download.
  // A failed install is an error, never a reason to skip browser assertions.
  runNode([join(playwrightDirectory, 'cli.js'), 'install', ...(withDeps ? ['--with-deps'] : []), 'chromium']);
}

// One file at a time, as --runInBand ran them, but in one worker that Jest
// replaces once a file leaves its heap above workerIdleMemoryLimit (the Jest
// configs). In band, one process kept every file's modules: 1.6 GB by the end
// of the run, where a single garbage collection stopped it for 3 s, and a test
// that paid for such a pause ran out of its 5 s (T-215).
function runJest(cwd, jestArgs, browserCheck) {
  const requirePackage = createRequire(join(cwd, 'package.json'));
  const explicitWorkers = jestArgs.some(arg => /^--(?:runInBand|maxWorkers)(?:=|$)/.test(arg) ||
    arg === '-i' || /^-w/.test(arg));
  runNode(['--experimental-vm-modules', requirePackage.resolve('jest/bin/jest'),
    ...(explicitWorkers ? [] : ['--maxWorkers=1']), ...jestArgs], cwd, {
    ADMIN_BROWSER_CHECK: browserCheck ? '1' : '0',
  });
}

try {
  if (!['all', 'backend', 'dashboard', 'admin-errors', 'invite', 'stored', 'install'].includes(mode)) {
    throw new Error('Expected test mode: all, backend, dashboard, admin-errors, invite, stored or install.');
  }
  if (mode === 'install' ? args.some(arg => arg !== '--with-deps') :
      !['all', 'backend'].includes(mode) && args.length) {
    throw new Error('Only full test runs accept Jest arguments; install accepts --with-deps.');
  }
  if (mode === 'all' || mode === 'backend') {
    console.log('[tests] Running mandatory secret scanner CLI regressions with synthetic fixtures.');
    runNode(['--test', 'scripts/__tests__/check-secrets.test.mjs'], appDirectory);
    console.log('[tests] Running the e2e lock regressions with real processes.');
    runNode(['--test', 'e2e/__tests__/lock.test.mjs', 'e2e/__tests__/watchdog.test.mjs', 'e2e/__tests__/http.test.mjs',
      'e2e/__tests__/metro-watch.test.mjs', 'e2e/__tests__/junit.test.mjs', 'e2e/__tests__/midnight.test.mjs',
      'e2e/__tests__/native.test.mjs', 'e2e/__tests__/artifacts.test.mjs', 'e2e/__tests__/ink.test.mjs', 'e2e/__tests__/safari.test.mjs',
      'e2e/__tests__/seed-keys.test.mjs'], appDirectory);
    console.log('[tests] Running the App Store pictures\' composer (T-274) and the preview video\'s (T-275, T-289).');
    runNode(['--test', 'e2e/__tests__/store-compose.test.mjs', 'e2e/__tests__/store-seed.test.mjs',
      'e2e/__tests__/store-video.test.mjs', 'e2e/__tests__/store-touches.test.mjs'], appDirectory);
    console.log('[tests] Running the prebuilt frameworks\' dSYMs regressions (T-237).');
    runNode(['--test', 'plugins/prebuilt-dsyms/__tests__/dsyms.test.mjs'], appDirectory);
    console.log('[tests] Running the Pods\' deployment target regressions (T-422).');
    runNode(['--test', 'plugins/pods-deployment-target/__tests__/podfile.test.mjs'], appDirectory);
    console.log('[tests] Running the install postback\'s regressions on a project expo prebuild makes (T-424).');
    runNode(['--test', 'plugins/install-attribution/__tests__/attribution.test.mjs'], appDirectory);
    console.log('[tests] Running Meta\'s SDK\'s regressions on a project expo prebuild makes (T-435).');
    runNode(['--test', 'plugins/meta-sdk/__tests__/meta-sdk.test.mjs'], appDirectory);
  }
  await prepareBrowser({ withDeps: mode === 'install' && args.includes('--with-deps') });
  if (mode === 'all' || mode === 'backend') {
    console.log('[tests] Running Jest. Command-line filters apply only to this stage.');
    runJest(mode === 'all' ? appDirectory : serverDirectory, args, false);
  }
  if (['all', 'backend', 'dashboard'].includes(mode)) {
    console.log('[browser] Running mandatory admin DOM/CSP regression tests.');
    runNode(['--test', '__tests__/browser/ownedFixture.test.mjs',
      '__tests__/browser/adminDashboard.browser.test.mjs', '__tests__/browser/adminRussian.browser.test.mjs']);
  }
  if (['all', 'backend', 'dashboard', 'admin-errors'].includes(mode)) {
    console.log('[browser] Running mandatory admin error/retry/session regression tests.');
    runNode(['--test', '__tests__/browser/adminFailures.browser.test.mjs']);
  }
  if (['all', 'backend', 'invite'].includes(mode)) {
    console.log('[browser] Running mandatory invite fallback/CSP regression tests.');
    runNode(['--test', '__tests__/browser/invitePage.browser.test.mjs']);
  }
  if (['all', 'backend', 'stored'].includes(mode)) {
    console.log('[browser] Running mandatory persisted-content DOM/CSP regression tests.');
    runJest(serverDirectory, [
      '--runInBand', '--runTestsByPath', '__tests__/integration/adminStoredContent.test.js',
    ], true);
  }
} catch (error) {
  console.error(`[tests] ${error.message}`);
  process.exitCode = 1;
}
