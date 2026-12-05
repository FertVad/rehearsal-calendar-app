// React Native's archives outlive the generated iOS project (T-441): pod
// install downloads them into Pods, prebuild --clean removes Pods, and on
// 02.12.2026 the download alone ran pod install out of its hour. Nothing real
// is run here: prebuild and pod install are fakes that do to the folders what
// React Native 0.81's podspecs do (hermes-utils.rb 224-235, rncore.rb 176-188,
// rndependencies.rb 211-223).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import * as native from '../native.mjs';

const FOLDERS = {
  'hermes-engine-artifacts': 'hermes-ios',
  'ReactNativeCore-artifacts': 'reactnative-core',
  'ReactNativeDependencies-artifacts': 'reactnative-dependencies',
};
const names = (version) => Object.entries(FOLDERS).flatMap(([folder, name]) =>
  ['debug', 'release'].map((configuration) => path.join(folder, `${name}-${version}-${configuration}.tar.gz`)));
const archive = (name) => zlib.gzipSync(Buffer.from(`the archive ${name}`));
const listed = (dir) => (fs.existsSync(dir)
  ? fs.readdirSync(dir, { recursive: true }).map(String).filter((name) => fs.statSync(path.join(dir, name)).isFile()).sort()
  : []);

// On the code before T-441 the module has neither function, and prepareProject
// there takes no fakes — it would run the real prebuild — so each test stops here.
const has = () => {
  assert.equal(typeof native.keepArtifacts, 'function', 'e2e/native.mjs keeps nothing of Pods: no keepArtifacts');
  assert.equal(typeof native.restoreArtifacts, 'function', 'e2e/native.mjs puts nothing back into Pods: no restoreArtifacts');
};

function folders() {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'artifacts-'));
  const pods = path.join(base, 'ios', 'Pods');
  const cache = path.join(base, 'cache');
  const write = (dir, name, data) => { fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true }); fs.writeFileSync(path.join(dir, name), data); };
  return { base, pods, cache, write };
}

test('the three folders go to the cache and come back into a new Pods', () => {
  has();
  const { base, pods, cache, write } = folders();
  for (const name of names('0.81.5')) write(pods, name, archive(name));
  write(pods, 'Pods.xcodeproj/project.pbxproj', 'the project');
  native.keepArtifacts({ pods, cache, version: '0.81.5' });
  assert.deepEqual(listed(cache), names('0.81.5').sort(), 'the six archives, and nothing else of Pods');

  fs.rmSync(path.join(base, 'ios'), { recursive: true });
  const put = native.restoreArtifacts({ pods, cache, version: '0.81.5' });
  assert.deepEqual(put.sort(), names('0.81.5').sort());
  assert.deepEqual(listed(pods), names('0.81.5').sort());
  for (const name of names('0.81.5')) assert.deepEqual(fs.readFileSync(path.join(pods, name)), archive(name), name);
  assert.deepEqual(listed(cache), names('0.81.5').sort(), 'the cache still has them: a Pods removed by hand loses nothing');
});

test('an archive already in Pods is left as it is', () => {
  has();
  const { pods, cache, write } = folders();
  const [first, ...rest] = names('0.81.5');
  for (const name of names('0.81.5')) write(cache, name, archive(name));
  write(pods, first, 'what pod install has there');
  assert.deepEqual(native.restoreArtifacts({ pods, cache, version: '0.81.5' }).sort(), rest.sort());
  assert.equal(fs.readFileSync(path.join(pods, first), 'utf8'), 'what pod install has there');
});

test('a download cut off is not kept: the podspecs\' temporary name, and whatever is not an archive\'s name', () => {
  has();
  const { pods, cache, write } = folders();
  const [whole] = names('0.81.5');
  write(pods, whole, archive(whole));
  // What curl was writing when pod install was stopped.
  write(pods, 'hermes-engine-artifacts/hermes-ios.download', archive('half').subarray(0, 12));
  write(pods, 'ReactNativeCore-artifacts/reactnative-core.download', archive('half').subarray(0, 12));
  write(pods, 'ReactNativeDependencies-artifacts/reactnative-dependencies.download', archive('half').subarray(0, 12));
  write(pods, 'hermes-engine-artifacts/hermes-ios-0.81.5-debug.tar.gz.download', archive('half'));
  write(pods, 'hermes-engine-artifacts/notes.txt', 'not an archive');
  native.keepArtifacts({ pods, cache, version: '0.81.5' });
  assert.deepEqual(listed(cache), [whole]);
});

test('a file with an archive\'s name that is not a whole gzip is not kept: curl saves a server\'s error page too', () => {
  has();
  const { pods, cache, write } = folders();
  const [page, cut, whole] = names('0.81.5');
  write(pods, page, '<html><body>error code: 522</body></html>');
  write(pods, cut, zlib.gzipSync(Buffer.alloc(4096, 'a')).subarray(0, 20));
  write(pods, whole, archive(whole));
  native.keepArtifacts({ pods, cache, version: '0.81.5' });
  assert.deepEqual(listed(cache), [whole]);
});

test('another version\'s archives are removed from the cache, and whatever else is in it', () => {
  has();
  const { pods, cache, write } = folders();
  for (const name of names('0.81.5')) write(cache, name, archive(name));
  write(cache, 'hermes-engine-artifacts/hermes-ios-0.81.5-debug.tar.gz.part', 'a copy cut off');
  write(cache, 'SomethingElse-artifacts/one.tar.gz', archive('one'));
  write(cache, 'stray.txt', 'stray');
  for (const name of names('0.82.0').slice(0, 2)) write(pods, name, archive(name));
  native.keepArtifacts({ pods, cache, version: '0.82.0' });
  assert.deepEqual(listed(cache), names('0.82.0').slice(0, 2).sort());
  assert.deepEqual(native.restoreArtifacts({ pods: path.join(pods, '..', 'Pods2'), cache, version: '0.81.5' }), [], 'nothing of 0.81.5 to put back');
});

// A tree prepareProject can make a project of, and the two steps as fakes.
function project({ version = '0.81.5' } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'artifacts-root-'));
  const write = (file, text) => { fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true }); fs.writeFileSync(path.join(root, file), text); };
  write('app.json', '{}');
  write('package.json', JSON.stringify({ main: 'index.ts' }));
  for (const dir of ['assets', 'locales', 'plugins']) fs.mkdirSync(path.join(root, dir));
  const setVersion = (next) => write('node_modules/react-native/package.json', JSON.stringify({ name: 'react-native', version: next }));
  setVersion(version);
  const dirs = { root, native: path.join(root, 'e2e', '.native'), cache: path.join(root, 'e2e', '.artifacts'), log: path.join(root, 'prepare.log') };
  fs.mkdirSync(path.join(root, 'e2e'));
  const state = { version, downloaded: [], failAfter: Infinity, steps: [] };
  const exec = (command, args, { cwd }) => {
    if (args.includes('prebuild')) {
      // --clean: ios/ anew.
      fs.rmSync(path.join(cwd, 'ios'), { recursive: true, force: true });
      fs.mkdirSync(path.join(cwd, 'ios'));
      return;
    }
    assert.deepEqual([command, ...args], ['pod', 'install']);
    for (const name of names(state.version)) {
      const to = path.join(cwd, 'Pods', name);
      if (fs.existsSync(to)) continue;
      const part = path.join(path.dirname(to), `${FOLDERS[path.dirname(name)]}.download`);
      fs.mkdirSync(path.dirname(to), { recursive: true });
      if (state.downloaded.length >= state.failAfter) {
        fs.writeFileSync(part, archive(name).subarray(0, 12));
        throw new native.MachineError('pod install failed (out of its 3600 s)');
      }
      fs.writeFileSync(part, archive(name));
      fs.renameSync(part, to);
      state.downloaded.push(name);
    }
    fs.mkdirSync(path.join(cwd, 'Rehearsly.xcworkspace'));
  };
  const prepare = (hash) => native.prepareProject({ hash, log: dirs.log, step: (line) => state.steps.push(line), root, native: dirs.native, cache: dirs.cache, exec });
  return { ...dirs, state, prepare, setVersion };
}

test('a second project downloads nothing: prebuild --clean removed Pods, and the archives are back before pod install', () => {
  has();
  const made = project();
  assert.equal(made.prepare('first'), true);
  assert.deepEqual(made.state.downloaded.sort(), names('0.81.5').sort(), 'the first project downloads all six');

  made.state.downloaded = [];
  assert.equal(made.prepare('second'), true);
  assert.deepEqual(made.state.downloaded, [], 'the second project downloaded again');
  assert.deepEqual(listed(path.join(made.native, 'ios', 'Pods')), names('0.81.5').sort());
  assert.equal(fs.readFileSync(path.join(made.native, 'inputs.sha256'), 'utf8'), 'second\n');
  assert.ok(made.state.steps.some((line) => line.includes('6 of 6')), made.state.steps.join('\n'));

  made.state.downloaded = [];
  assert.equal(made.prepare('second'), false, 'the project of the same inputs is kept as before');
});

test('a pod install that fails does not lose what it downloaded: the next project fetches the rest only', () => {
  has();
  const made = project();
  made.state.failAfter = 2;
  assert.throws(() => made.prepare('first'), native.MachineError);
  assert.equal(fs.existsSync(path.join(made.native, 'inputs.sha256')), false, 'a half-made project is not stamped');
  assert.deepEqual(listed(made.cache), names('0.81.5').slice(0, 2).sort(), 'the two whole archives, not the one cut off');

  // The project removed by hand between the runs: the archives are not in it only.
  fs.rmSync(made.native, { recursive: true });
  made.state.failAfter = Infinity;
  made.state.downloaded = [];
  assert.equal(made.prepare('first'), true);
  assert.deepEqual(made.state.downloaded.sort(), names('0.81.5').slice(2).sort());
  assert.deepEqual(listed(made.cache), names('0.81.5').sort());
});

test('another React Native: its archives are downloaded, the old ones leave the cache', () => {
  has();
  const made = project();
  made.prepare('first');
  made.setVersion('0.82.0');
  made.state.version = '0.82.0';
  made.state.downloaded = [];
  made.prepare('second');
  assert.deepEqual(made.state.downloaded.sort(), names('0.82.0').sort());
  assert.deepEqual(listed(made.cache), names('0.82.0').sort());
  assert.deepEqual(listed(path.join(made.native, 'ios', 'Pods')), names('0.82.0').sort());
});
