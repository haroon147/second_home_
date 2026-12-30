// Copies the website's content (web/src/data/*.js) into the app as JSON.
// Run from the repo root after editing the website data:
//   node mobile/tool/export_content.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const data = resolve(here, '../../web/src/data');
const load = (f) => import(pathToFileURL(resolve(data, f)).href);

const [{ clinic }, { services }, { sessionFees, packages }, { team }, { articles, faqs }, { strings }] =
  await Promise.all(['clinic.js', 'services.js', 'fees.js', 'team.js', 'resources.js', 'strings.js'].map(load));

const out = resolve(here, '../assets/data/content.json');
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify({ clinic, services, sessionFees, packages, team, articles, faqs, strings }, null, 1));
console.log('Wrote', out);
