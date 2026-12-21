import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';

const read = file => readFileSync(file, 'utf8');
const languages = [...read('src/hooks/use-translation.tsx').matchAll(/code:\s*['"](\w+)['"]/g)].map(m => m[1]);
const namespaces = readdirSync('src/locales/en').filter(f => f.endsWith('.json')).map(f => f.slice(0, -5));
const issues = new Set();
const load = (lang, ns) => JSON.parse(read(`src/locales/${lang}/${ns}.json`));
const english = Object.fromEntries(namespaces.map(ns => [ns, load('en', ns)]));
const slots = s => (s.match(/\{\{[\w.-]+\}\}/g) || []).sort().join();
function check(reference, value, path) {
  if (typeof reference === 'string') {
    if (typeof value !== 'string' || !value.trim()) issues.add(`Missing text: ${path}`);
    else if (slots(reference) !== slots(value)) issues.add(`Placeholders: ${path} ${slots(reference)} != ${slots(value)}`);
    else if (/[▁�⁇]|<unk>/.test(value)) issues.add(`Invalid text: ${path}`);
    return;
  }
  if (!value || typeof value !== 'object' || Array.isArray(reference) !== Array.isArray(value)) {
    issues.add(`Missing group or wrong type: ${path}`);
    return;
  }
  for (const [key, child] of Object.entries(reference)) check(child, value[key], `${path}.${key}`);
}
for (const lang of languages) {
  for (const ns of namespaces) {
    try { check(english[ns], load(lang, ns), `${lang}/${ns}`); }
    catch (error) { issues.add(`${lang}/${ns}: ${error.message}`); }
  }
}

// Check the actual hook namespace, including destructured aliases such as
// `const { t: tProfile } = useTranslation('profile')`.
let calls = 0;
const verify = (ns, key, file) => {
  calls++;
  if (key.split('.').reduce((obj, part) => obj?.[part], english[ns]) === undefined)
    issues.add(`Unknown key: ${ns}.${key} in ${file}`);
};
for (const file of readdirSync('src', { recursive: true }).filter(f => /\.tsx?$/.test(f))) {
  const source = read(join('src', file));
  const isWorkbench = file.replaceAll('\\', '/') === 'engineering/tools.ts';
  if (!isWorkbench && !/useTranslation|useUiText|UiText|toolKey=/.test(source)) continue;
  const root = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const bindings = new Map();
  function verifyUi(key) {
    calls++;
    // Unlike namespaced keys, these strings can contain literal periods.
    if (english.ui.strings[key] !== key) issues.add(`Unknown UI text: ${key} in ${file}`);
  }
  function visit(node) {
    if (ts.isVariableDeclaration(node) && ts.isObjectBindingPattern(node.name) &&
        node.initializer && ts.isCallExpression(node.initializer) && node.initializer.expression.getText() === 'useTranslation') {
      const ns = node.initializer.arguments[0]?.text;
      if (!english[ns]) issues.add(`Unknown namespace: ${ns} in ${file}`);
      for (const el of node.name.elements) {
        if ((el.propertyName || el.name).getText() === 't') bindings.set(el.name.getText(), ns);
      }
    }
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
      if (isWorkbench && node.expression.text === 'add') {
        const [, title, fields, formula] = node.arguments;
        // The solver definitions are used dynamically by search and Workbench.
        // Numeric units and identifiers such as Kp and PT100 are language neutral.
        if (title && ts.isStringLiteralLike(title) && /[a-z]{3}/i.test(title.text)) verifyUi(title.text);
        if (formula && ts.isStringLiteralLike(formula)) verifyUi(formula.text);
        if (fields && ts.isObjectLiteralExpression(fields)) {
          for (const field of fields.properties) {
            const name = field.name?.text;
            if (name && /[a-z]{2}/.test(name)) verifyUi(name);
          }
        }
      }
      const key = node.arguments[0];
      if (key && ts.isStringLiteralLike(key)) {
        if (node.expression.text === 'ui') verifyUi(key.text);
        else if (bindings.has(node.expression.text)) verify(bindings.get(node.expression.text), key.text, file);
      }
    }
    if (ts.isJsxElement(node) && node.openingElement.tagName.getText() === 'UiText')
      for (const child of node.children) if (ts.isJsxText(child)) verifyUi(child.text.trim());
    if (ts.isJsxAttribute(node) && node.name.getText() === 'toolKey' && node.initializer && ts.isStringLiteral(node.initializer))
      verify('tools', `toolHelp.tools.${node.initializer.text}`, file);
    if (ts.isPropertyAssignment(node) && ts.isStringLiteral(node.initializer)) {
      const property = node.name.getText();
      const key = node.initializer.text;
      if (property === 'labelKey' || property === 'titleKey') {
        const ns = /useTranslation\(['"](\w+)/.exec(source)?.[1];
        if (ns) verify(ns, key, file);
      }
      if (property === 'id' && node.parent.properties.some(p => p.name?.getText() === 'href')) {
        const section = file.replaceAll('\\', '/').split('/')[1];
        if (section === 'mateplus') {
          verify('mateplus', `tools.${key}.title`, file);
          verify('mateplus', `tools.${key}.description`, file);
        } else if (section === 'electrical' || section === 'maintenance') {
          const ns = section === 'electrical' ? 'calculators' : 'maintenance';
          verify(ns, key, file);
          verify(ns, `${key}Desc`, file);
        }
      }
    }
    if (ts.isVariableDeclaration(node) && node.initializer && ts.isArrayLiteralExpression(node.initializer)) {
      const group = node.name.getText();
      for (const element of node.initializer.elements) {
        if (!ts.isStringLiteral(element)) continue;
        if (group === 'jobTypes' || group === 'areasOfExpertise') {
          const key = element.text.replaceAll(' ', '').replace('&', 'And');
          verify('register', `${group === 'jobTypes' ? 'jobTypes' : 'areas'}.${key}`, file);
        } else if (group === 'categories' && file.includes('unit-converter')) {
          verify('tools', `unitConverter.categories.${element.text}`, file);
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(root);
}
for (const issue of issues) console.error(issue);
console.log(`${languages.length} languages, ${namespaces.length} namespaces, ${calls} source references, ${issues.size} issues`);
if (!languages.length || !calls || issues.size) process.exitCode = 1;
