/**
 * Emails the notice of a material change to the privacy policy (T-436: Meta's
 * SDK, from 1.0.3) to every account, once. The text is policyChangeMessage in
 * services/email/messages.js — a short one: that the policy was updated, and
 * the link to it (T-443); who gets it, what "once" rests on and what a
 * failed send comes to are in services/email/policyNotice.js.
 *
 * ONLY THE OWNER RUNS --send, or the monitor on the owner's word: it writes to
 * real people, and a sent email cannot be taken back. The policy is on the
 * site, and 1.0.3 was released on 04.12.2026, before the notice went out.
 *
 *   --dry                      counts the accounts by language; sends nothing
 *   --send --ledger <path>     sends to each account not yet in the ledger
 *
 * The ledger is a file of the owner's, by an absolute path outside the
 * repository (the repository is public): one line per account id the notice
 * was accepted for. Keep it — a run with the same ledger never writes to
 * someone twice; a run with a new, empty one writes to everybody again.
 * --dry takes --ledger too, and then also counts how many are already sent.
 *
 * Neither mode prints an address: only counts, by language.
 *
 * The target comes from the process environment or an explicitly selected
 * absolute SERVER_ENV_FILE, as for the server itself; no .env is discovered
 * from the working directory. --send also needs EMAIL_TRANSPORT=resend with
 * RESEND_API_KEY and EMAIL_FROM:
 *
 *   SERVER_ENV_FILE=/absolute/path/to/server/.env node scripts/policy-notice.mjs --dry
 *   SERVER_ENV_FILE=/absolute/path/to/server/.env node scripts/policy-notice.mjs --send --ledger /absolute/path/policy-notice.jsonl
 *
 * Exit: 0 done; 1 someone is still owed the notice (run --send again) or the
 * run failed; 2 wrong arguments.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import '../config/env.js';
import { parseArgs, runPolicyNotice, UsageError, USAGE } from '../services/email/policyNotice.js';

let args;
try {
  args = parseArgs(process.argv.slice(2));
  const repository = fileURLToPath(new URL('../../../', import.meta.url));
  if (args.ledger !== null && !path.relative(repository, args.ledger).startsWith('..')) {
    throw new UsageError('--ledger must be outside the repository');
  }
} catch (error) {
  if (!(error instanceof UsageError)) throw error;
  console.error(`${error.message}\n${USAGE}`);
  process.exit(2);
}

const { initDatabase } = await import('../database/db.js');
const { emailTransport } = await import('../services/email/transport.js');
let exitCode = 1;
try {
  const db = await initDatabase();
  const { complete } = await runPolicyNotice({ ...args, db, transport: emailTransport(), print: (line) => console.log(line) });
  exitCode = complete ? 0 : 1;
} catch (error) {
  // The message only: an error of the database's driver can carry a row.
  console.error(`Policy notice failed: ${error?.name || 'Error'}: ${error?.message || ''}`);
}
// Ends the database's pool with the process, as scripts/seed-demo.mjs does.
process.exit(exitCode);
