import fs from 'fs';
import path from 'path';

function getAllFiles(dir, exts = ['.tsx']) {
  let res = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules' && entry.name !== '.next' && entry.name !== '.git' && entry.name !== 'ui') {
        res.push(...getAllFiles(full, exts));
      }
    } else if (exts.includes(path.extname(entry.name))) {
      res.push(full);
    }
  }
  return res;
}

const files = getAllFiles('./src');

files.forEach(f => {
  const content = fs.readFileSync(f, 'utf8');
  const relPath = f.replace(/.*src[\\\/]/, 'src/');
  
  // Find || 'English String' fallbacks
  const fallbacks = [...content.matchAll(/t\(\s*['"][^'"]+['"]\s*\)\s*\|\|\s*['"]([^'"]+)['"]/g)];
  if (fallbacks.length > 0) {
    console.log(`\n[${relPath}] Fallback strings:`);
    fallbacks.forEach(fb => console.log(`  - ${fb[0]}`));
  }
});
