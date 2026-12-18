import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const FORBIDDEN_PATTERNS: readonly { name: string; regex: RegExp }[] = [
  { name: 'script tag', regex: /<script[\s>]/i },
  { name: 'inline event handler', regex: /\son[a-z]+\s*=/i },
  { name: 'external resource', regex: /(href|src|url)\s*[=(]\s*['"]?https?:\/\//i },
  { name: 'javascript URI', regex: /javascript:/i },
  { name: 'foreignObject', regex: /<foreignObject[\s>]/i },
];

function checkSvgDirectory(dir: string): string[] {
  const errors: string[] = [];
  const entries = readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      errors.push(...checkSvgDirectory(full));
      continue;
    }
    if (!entry.name.endsWith('.svg')) {
      continue;
    }
    const content = readFileSync(full, 'utf8');
    if (!content.includes('viewBox=')) {
      errors.push(`${entry.name}: missing viewBox attribute`);
    }
    for (const rule of FORBIDDEN_PATTERNS) {
      if (rule.regex.test(content)) {
        errors.push(`${entry.name}: forbidden ${rule.name}`);
      }
    }
  }
  return errors;
}

function main(): void {
  const svgDir = resolve(process.cwd(), 'src/assets/illustrations');
  const errors = checkSvgDirectory(svgDir);
  if (errors.length > 0) {
    for (const err of errors) {
      console.error(`[ASSET FAIL] ${err}`);
    }
    process.exitCode = 1;
    return;
  }
  console.log('Asset validation passed: all SVGs have viewBox and zero forbidden patterns.');
}

main();
