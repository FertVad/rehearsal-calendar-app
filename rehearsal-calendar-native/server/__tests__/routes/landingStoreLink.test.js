/**
 * The landing's "Download on the App Store" buttons carry Apple's campaign
 * link, so App Store Connect counts the installs that came from the site
 * (Analytics → Sources → Campaigns, "landing"). Nothing about the person is in
 * the link: only the provider token, the campaign and the media type. The
 * invitation page has its own campaign, "invite" (routes/invitePage.js).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PUBLIC = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../public');
const LANDING = 'https://apps.apple.com/app/apple-store/id6830809401?pt=129331369&amp;ct=landing&amp;mt=8';

describe.each(['index.html', 'lead.html', 'cast.html'])('%s', (file) => {
  const html = fs.readFileSync(path.join(PUBLIC, file), 'utf8');
  const links = [...html.matchAll(/href="(https:\/\/apps\.apple\.com\/[^"]*)"/g)].map((m) => m[1]);

  test('has App Store buttons', () => {
    expect(links.length).toBeGreaterThan(0);
  });

  test('every App Store link is the landing campaign', () => {
    expect(links).toEqual(links.map(() => LANDING));
  });
});
