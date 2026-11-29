// Serves the landing worktree's pages through the server's own createApp, over
// HTTPS: the CSP's upgrade-insecure-requests makes WebKit ask for https even on localhost.
import https from 'node:https';
import fs from 'node:fs';
const PORT = 4311;
process.env.BASE_URL = `https://localhost:${PORT}`;
process.env.NODE_ENV = 'development';
const { createApp } = await import('/Users/vadimfertik/Desktop/reh_app-landing/rehearsal-calendar-native/server/app.js');
https.createServer({ key: fs.readFileSync(new URL('./key.pem', import.meta.url)), cert: fs.readFileSync(new URL('./cert.pem', import.meta.url)) }, createApp())
  .listen(PORT, '127.0.0.1', () => console.log('listening', PORT));
