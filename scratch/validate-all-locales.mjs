import fs from 'fs';
import path from 'path';

const localesDir = path.resolve(process.cwd(), 'src', 'locales');
const languages = ['bg', 'de', 'es', 'fr', 'it', 'pt', 'tr', 'ar', 'zh', 'ja'];
const enDir = path.join(localesDir, 'en');

function getAllKeys(obj, prefix = '') {
  let keys = [];
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      keys = keys.concat(getAllKeys(value, fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  return keys;
}

const enFiles = fs.readdirSync(enDir).filter(f => f.endsWith('.json'));
console.log(`Found ${enFiles.length} JSON files in English locale.`);

let totalMissing = 0;
let totalExtra = 0;

for (const file of enFiles) {
  const enPath = path.join(enDir, file);
  const enContent = JSON.parse(fs.readFileSync(enPath, 'utf8'));
  const enKeys = new Set(getAllKeys(enContent));

  for (const lang of languages) {
    const langPath = path.join(localesDir, lang, file);
    if (!fs.existsSync(langPath)) {
      console.error(`[MISSING FILE] ${lang}/${file} does not exist!`);
      totalMissing += enKeys.size;
      continue;
    }

    const langContent = JSON.parse(fs.readFileSync(langPath, 'utf8'));
    const langKeys = new Set(getAllKeys(langContent));

    const missing = [...enKeys].filter(k => !langKeys.has(k));
    const extra = [...langKeys].filter(k => !enKeys.has(k));

    if (missing.length > 0) {
      console.warn(`[MISSING KEYS] ${lang}/${file}: ${missing.length} missing keys:`, missing.slice(0, 5));
      totalMissing += missing.length;
    }
    if (extra.length > 0) {
      console.warn(`[EXTRA KEYS] ${lang}/${file}: ${extra.length} extra keys:`, extra.slice(0, 5));
      totalExtra += extra.length;
    }
  }
}

console.log('-------------------------------------------');
console.log(`Validation Complete!`);
console.log(`Total missing keys across all 11 languages: ${totalMissing}`);
console.log(`Total extra keys across all 11 languages: ${totalExtra}`);
