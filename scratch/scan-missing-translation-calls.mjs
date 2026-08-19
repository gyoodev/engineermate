import fs from 'fs';
import path from 'path';

const srcDir = path.resolve(process.cwd(), 'src');
const localesDir = path.resolve(srcDir, 'locales');

// Load English locale files
const enLocales = {};
const enFiles = fs.readdirSync(path.join(localesDir, 'en'));
for (const file of enFiles) {
  if (file.endsWith('.json')) {
    const namespace = file.replace('.json', '');
    enLocales[namespace] = JSON.parse(fs.readFileSync(path.join(localesDir, 'en', file), 'utf8'));
  }
}

function getNestedValue(obj, keyPath) {
  const parts = keyPath.split('.');
  let current = obj;
  for (const part of parts) {
    if (current === undefined || current === null || typeof current !== 'object') {
      return undefined;
    }
    current = current[part];
  }
  return current;
}

const missingKeys = [];

function scanFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');

  // Find namespace from useTranslation
  // Examples: useTranslation('admin'), useTranslation('common'), useTranslation(['common', 'admin'])
  const useTranslationMatches = [...content.matchAll(/useTranslation\(\s*['"]([^'"]+)['"]\s*\)/g)];
  const defaultNamespace = useTranslationMatches.length > 0 ? useTranslationMatches[0][1] : 'common';

  // Find all t('key') or t("key") calls
  const tMatches = [...content.matchAll(/\bt\(\s*['"]([^'"]+)['"]/g)];

  for (const match of tMatches) {
    const rawKey = match[1];
    let ns = defaultNamespace;
    let key = rawKey;

    if (rawKey.includes(':')) {
      const parts = rawKey.split(':');
      ns = parts[0];
      key = parts[1];
    }

    if (!enLocales[ns]) {
      missingKeys.push({
        file: path.relative(srcDir, filePath),
        ns,
        key,
        reason: `Namespace "${ns}" does not exist in locales/en/`,
      });
      continue;
    }

    const value = getNestedValue(enLocales[ns], key);
    if (value === undefined) {
      missingKeys.push({
        file: path.relative(srcDir, filePath),
        ns,
        key,
        reason: `Key "${key}" not found in ${ns}.json`,
      });
    }
  }
}

function walkDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      if (file !== 'locales' && file !== 'node_modules') {
        walkDir(fullPath);
      }
    } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
      scanFile(fullPath);
    }
  }
}

walkDir(srcDir);

console.log('--- SCAN RESULTS ---');
console.log(`Total missing/unresolved t() keys found: ${missingKeys.length}`);
console.log(JSON.stringify(missingKeys, null, 2));
