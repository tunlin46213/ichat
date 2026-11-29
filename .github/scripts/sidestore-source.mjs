// Writes source.json: an AltStore / SideStore "source" that lists the newest iChat.ipa
// on GitHub Releases. Added once in SideStore (Sources → +), it shows an Update button
// whenever the iOS sideload workflow publishes a new build.
//
// Usage (from the repo root, in the workflow):
//   node .github/scripts/sidestore-source.mjs <ipa path> <build number> <release tag>
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const [ipa, build, tag] = process.argv.slice(2);
if (!ipa || !build || !tag) throw new Error('usage: sidestore-source.mjs <ipa> <build> <tag>');

const repo = process.env.GITHUB_REPOSITORY ?? 'tunlin46213/ichat';
const app = JSON.parse(readFileSync('app.json', 'utf8')).expo;
const [latest] = JSON.parse(readFileSync('src/constants/changelog.json', 'utf8'));
const bytes = readFileSync(ipa);

const notes = latest
  ? [`Build ${latest.build}: ${latest.title}`, ...latest.items.map((item) => `• ${item.text}`)].join('\n')
  : '';

const source = {
  name: 'iChat',
  identifier: 'com.tunlin.ichat.source',
  subtitle: 'Private chat for family and friends',
  website: `https://github.com/${repo}`,
  apps: [
    {
      name: 'iChat',
      bundleIdentifier: app.ios.bundleIdentifier,
      developerName: 'iChat',
      subtitle: 'Chats, calls, Stories and Moments',
      localizedDescription: 'iChat for the people you invite. Sign in with your iChat account.',
      iconURL: `https://raw.githubusercontent.com/${repo}/main/assets/images/icon.png`,
      tintColor: '208AEF',
      category: 'social',
      versions: [
        {
          version: app.version,
          buildVersion: String(build),
          date: new Date().toISOString(),
          localizedDescription: notes,
          downloadURL: `https://github.com/${repo}/releases/download/${tag}/iChat.ipa`,
          size: statSync(ipa).size,
          sha256: createHash('sha256').update(bytes).digest('hex'),
        },
      ],
      appPermissions: { entitlements: [], privacy: {} },
    },
  ],
  news: [],
};

writeFileSync('source.json', JSON.stringify(source, null, 2) + '\n');
console.log(`source.json → ${app.version} (${build}) ${source.apps[0].versions[0].downloadURL}`);
