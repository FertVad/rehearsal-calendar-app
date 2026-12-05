/**
 * H03, then T-444: the admin's cards say who uses the app from the days in the
 * app (migration 016), not from sign-ins. The figure was "churn", then "not
 * signed in for 30 days" — but a session renews itself without a sign-in, so
 * someone in the app every day would have counted as gone a month after their
 * last sign-in. DAU and MAU replace it; the sign-in decides nothing. Actual
 * admin handler and authentication, executing actual SQLite SQL with 016's own
 * DDL; only PostgreSQL parameter syntax is translated.
 *
 * "Now" is Wednesday 25 November 2026, 12:00 UTC; everyone is in UTC.
 */
import { jest } from '@jest/globals';
import { readFileSync } from 'node:fs';
import Database from 'better-sqlite3';
import express from 'express';
import request from 'supertest';

let sqlite;
let server;
let adminToken;
const secret = 'h03-admin-secret-fixture-only';
const password = 'h03-admin-password-fixture-only';
const environmentKeys = ['JWT_SECRET', 'ADMIN_JWT_SECRET', 'ADMIN_PASSWORD', 'ADMIN_PASSWORD_HASH'];
const originalEnvironment = Object.fromEntries(environmentKeys.map(key => [key, process.env[key]]));

const database = Object.fromEntries(['get', 'all', 'run'].map(method => [method, (sql, params = []) => {
  const bindings = [];
  const translated = sql.replace(/\$(\d+)/g, (_match, index) => {
    bindings.push(params[Number(index) - 1]);
    return '?';
  });
  return sqlite.prepare(translated)[method](...bindings);
}]));
jest.unstable_mockModule('../../database/db.js', () => ({ default: database, isPostgres: false }));

const NOW = Date.parse('2026-11-25T12:00:00.000Z');
const MIGRATION = readFileSync(new URL('../../migrations/016-usage-statistics.sql', import.meta.url), 'utf8');
const daysAgo = days => new Date(NOW - days * 24 * 60 * 60 * 1000).toISOString();

beforeAll(async () => {
  jest.spyOn(Date, 'now').mockReturnValue(NOW);
  process.env.JWT_SECRET = secret;
  process.env.ADMIN_JWT_SECRET = secret;
  process.env.ADMIN_PASSWORD = password;
  delete process.env.ADMIN_PASSWORD_HASH;
  const { default: adminRoutes } = await import('../../routes/admin.js');
  const app = express();
  app.use(express.json());
  app.use('/admin', adminRoutes);
  await new Promise((resolve, reject) => {
    server = app.listen(0, '127.0.0.1', resolve);
    server.once('error', reject);
  });
  adminToken = (await request(server).post('/admin/api/login').send({ password }).expect(200)).body.token;
});

beforeEach(() => {
  sqlite = new Database(':memory:');
  // The columns the cards read since T-293 decides who counts (service accounts
  // never) and where they came from.
  sqlite.exec(`
    CREATE TABLE native_users (id INTEGER PRIMARY KEY, email TEXT NOT NULL, created_at TEXT NOT NULL, last_login_at TEXT,
      first_name TEXT, last_name TEXT, locale TEXT, timezone TEXT, onboarding_completed INTEGER, password_hash TEXT);
    CREATE TABLE native_projects (id INTEGER PRIMARY KEY, name TEXT, created_at TEXT);
    CREATE TABLE native_project_members (id INTEGER PRIMARY KEY, user_id INTEGER, project_id INTEGER, role TEXT,
      status TEXT, joined_at TEXT, created_at TEXT);
    CREATE TABLE native_rehearsals (id INTEGER PRIMARY KEY, project_id INTEGER, starts_at TEXT);
  `);
  sqlite.exec(MIGRATION);
  const insert = sqlite.prepare('INSERT INTO native_users (id, email, created_at, last_login_at) VALUES (?, ?, ?, ?)');
  const day = sqlite.prepare('INSERT INTO native_usage_days (user_id, day) VALUES (?, ?)');
  // Signed in yesterday, and last in the app 31 dates ago: a sign-in is not use.
  insert.run(1, 'recent@example.test', daysAgo(400), daysAgo(1));
  day.run(1, '2026-10-26');
  // Last signed in 40 days ago and in the app today, on a session that renews
  // itself: "not signed in for 30 days" counted this person as gone.
  insert.run(2, 'renewing@example.test', daysAgo(400), daysAgo(40));
  day.run(2, '2026-11-25');
  // Registered 40 days ago, never signed in since, in the app a week ago.
  insert.run(3, 'never@example.test', daysAgo(40), null);
  day.run(3, '2026-11-18');
  // Registered two days ago, never in the app.
  insert.run(4, 'new@example.test', daysAgo(2), null);
});

afterEach(() => sqlite?.close());

afterAll(async () => {
  jest.restoreAllMocks();
  if (server?.listening) await new Promise((resolve, reject) => {
    server.close(error => error ? reject(error) : resolve());
  });
  for (const key of environmentKeys) {
    if (originalEnvironment[key] === undefined) delete process.env[key];
    else process.env[key] = originalEnvironment[key];
  }
});

test('counts use — the days in the app — and no sign-ins', async () => {
  const response = await request(server).get('/admin/api/stats')
    .set('Authorization', `Bearer ${adminToken}`).expect(200);

  expect(response.body.active).toEqual({ recorded: true, since: '2026-10-26', full: true,
    day: { people: 1, rate: 25 }, month: { people: 2, rate: 50 } });
  expect(response.body).not.toHaveProperty('signIns');
  expect(response.body).not.toHaveProperty('churn');
  expect(response.body.users).toEqual({ total: 4, newThisWeek: 1, newThisMonth: 1 });
});
