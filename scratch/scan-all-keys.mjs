import fs from 'fs';
import path from 'path';

function getAllFiles(dir, exts = ['.tsx', '.ts']) {
  let res = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules' && entry.name !== '.next' && entry.name !== '.git') {
        res.push(...getAllFiles(full, exts));
      }
    } else if (exts.includes(path.extname(entry.name))) {
      res.push(full);
    }
  }
  return res;
}

const files = getAllFiles('./src');
const bgLocales = {};
const enLocales = {};

fs.readdirSync('./src/locales/bg').forEach(f => {
  if (f.endsWith('.json')) {
    bgLocales[f.replace('.json', '')] = JSON.parse(fs.readFileSync('./src/locales/bg/' + f, 'utf8'));
  }
});

fs.readdirSync('./src/locales/en').forEach(f => {
  if (f.endsWith('.json')) {
    enLocales[f.replace('.json', '')] = JSON.parse(fs.readFileSync('./src/locales/en/' + f, 'utf8'));
  }
});

function getNested(obj, pathStr) {
  const parts = pathStr.split('.');
  let curr = obj;
  for (const p of parts) {
    if (curr && typeof curr === 'object' && p in curr) {
      curr = curr[p];
    } else {
      return undefined;
    }
  }
  return curr;
}

let missingCalls = [];
files.forEach(f => {
  const content = fs.readFileSync(f, 'utf8');
  // Look for useTranslation('namespace')
  const nsMatches = [...content.matchAll(/useTranslation\(\s*['"]([^'"]+)['"]\s*\)/g)];
  const namespaces = nsMatches.length > 0 ? nsMatches.map(m => m[1]) : ['common'];

  // Look for t('key') or t("key")
  const regex = /t\(\s*['"]([^'"]+)['"]\s*[\),]/g;
  let match;
  while ((match = regex.exec(content)) !== null) {
    const key = match[1];
    let found = false;
    for (const ns of [...namespaces, 'common']) {
      const val = getNested(bgLocales[ns] || {}, key);
      if (val !== undefined) {
        found = true;
        break;
      }
    }
    if (!found) {
      missingCalls.push({ file: f, ns: namespaces[0], key });
    }
  }
});

console.log('Total Missing t() keys in Bulgarian:', missingCalls.length);
const grouped = {};
missingCalls.forEach(m => {
  const k = m.ns + ' -> ' + m.key;
  grouped[k] = (grouped[k] || 0) + 1;
});
console.log(JSON.stringify(grouped, null, 2));
