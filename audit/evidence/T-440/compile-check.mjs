// T-440: do the two modules compile as Objective-C, and does the Swift file
// compile and link against the declaration RehearslyMeta.m makes of it?
//
// Not the app's build: `npm run e2e -- e2e/release/01-launch.yaml` is that,
// and in this session its `pod install` could not finish in the ten minutes a
// command gets (the machine was fetching React Native's archives at about
// 60 KB/s). This asks the same compilers for less:
//   1. clang -fsyntax-only on RehearslyMeta.m and RehearslyAttribution.m, for
//      the simulator, Debug (-DDEBUG=1) and Release, with -Wall -Wformat
//      -Werror: React's headers from node_modules/react-native, Meta's three
//      frameworks as an earlier e2e build left them in e2e/.build.
//   2. swiftc builds RehearslyStorefront.swift into an object for a real
//      device (arm64-apple-ios15.1), and clang compiles and links a file that
//      declares the class exactly as RehearslyMeta.m does and calls it — so
//      the class symbol and the selector are the ones Swift made.
//
//   node audit/evidence/T-440/compile-check.mjs
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'rehearsal-calendar-native');
const META = path.join(APP, 'plugins', 'meta-sdk', 'RehearslyMeta.m');
const ATTRIBUTION = path.join(APP, 'plugins', 'install-attribution', 'RehearslyAttribution.m');
const SWIFT = path.join(APP, 'plugins', 'meta-sdk', 'RehearslyStorefront.swift');
const KITS = path.join(APP, 'e2e', '.build', 'Build', 'Products', 'Debug-iphonesimulator', 'XCFrameworkIntermediates');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'rehearsly-t440-'));
let failed = false;

function run(what, command, args) {
  const result = spawnSync(command, args, { encoding: 'utf8', cwd: out });
  const said = command === 'xcrun' && args[0] === 'nm' ? '' : `${result.stdout ?? ''}${result.stderr ?? ''}`.trim();
  console.log(`${result.status === 0 ? 'ok  ' : 'FAIL'} ${what}${said ? `\n${said}` : ''}`);
  if (result.status !== 0) failed = true;
  return result;
}

// <React/…h> as CocoaPods lays React-Core's public headers out: one folder.
// And each header under its own folder's name too (<RCTDeprecation/…h>,
// whose headers sit in RCTDeprecation/Exported).
const headers = path.join(out, 'headers');
function link(folder, entry) {
  const to = path.join(headers, folder, entry.name);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  if (!fs.existsSync(to)) fs.symlinkSync(path.join(entry.parentPath, entry.name), to);
}
for (const root of ['React', 'Libraries', 'ReactCommon', 'ReactApple']) {
  for (const entry of fs.readdirSync(path.join(APP, 'node_modules', 'react-native', root), { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.h')) continue;
    link('React', entry);
    const own = path.basename(entry.parentPath);
    link(own === 'Exported' ? path.basename(path.dirname(entry.parentPath)) : own, entry);
  }
}

const frameworks = ['FBSDKCoreKit', 'FBSDKCoreKit_Basics', 'FBAEMKit'].flatMap((kit) => ['-F', path.join(KITS, kit)]);
for (const kit of ['FBSDKCoreKit', 'FBSDKCoreKit_Basics', 'FBAEMKit']) {
  if (!fs.existsSync(path.join(KITS, kit, `${kit}.framework`))) {
    console.log(`FAIL no ${kit}.framework under ${KITS}: an e2e build must have been made on this machine`);
    failed = true;
  }
}
const clang = ['-sdk', 'iphonesimulator', 'clang', '-fsyntax-only', '-fobjc-arc', '-fmodules', '-target', 'arm64-apple-ios15.1-simulator',
  '-Wall', '-Wformat', '-Wformat-security', '-Werror', '-I', path.join(out, 'headers'), ...frameworks];
for (const [name, define] of [['Debug', ['-DDEBUG=1']], ['Release', []]]) {
  run(`clang -fsyntax-only RehearslyMeta.m, simulator, ${name}`, 'xcrun', [...clang, ...define, META]);
  run(`clang -fsyntax-only RehearslyAttribution.m, simulator, ${name}`, 'xcrun', [...clang, ...define, ATTRIBUTION]);
}

// The Swift class for a device, and a caller that declares it as RehearslyMeta.m does.
const declared = /@interface RehearslyStorefront : NSObject\n[\s\S]*?@end/.exec(fs.readFileSync(META, 'utf8'));
if (!declared) {
  console.log('FAIL RehearslyMeta.m does not declare RehearslyStorefront');
  failed = true;
} else {
  const caller = path.join(out, 'caller.m');
  fs.writeFileSync(caller, `#import <Foundation/Foundation.h>\n${declared[0]}\nint main(void)\n{\n  [RehearslyStorefront countryWithin:10 completion:^(NSString *country) {}];\n  return 0;\n}\n`);
  const device = ['-sdk', 'iphoneos'];
  run('swiftc: RehearslyStorefront.swift to an object, arm64-apple-ios15.1 (a device)', 'xcrun', [...device, 'swiftc', '-parse-as-library', '-swift-version', '5',
    '-module-name', 'Rehearsly', '-target', 'arm64-apple-ios15.1', '-O', '-c', SWIFT, '-o', path.join(out, 'storefront.o')]);
  run('clang: the caller, with RehearslyMeta.m\'s declaration, to an object', 'xcrun', [...device, 'clang', '-fobjc-arc', '-fmodules', '-target', 'arm64-apple-ios15.1',
    '-Wall', '-Werror', '-c', caller, '-o', path.join(out, 'caller.o')]);
  run('swiftc: both linked into one binary — the class and the selector are found', 'xcrun', [...device, 'swiftc', '-target', 'arm64-apple-ios15.1',
    path.join(out, 'storefront.o'), path.join(out, 'caller.o'), '-o', path.join(out, 'linked')]);
  const symbols = run('nm: the Objective-C class symbol in the Swift object', 'xcrun', ['nm', '-g', path.join(out, 'storefront.o')]);
  const found = /_OBJC_CLASS_\$_RehearslyStorefront/.test(symbols.stdout ?? '');
  console.log(`${found ? 'ok  ' : 'FAIL'} the Swift object defines _OBJC_CLASS_$_RehearslyStorefront`);
  if (!found) failed = true;
}

// 3. The wait, run: the same Swift file built for this Mac and asked with a
// wait of 2 seconds, the main thread held for 4. A command-line tool is no
// App Store app, so what iOS would answer is not shown here — only that one
// answer comes, off the main thread, and no later than the wait. The
// storefront itself is not printed.
const main = path.join(out, 'main.swift');
fs.writeFileSync(main, `import Foundation
let started = Date()
var answers = 0
RehearslyStorefront.country(within: 2) { country in
  answers += 1
  let after = String(format: "%.1f", Date().timeIntervalSince(started))
  print("answered after \\(after) s; on the main thread: \\(Thread.isMainThread); a storefront: \\(country != nil)")
}
Thread.sleep(forTimeInterval: 4)
print("answers in 4 s: \\(answers)")
exit(answers == 1 ? 0 : 1)
`);
run('swiftc: RehearslyStorefront.swift with a caller, for this Mac', 'xcrun', ['swiftc', '-swift-version', '5', '-module-name', 'Wait', SWIFT, main, '-o', path.join(out, 'wait')]);
run('the wait of 2 s, run on this Mac: one answer', path.join(out, 'wait'), []);

fs.rmSync(out, { recursive: true, force: true });
console.log(failed ? 'RESULT: FAILED' : 'RESULT: all compiled');
process.exitCode = failed ? 1 : 0;
