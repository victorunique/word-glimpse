import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DIFFICULTY_ORDER, type DifficultyId } from '../src/domain/content/difficulty';
import type { Lexeme, Theme } from '../src/domain/content/validator';
import { generatePuzzle } from '../src/domain/generator/generator';
import { GENERATOR_VERSION, RULES_VERSION } from '../src/domain/generator/types';

interface ContentBundle {
  readonly contentVersion: string;
  readonly themes: readonly Theme[];
  readonly lexemes: readonly Lexeme[];
}

interface FailureRecord {
  readonly themeId: string;
  readonly difficulty: DifficultyId;
  readonly seed: string;
  readonly reason: string;
}

const SEEDS_PER_PAIR = 40;

function runBuiltinStress(
  bundle: ContentBundle,
  lexemeMap: ReadonlyMap<string, Lexeme>,
): { total: number; fallbackUsed: number; failures: FailureRecord[] } {
  let total = 0;
  let fallbackUsed = 0;
  const failures: FailureRecord[] = [];
  for (const theme of bundle.themes) {
    const candidates = theme.lexemeIds.map((id) => lexemeMap.get(id)).filter((l): l is Lexeme => Boolean(l));
    for (const difficulty of DIFFICULTY_ORDER) {
      for (let i = 0; i < SEEDS_PER_PAIR; i += 1) {
        const seed = `stress10k-${theme.themeId}-${difficulty}-${String(i)}`;
        const res = generatePuzzle(
          {
            puzzleId: `s-${theme.themeId}-${difficulty}-${String(i)}`,
            seed,
            source: 'builtin',
            themeIds: [theme.themeId],
            difficulty,
            rulesVersion: RULES_VERSION,
            generatorVersion: GENERATOR_VERSION,
            contentVersion: bundle.contentVersion,
          },
          candidates,
        );
        total += 1;
        if (!res.ok) { failures.push({ themeId: theme.themeId, difficulty, seed, reason: res.message }); }
        else if (res.fallbackUsed) { fallbackUsed += 1; }
      }
    }
  }
  return { total, fallbackUsed, failures };
}

function runMixedAndEdgeChecks(
  bundle: ContentBundle,
  lexemeMap: ReadonlyMap<string, Lexeme>,
): { mixedPassed: number; unsolvableRejected: number } {
  let mixedPassed = 0;
  for (let i = 0; i < 20; i += 1) {
    const tA = bundle.themes[i % bundle.themes.length];
    const tB = bundle.themes[(i + 7) % bundle.themes.length];
    if (!tA || !tB) { continue; }
    const candidates = [...tA.lexemeIds, ...tB.lexemeIds].map((id) => lexemeMap.get(id)).filter((l): l is Lexeme => Boolean(l));
    const difficulty = DIFFICULTY_ORDER[i % DIFFICULTY_ORDER.length] ?? 'medium';
    const res = generatePuzzle(
      {
        puzzleId: `mixed-${String(i)}`,
        seed: `stress-mixed-${String(i)}`,
        source: 'mixed',
        themeIds: [tA.themeId, tB.themeId],
        difficulty,
        rulesVersion: RULES_VERSION,
        generatorVersion: GENERATOR_VERSION,
        contentVersion: bundle.contentVersion,
      },
      candidates,
    );
    if (res.ok) { mixedPassed += 1; }
  }

  let unsolvableRejected = 0;
  for (let i = 0; i < 5; i += 1) {
    const tooFew = generatePuzzle(
      {
        puzzleId: `bad-${String(i)}`,
        seed: `bad-seed-${String(i)}`,
        source: 'custom',
        themeIds: ['custom-bad'],
        difficulty: 'expert',
        rulesVersion: RULES_VERSION,
        generatorVersion: GENERATOR_VERSION,
        contentVersion: bundle.contentVersion,
      },
      [{ lexemeId: 'x1', display: 'cat', gridForm: 'CAT', partOfSpeech: 'noun', ipaGB: '', definition: '', example: '', sourceRef: 'test' }],
    );
    if (!tooFew.ok) { unsolvableRejected += 1; }
  }
  return { mixedPassed, unsolvableRejected };
}

function main(): void {
  const startedAt = Date.now();
  const bundle = JSON.parse(readFileSync(resolve(process.cwd(), 'src/assets/content/c4-themes.json'), 'utf8')) as ContentBundle;
  const lexemeMap = new Map(bundle.lexemes.map((l) => [l.lexemeId, l]));

  const builtin = runBuiltinStress(bundle, lexemeMap);
  const edge = runMixedAndEdgeChecks(bundle, lexemeMap);
  const elapsedMs = Date.now() - startedAt;

  const report = {
    contentVersion: bundle.contentVersion,
    generatorVersion: GENERATOR_VERSION,
    rulesVersion: RULES_VERSION,
    builtinTotal: builtin.total,
    builtinPassed: builtin.total - builtin.failures.length,
    builtinFailures: builtin.failures.length,
    fallbackUsed: builtin.fallbackUsed,
    mixedPassed: edge.mixedPassed,
    unsolvableRejected: edge.unsolvableRejected,
    elapsedMs,
    sampleFailures: builtin.failures.slice(0, 10),
  };

  const outPath = resolve(process.cwd(), 'reports/stress-10k.json');
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(
    `Stress test complete in ${String(elapsedMs)}ms: ${String(report.builtinPassed)}/${String(report.builtinTotal)} built-in passed ` +
      `(fallbacks: ${String(report.fallbackUsed)}), ${String(report.mixedPassed)}/20 mixed passed, ${String(report.unsolvableRejected)}/5 unsolvable cleanly rejected.`,
  );
  if (builtin.failures.length > 0 || edge.mixedPassed < 20 || edge.unsolvableRejected < 5) {
    process.exitCode = 1;
  }
}

main();
