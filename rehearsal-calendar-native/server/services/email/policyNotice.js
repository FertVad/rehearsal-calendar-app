/**
 * The notice of a material change to the privacy policy, to every account,
 * once (T-436). Run by hand through scripts/policy-notice.mjs, by the owner.
 *
 * Who is written to: every account, at its address (native_users.email), in
 * its language. Not written to, and counted apart:
 *   - an account whose address was never confirmed ('pending'): no session was
 *     ever issued to it, and the address may be a stranger's;
 *   - the demo accounts: demo@rehearsly.me and @demo.rehearsly.me (the cast of
 *     scripts/seed-demo.mjs), and production's for App Review (T-442) —
 *     review@rehearsly.me, which the reviewer signs in as, and its cast,
 *     review+<anything>@rehearsly.me. Nobody reads those addresses. Any other
 *     address of rehearsly.me is an account like any.
 *
 * "Once" lives in a ledger: a file of JSON lines the owner keeps outside the
 * repository, one line per person the provider accepted the notice for, by the
 * account's id — no address is written to it. A person in the ledger is not
 * written to again, by any later run. The schema is not touched for a notice
 * that goes out once.
 *
 * What a send can come to (transport.js):
 *   sent     accepted by the provider. In the ledger; never sent again.
 *   refused  the provider said no. Not in the ledger: the next run tries again.
 *   unknown  no answer (timeout, network): the provider may still send it. In
 *            the ledger as 'unknown' with its time. A run within 23 hours tries
 *            again under the same Idempotency-Key, which the provider keeps
 *            for 24 hours, so that retry cannot send a second copy; a later
 *            run leaves the person alone and counts them, for the owner to
 *            look at in the provider's log.
 *
 * Nothing here prints or returns an address: the report is counts by language.
 */
import fs from 'node:fs';
import path from 'node:path';
import { LOCALES } from '../../utils/accountInput.js';
import { language, policyChangeMessage } from './messages.js';

/** Names this notice in the ledger and in the provider's Idempotency-Key. */
export const NOTICE = 'policy-2026-12-meta';

// The provider forgets an Idempotency-Key after 24 hours; an hour is left spare.
const RETRY_UNKNOWN_WITHIN_MS = 23 * 60 * 60 * 1000;
// Under the provider's limit of requests per second.
const PAUSE_MS = 600;

// The demo accounts, by address in any case. Narrower than the admin's "service
// accounts" (services/admin/people.js: the whole of rehearsly.me, and the
// owner's ADMIN_SERVICE_EMAILS), and not the same question: there an account is
// kept out of the figures, here a person would go without a notice the policy
// promises them — another mailbox of the domain (support@) is read by somebody.
const DEMO_ADDRESS = /^(?:demo@rehearsly\.me|review(?:\+[^@]*)?@rehearsly\.me|[^@]+@demo\.rehearsly\.me)$/;
const DEMO = (email) => DEMO_ADDRESS.test(String(email ?? '').trim().toLowerCase());

export class UsageError extends Error {}

export const USAGE = `usage:
  node scripts/policy-notice.mjs --dry [--ledger <absolute path>]
      counts the accounts by language; sends nothing
  node scripts/policy-notice.mjs --send --ledger <absolute path>
      sends the notice once to each account not yet in the ledger`;

/** { mode: 'dry' | 'send', ledger: string | null } from the command line. */
export function parseArgs(argv) {
  let dry = false;
  let send = false;
  let ledger = null;
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (arg === '--dry') dry = true;
    else if (arg === '--send') send = true;
    else if (arg === '--ledger' && typeof argv[index + 1] === 'string') ledger = argv[++index];
    else if (arg.startsWith('--ledger=')) ledger = arg.slice('--ledger='.length);
    else throw new UsageError(`unknown argument ${arg}`);
  }
  if (dry === send) throw new UsageError('give exactly one of --dry and --send');
  if (ledger !== null && !path.isAbsolute(ledger)) throw new UsageError('--ledger must be an absolute path');
  if (send && ledger === null) throw new UsageError('--send needs --ledger');
  return { mode: dry ? 'dry' : 'send', ledger };
}

/** The accounts to write to, and how many are left out and why. */
async function audience(db) {
  const rows = await db.all(
    `SELECT u.id, u.email, u.locale, i.status AS email_status
     FROM native_users u LEFT JOIN native_email_identities i ON i.user_id = u.id
     ORDER BY u.id`
  );
  const recipients = [];
  const skipped = { unconfirmed: 0, demo: 0 };
  for (const row of rows) {
    if (DEMO(row.email)) skipped.demo++;
    else if (row.email_status === 'pending') skipped.unconfirmed++;
    else recipients.push({ id: row.id, email: row.email, language: language(row.locale) });
  }
  return { recipients, skipped };
}

/** The ledger's lines for this notice: account id → { outcome, at }. The last line of an id wins. */
function readLedger(file) {
  const entries = new Map();
  if (file === null || !fs.existsSync(file)) return entries;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    const entry = JSON.parse(line);
    if (entry.notice !== NOTICE) continue;
    // 'sent' is final: nothing after it changes it.
    if (entries.get(entry.user)?.outcome === 'sent') continue;
    entries.set(entry.user, { outcome: entry.outcome, at: entry.at });
  }
  return entries;
}

const counts = (keys) => Object.fromEntries(LOCALES.map((lang) => [lang, Object.fromEntries(keys.map((key) => [key, 0]))]));
const total = (byLanguage, key) => LOCALES.reduce((sum, lang) => sum + byLanguage[lang][key], 0);

/**
 * Count, or send. Prints through `print`; resolves to the counts it printed
 * and `complete`: false when someone is still owed the notice (refused, or no
 * answer) and the run should be repeated.
 */
export async function runPolicyNotice({ mode, ledger, db, transport, print, now = () => new Date(), pause = PAUSE_MS }) {
  const { recipients, skipped } = await audience(db);
  const entries = readLedger(ledger);
  const leftOut = `Not written to: ${skipped.unconfirmed + skipped.demo} (address never confirmed: ${skipped.unconfirmed}, demo accounts: ${skipped.demo})`;

  if (mode === 'dry') {
    const byLanguage = counts(['recipients', 'sent']);
    for (const person of recipients) {
      byLanguage[person.language].recipients++;
      if (entries.get(person.id)?.outcome === 'sent') byLanguage[person.language].sent++;
    }
    print(`Policy notice ${NOTICE} — dry run, nothing is sent`);
    print(`Recipients: ${total(byLanguage, 'recipients')}`);
    for (const lang of LOCALES) {
      const { recipients: all, sent } = byLanguage[lang];
      print(`  ${lang}: ${all}${ledger === null ? '' : `, of them already sent: ${sent}`}`);
    }
    print(leftOut);
    return { byLanguage, skipped, complete: true };
  }

  if (!transport.available) throw new Error('No email provider is configured (EMAIL_TRANSPORT, RESEND_API_KEY, EMAIL_FROM)');
  fs.mkdirSync(path.dirname(ledger), { recursive: true });
  const record = (user, outcome, at) => fs.appendFileSync(ledger, `${JSON.stringify({ notice: NOTICE, user, outcome, at })}\n`);

  const byLanguage = counts(['sent', 'already', 'refused', 'unknown', 'left']);
  let first = true;
  for (const person of recipients) {
    const tally = byLanguage[person.language];
    const before = entries.get(person.id);
    if (before?.outcome === 'sent') { tally.already++; continue; }
    const moment = now();
    if (before?.outcome === 'unknown' && moment.getTime() - new Date(before.at).getTime() >= RETRY_UNKNOWN_WITHIN_MS) {
      tally.left++;
      continue;
    }
    if (!first && pause > 0) await new Promise((resolve) => setTimeout(resolve, pause));
    first = false;
    const result = await transport.send({
      ...policyChangeMessage({ to: person.email, locale: person.language }),
      idempotencyKey: `rehearsly-${NOTICE}-${person.id}`,
    });
    if (result.ok) {
      record(person.id, 'sent', moment.toISOString());
      tally.sent++;
    } else if (result.reason === 'TIMEOUT' || result.reason === 'NETWORK') {
      // The first time without an answer is what the 23 hours count from.
      if (before?.outcome !== 'unknown') record(person.id, 'unknown', moment.toISOString());
      tally.unknown++;
    } else {
      tally.refused++;
    }
  }

  print(`Policy notice ${NOTICE} — sending`);
  for (const lang of LOCALES) {
    const tally = byLanguage[lang];
    print(`  ${lang}: sent now ${tally.sent}, sent before ${tally.already}, refused ${tally.refused}, no answer ${tally.unknown}, left alone ${tally.left}`);
  }
  print(`Total: sent now ${total(byLanguage, 'sent')}, sent before ${total(byLanguage, 'already')}, refused ${total(byLanguage, 'refused')}, no answer ${total(byLanguage, 'unknown')}, left alone ${total(byLanguage, 'left')}`);
  print(leftOut);
  const owed = total(byLanguage, 'refused') + total(byLanguage, 'unknown');
  if (owed > 0) print(`Run --send again for the ${owed} refused or without an answer: nobody the provider accepted is written to twice.`);
  if (total(byLanguage, 'left') > 0) {
    print('"Left alone": no answer came more than 23 hours ago, and the provider may have sent it. Look in the provider\'s log before writing to them by hand.');
  }
  return { byLanguage, skipped, complete: owed === 0 };
}
