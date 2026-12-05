/**
 * T-436: the notice of a material change to the privacy policy goes to every
 * account once, in its language, and neither mode of the script says an
 * address. Over the SQLite integration fixture and the capture transport;
 * runPolicyNotice is all of scripts/policy-notice.mjs but its arguments, its
 * environment and its database connection.
 */
import { jest } from '@jest/globals';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setupIntegrationDb, closeIntegrationDb } from '../integration/setup.js';

jest.unstable_mockModule('../../config/env.js', () => { throw new Error('Never load .env in tests'); });

const SCRIPT = fileURLToPath(new URL('../../scripts/policy-notice.mjs', import.meta.url));
// 01.12.2026, noon UTC; each run moves the clock itself.
const NOON = Date.parse('2026-12-01T12:00:00.000Z');
const HOUR = 60 * 60 * 1000;

const PEOPLE = [
  { email: 'anna@people.invalid', locale: 'en', identity: 'verified' },
  { email: 'boris@people.invalid', locale: 'ru', identity: 'verified' },
  { email: 'carmen@people.invalid', locale: 'es', identity: 'verified' },
  { email: 'dieter@people.invalid', locale: 'de', identity: 'verified' },
  // A language the app does not have, and none at all: English.
  { email: 'emile@people.invalid', locale: 'fr', identity: 'verified' },
  { email: 'fatima@people.invalid', locale: null, identity: 'verified' },
  // From before email verification: no identity row, the account works.
  { email: 'gleb@people.invalid', locale: 'ru', identity: null },
  // Never confirmed: no session was ever issued, the address may be a stranger's.
  { email: 'stranger@people.invalid', locale: 'en', identity: 'pending' },
  // The demo accounts: nobody reads them.
  { email: 'demo@rehearsly.me', locale: 'en', identity: 'verified' },
  { email: 'maria@demo.rehearsly.me', locale: 'es', identity: null },
];
const WRITTEN_TO = PEOPLE.slice(0, 7).map((person) => person.email).sort();

let db;
let dir;
let ledger;
let capturedEmails;
let emailTransport;
let policyNotice;

beforeAll(async () => {
  db = await setupIntegrationDb();
  ({ capturedEmails, emailTransport } = await import('../../services/email/transport.js'));
  policyNotice = await import('../../services/email/policyNotice.js');
});

beforeEach(() => {
  db.run('DELETE FROM native_email_identities');
  db.run('DELETE FROM native_users');
  for (const person of PEOPLE) {
    const { lastInsertId } = db.run('INSERT INTO native_users (email, first_name, locale) VALUES (?, ?, ?)',
      [person.email, 'Someone', person.locale]);
    if (person.identity === 'verified') {
      db.run(`INSERT INTO native_email_identities (user_id, email, status, verified_at, verified_by)
        VALUES (?, ?, 'verified', '2026-11-01T00:00:00.000Z', 'code')`, [lastInsertId, person.email]);
    } else if (person.identity === 'pending') {
      db.run("INSERT INTO native_email_identities (user_id, email, status) VALUES (?, ?, 'pending')", [lastInsertId, person.email]);
    }
  }
  capturedEmails.length = 0;
  dir = mkdtempSync(path.join(tmpdir(), 'policy-notice-'));
  ledger = path.join(dir, 'kept', 'ledger.jsonl');
});

afterEach(() => rmSync(dir, { recursive: true, force: true }));
afterAll(() => closeIntegrationDb());

const capture = () => emailTransport({ EMAIL_TRANSPORT: 'capture-for-tests' });

async function run(argv, { transport = capture(), at = NOON } = {}) {
  const lines = [];
  const result = await policyNotice.runPolicyNotice({
    ...policyNotice.parseArgs(argv), db, transport, print: (line) => lines.push(line), now: () => new Date(at), pause: 0,
  });
  return { ...result, output: lines.join('\n') };
}

// What must never be printed: an address, or the part of one before the @.
function expectNoAddress(output) {
  expect(output).not.toContain('@');
  // ("demo" is also the report's own word for the accounts it leaves out.)
  for (const person of PEOPLE) {
    const name = person.email.split('@')[0];
    if (name !== 'demo') expect(output).not.toContain(name);
  }
  expect(output).not.toMatch(/people\.invalid|rehearsly\.me/);
}

describe('--dry', () => {
  test('prints the number of recipients by language, no address, and sends nothing', async () => {
    const { output, byLanguage, skipped } = await run(['--dry']);
    expect(output.split('\n')).toEqual([
      'Policy notice policy-2026-12-meta — dry run, nothing is sent',
      'Recipients: 7',
      '  en: 3',
      '  ru: 2',
      '  es: 1',
      '  de: 1',
      'Not written to: 3 (address never confirmed: 1, demo accounts: 2)',
    ]);
    expectNoAddress(output);
    expect(byLanguage.en.recipients).toBe(3);
    expect(skipped).toEqual({ unconfirmed: 1, demo: 2 });
    expect(capturedEmails).toHaveLength(0);
    // A dry run writes nothing either.
    expect(existsSync(ledger)).toBe(false);
  });

  test('with the ledger, also counts how many are already sent', async () => {
    await run(['--send', '--ledger', ledger]);
    capturedEmails.length = 0;
    const { output } = await run(['--dry', '--ledger', ledger]);
    expect(output).toContain('  en: 3, of them already sent: 3');
    expect(output).toContain('  de: 1, of them already sent: 1');
    expectNoAddress(output);
    expect(capturedEmails).toHaveLength(0);
  });

  test('needs no email provider', async () => {
    const { output } = await run(['--dry'], { transport: emailTransport({}) });
    expect(output).toContain('Recipients: 7');
  });
});

describe('--send', () => {
  test('writes once to every account with a usable address, in its language, and reports counts only', async () => {
    const { output, complete } = await run(['--send', '--ledger', ledger]);
    expect(capturedEmails.map((mail) => mail.to).sort()).toEqual(WRITTEN_TO);
    const subjectOf = (email) => capturedEmails.find((mail) => mail.to === email).subject;
    expect(subjectOf('anna@people.invalid')).toBe('Rehearsly’s privacy policy is changing');
    expect(subjectOf('boris@people.invalid')).toBe('Изменения в политике конфиденциальности Rehearsly');
    expect(subjectOf('carmen@people.invalid')).toBe('Cambios en la política de privacidad de Rehearsly');
    expect(subjectOf('dieter@people.invalid')).toBe('Die Datenschutzerklärung von Rehearsly ändert sich');
    expect(subjectOf('emile@people.invalid')).toBe('Rehearsly’s privacy policy is changing');
    expect(subjectOf('fatima@people.invalid')).toBe('Rehearsly’s privacy policy is changing');
    // One key per person: the provider drops a repeat of a request it has seen.
    const keys = capturedEmails.map((mail) => mail.idempotencyKey);
    expect(new Set(keys).size).toBe(7);
    for (const key of keys) expect(key).toMatch(/^rehearsly-policy-2026-12-meta-\d+$/);

    expect(complete).toBe(true);
    expect(output).toContain('  en: sent now 3, sent before 0, refused 0, no answer 0, left alone 0');
    expect(output).toContain('Total: sent now 7, sent before 0, refused 0, no answer 0, left alone 0');
    expect(output).toContain('Not written to: 3 (address never confirmed: 1, demo accounts: 2)');
    expectNoAddress(output);
  });

  test('a second run writes to nobody', async () => {
    await run(['--send', '--ledger', ledger]);
    expect(capturedEmails).toHaveLength(7);
    capturedEmails.length = 0;

    const { output, complete } = await run(['--send', '--ledger', ledger], { at: NOON + 30 * 24 * HOUR });
    expect(capturedEmails).toHaveLength(0);
    expect(complete).toBe(true);
    expect(output).toContain('Total: sent now 0, sent before 7, refused 0, no answer 0, left alone 0');
    expectNoAddress(output);
  });

  test('the ledger holds account ids, never an address', async () => {
    await run(['--send', '--ledger', ledger]);
    const written = readFileSync(ledger, 'utf8');
    expectNoAddress(written);
    const lines = written.trim().split('\n').map((line) => JSON.parse(line));
    expect(lines).toHaveLength(7);
    for (const line of lines) {
      expect(Object.keys(line).sort()).toEqual(['at', 'notice', 'outcome', 'user']);
      expect(line).toMatchObject({ notice: 'policy-2026-12-meta', outcome: 'sent', at: '2026-12-01T12:00:00.000Z' });
    }
  });

  test('an account created after the first run is the only one the second writes to', async () => {
    await run(['--send', '--ledger', ledger]);
    capturedEmails.length = 0;
    db.run("INSERT INTO native_users (email, first_name, locale) VALUES ('late@people.invalid', 'Late', 'de')");
    const { output } = await run(['--send', '--ledger', ledger]);
    expect(capturedEmails.map((mail) => mail.to)).toEqual(['late@people.invalid']);
    expect(output).toContain('  de: sent now 1, sent before 1, refused 0, no answer 0, left alone 0');
  });

  test('a refusal is not recorded: the next run writes to those people, and only to them', async () => {
    const accepted = capture();
    const refusing = {
      available: true,
      send: (message) => (message.to.startsWith('boris') || message.to.startsWith('carmen')
        ? Promise.resolve({ ok: false, reason: 'HTTP_429' }) : accepted.send(message)),
    };
    const first = await run(['--send', '--ledger', ledger], { transport: refusing });
    expect(first.complete).toBe(false);
    expect(first.output).toContain('Total: sent now 5, sent before 0, refused 2, no answer 0, left alone 0');
    expect(first.output).toContain('Run --send again for the 2 refused or without an answer');
    expectNoAddress(first.output);
    capturedEmails.length = 0;

    const second = await run(['--send', '--ledger', ledger]);
    expect(capturedEmails.map((mail) => mail.to).sort()).toEqual(['boris@people.invalid', 'carmen@people.invalid']);
    expect(second.complete).toBe(true);
    expect(second.output).toContain('Total: sent now 2, sent before 5, refused 0, no answer 0, left alone 0');
  });

  test('no answer: retried under the same key within 23 hours, left alone after — the provider may have sent it', async () => {
    const accepted = capture();
    const silent = {
      available: true,
      send: (message) => (message.to.startsWith('dieter') ? Promise.resolve({ ok: false, reason: 'TIMEOUT' }) : accepted.send(message)),
    };
    const first = await run(['--send', '--ledger', ledger], { transport: silent });
    expect(first.complete).toBe(false);
    expect(first.output).toContain('  de: sent now 0, sent before 0, refused 0, no answer 1, left alone 0');
    const firstKey = (id) => `rehearsly-policy-2026-12-meta-${id}`;
    const dieter = db.get("SELECT id FROM native_users WHERE email = 'dieter@people.invalid'").id;

    // An hour later the provider is still silent: the 23 hours go on counting from the first time.
    await run(['--send', '--ledger', ledger], { transport: silent, at: NOON + HOUR });
    capturedEmails.length = 0;

    // After 23 hours from the first time nobody is written to: the key may be forgotten.
    const late = await run(['--send', '--ledger', ledger], { at: NOON + 23 * HOUR });
    expect(capturedEmails).toHaveLength(0);
    expect(late.output).toContain('  de: sent now 0, sent before 0, refused 0, no answer 0, left alone 1');
    expect(late.output).toContain('Look in the provider\'s log');
    expectNoAddress(late.output);

    // Within them, the retry carries the same key, and an accepted one is final.
    const soon = await run(['--send', '--ledger', ledger], { at: NOON + 22 * HOUR });
    expect(capturedEmails.map((mail) => [mail.to, mail.idempotencyKey])).toEqual([['dieter@people.invalid', firstKey(dieter)]]);
    expect(soon.complete).toBe(true);
    capturedEmails.length = 0;
    await run(['--send', '--ledger', ledger], { at: NOON + 48 * HOUR });
    expect(capturedEmails).toHaveLength(0);
  });

  test('without an email provider nothing is sent and nothing is recorded', async () => {
    await expect(run(['--send', '--ledger', ledger], { transport: emailTransport({}) })).rejects.toThrow(/No email provider/);
    expect(capturedEmails).toHaveLength(0);
    expect(existsSync(ledger)).toBe(false);
  });
});

// T-442: on production the demo is not seed-demo.mjs's. App Review signs in as
// review@rehearsly.me, and its cast is review+<name>@rehearsly.me — seven of the
// 17 recipients of the dry run of 05.12.2026.
describe('the App Review demo accounts', () => {
  const REVIEW = [
    'review@rehearsly.me',
    'review+laura@rehearsly.me',
    'review+marco.rossi@rehearsly.me',
    // Any case: an address is kept as it was typed.
    'Review@Rehearsly.me',
    'REVIEW+Anna@REHEARSLY.ME',
    'Pablo@Demo.Rehearsly.me',
  ];
  // Read by somebody: another mailbox of the domain, and what only looks like the demo.
  const READ = [
    'support@rehearsly.me',
    'reviewer@rehearsly.me',
    'preview@rehearsly.me',
    'review.laura@rehearsly.me',
    'review+laura@people.invalid',
    'review@rehearsly.me.people.invalid',
  ];

  beforeEach(() => {
    for (const email of [...REVIEW, ...READ]) {
      const { lastInsertId } = db.run('INSERT INTO native_users (email, first_name, locale) VALUES (?, ?, ?)', [email, 'Someone', 'en']);
      db.run(`INSERT INTO native_email_identities (user_id, email, status, verified_at, verified_by)
        VALUES (?, ?, 'verified', '2026-11-01T00:00:00.000Z', 'code')`, [lastInsertId, email]);
    }
  });

  test('--dry counts them as demo accounts, and the rest of the domain as recipients', async () => {
    const { output, skipped } = await run(['--dry']);
    expect(skipped).toEqual({ unconfirmed: 1, demo: 2 + REVIEW.length });
    expect(output).toContain(`Recipients: ${7 + READ.length}`);
    expect(output).toContain(`Not written to: ${3 + REVIEW.length} (address never confirmed: 1, demo accounts: ${2 + REVIEW.length})`);
    expect(output).not.toContain('@');
  });

  test('--send writes to none of them, and to every other address', async () => {
    const { output, skipped, complete } = await run(['--send', '--ledger', ledger]);
    const written = capturedEmails.map((mail) => mail.to);
    for (const email of REVIEW) expect(written).not.toContain(email);
    expect([...written].sort()).toEqual([...WRITTEN_TO, ...READ].sort());
    expect(skipped.demo).toBe(2 + REVIEW.length);
    expect(complete).toBe(true);
    expect(output).toContain(`demo accounts: ${2 + REVIEW.length})`);
    // Nor are they in the ledger: a demo account is owed nothing.
    expect(readFileSync(ledger, 'utf8').trim().split('\n')).toHaveLength(7 + READ.length);
  });
});

describe('the notice', () => {
  const ACCOUNT = { en: 'your App Store account', ru: 'учётной записи App Store', es: 'tu cuenta de Apple', de: 'deines Apple Accounts' };
  const AVAILABILITY = { en: 'availability', ru: 'занятость', es: 'disponibilidad', de: 'Verfügbarkeit' };
  const CLOSED = { en: /opened and closed/, ru: /открывают и закрывают/, es: /se abre y se cierra/, de: /geöffnet und geschlossen/ };

  test.each(['en', 'ru', 'es', 'de'])('%s says what changes, from which version, and where the policy is', async (lang) => {
    const { policyChangeMessage } = await import('../../services/email/messages.js');
    const message = policyChangeMessage({ to: 'someone@people.invalid', locale: lang });
    expect(message.to).toBe('someone@people.invalid');
    expect(message.subject).toContain('Rehearsly');
    for (const said of ['1.0.3', 'Meta', 'Facebook', 'Instagram', 'IP', 'https://rehearsly.me/privacy', 'support@rehearsly.me']) {
      expect(message.text).toContain(said);
    }
    // The country is the account's with Apple, by Apple's name for it in each
    // language as the native editors gave it (natives-<lang>.md).
    expect(message.text).toContain(ACCOUNT[lang]);
    // What Meta does not receive includes availability, and the SDK also
    // reports the app being closed (E14 of natives-round2.md).
    expect(message.text).toContain(AVAILABILITY[lang]);
    expect(message.text).toMatch(CLOSED[lang]);
    // The paragraph on the tracking permission (E6) is the policy's alone.
    expect(message.text).not.toContain('iOS 17');
    // Plain text, nothing left unfilled.
    expect(message.text).not.toMatch(/<[a-z]|\$\{|undefined/);
  });

  // What makes the change material to the reader: Meta does not work only for
  // us, it uses what it receives for its own purposes and its terms let it link
  // that to people who use its products. The notice says so in the policy's own
  // words — each sentence or phrase below must stand, character for character,
  // both in the email and in that language's part of the policy. They are the
  // ones the native editors list as shared in audit/evidence/T-436/natives-<lang>.md.
  const OWN_USE = {
    en: [
      'Unlike the other companies we rely on, Meta does not work only for us.',
      'It prepares reports on our ads for us, and it also uses what it receives for its own purposes: to measure, target and deliver ads, to personalize what it shows people, and to secure and improve its products.',
      'Meta’s terms allow it to link what it receives to people who use Facebook, Instagram or other Meta products.',
    ],
    ru: [
      'Meta работает не только на нас',
      'использует полученное и в собственных целях',
      'чтобы оценивать, подбирать и показывать рекламу',
      'Её условия позволяют связывать полученное с людьми, которые пользуются Facebook, Instagram или другими продуктами Meta.',
    ],
    es: [
      'A diferencia de nuestros demás proveedores, Meta no trabaja solo para nosotros.',
      'Elabora para nosotros los informes sobre nuestros anuncios, pero además usa lo que recibe para sus propios fines: medir, segmentar y mostrar anuncios, personalizar lo que muestra a las personas, y proteger y mejorar sus productos.',
      'Sus condiciones le permiten asociar lo que recibe con personas que usan Facebook, Instagram u otros productos de Meta.',
    ],
    de: [
      'Anders als unsere übrigen Dienstleister arbeitet Meta nicht nur für uns.',
      'Meta nutzt das Erhaltene auch für eigene Zwecke: um Werbung zu messen, auszurichten und auszuspielen, um zu personalisieren, was Menschen angezeigt wird, und um seine Produkte zu schützen und zu verbessern.',
      'Nach seinen Bedingungen darf Meta das Erhaltene Personen zuordnen, die Facebook, Instagram oder andere Meta-Produkte nutzen.',
    ],
  };

  test.each(['en', 'ru', 'es', 'de'])('%s says that Meta also uses what it receives for its own purposes, as the policy does', async (lang) => {
    const { policyChangeMessage } = await import('../../services/email/messages.js');
    const { text } = policyChangeMessage({ to: 'someone@people.invalid', locale: lang });
    const page = readFileSync(fileURLToPath(new URL('../../public/privacy.html', import.meta.url)), 'utf8');
    const start = page.indexOf(`<h2 id="meta-${lang}"`);
    expect(start).toBeGreaterThan(-1);
    const next = page.indexOf('<h2', start + 1);
    const section = page.slice(start, next === -1 ? undefined : next).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    for (const phrase of OWN_USE[lang]) {
      expect(text).toContain(phrase);
      expect(section).toContain(phrase);
    }
  });

  test('each language has its own text', async () => {
    const { policyChangeMessage } = await import('../../services/email/messages.js');
    const texts = ['en', 'ru', 'es', 'de'].map((locale) => policyChangeMessage({ to: 'a@people.invalid', locale }).text);
    expect(new Set(texts).size).toBe(4);
  });
});

describe('the script’s arguments', () => {
  test.each([
    [[], /exactly one of --dry and --send/],
    [['--dry', '--send', '--ledger', '/tmp/x'], /exactly one of --dry and --send/],
    [['--send'], /--send needs --ledger/],
    [['--send', '--ledger', 'ledger.jsonl'], /--ledger must be an absolute path/],
    [['--send', '--ledger'], /unknown argument --ledger/],
    [['--send', '--to', 'someone'], /unknown argument --to/],
  ])('%j is refused', (argv, message) => {
    expect(() => policyNotice.parseArgs(argv)).toThrow(message);
  });

  test('accepts --dry, --dry with a ledger, and --send with one', () => {
    expect(policyNotice.parseArgs(['--dry'])).toEqual({ mode: 'dry', ledger: null });
    expect(policyNotice.parseArgs(['--dry', '--ledger=/tmp/l.jsonl'])).toEqual({ mode: 'dry', ledger: '/tmp/l.jsonl' });
    expect(policyNotice.parseArgs(['--send', '--ledger', '/tmp/l.jsonl'])).toEqual({ mode: 'send', ledger: '/tmp/l.jsonl' });
  });

  // The script itself, in a child process with an empty environment: wrong
  // arguments end it before any database is opened, and a ledger inside the
  // repository — which is public — is refused.
  const script = (argv) => spawnSync(process.execPath, [SCRIPT, ...argv], {
    cwd: dir, env: { PATH: process.env.PATH, HOME: dir }, encoding: 'utf8', timeout: 20000,
  });

  test('the script exits 2 with the usage on wrong arguments', () => {
    const result = script(['--send']);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('--send needs --ledger');
    expect(result.stderr).toContain('usage:');
    expect(result.stdout).toBe('');
  });

  test('the script refuses a ledger inside the repository', () => {
    const inside = path.join(path.dirname(SCRIPT), 'ledger.jsonl');
    const result = script(['--send', '--ledger', inside]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('--ledger must be outside the repository');
    expect(existsSync(inside)).toBe(false);
  });

  test('the script sends nothing without a database it was pointed at', () => {
    const result = script(['--send', '--ledger', ledger]);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Policy notice failed');
    expect(existsSync(ledger)).toBe(false);
  });
});
