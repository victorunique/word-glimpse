import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { formatLocalDateKey } from '../src/adapters/clock';
import { DIFFICULTY_ORDER } from '../src/domain/content/difficulty';
import {
  validateThemeContent,
  type Lexeme,
  type Theme,
} from '../src/domain/content/validator';
import { addCalendarDays } from '../src/domain/daily/calendar-date';
import { buildDailyPuzzleSpec, resolveDailyThemeId } from '../src/domain/daily/schedule';
import { generatePuzzle } from '../src/domain/generator/generator';
import { GENERATOR_VERSION, RULES_VERSION } from '../src/domain/generator/types';

interface ContentBundle {
  readonly contentVersion: string;
  readonly themes: readonly Theme[];
  readonly lexemes: readonly Lexeme[];
}

function verifyDailySchedule(themeOrder: readonly string[], contentVersion: string): boolean {
  const themeIdSet = new Set(themeOrder);
  const todayKey = formatLocalDateKey(new Date());
  let scheduleDaysVerified = 0;
  let ok = true;
  for (let offset = -30; offset <= 365; offset += 1) {
    const dateKey = addCalendarDays(todayKey, offset);
    const themeId = resolveDailyThemeId(dateKey, themeOrder);
    const spec = buildDailyPuzzleSpec(dateKey, 'medium', themeId, contentVersion);
    if (!themeIdSet.has(themeId) || spec.dateKey !== dateKey) {
      ok = false;
      console.error(`  [SCHEDULE FAIL] ${dateKey} mapped to invalid theme ${themeId}`);
    } else {
      scheduleDaysVerified += 1;
    }
  }
  console.log(`Daily schedule pre-verified for ${String(scheduleDaysVerified)} consecutive days (-30..+365).`);
  return ok;
}

function main(): void {
  const bundlePath = resolve(process.cwd(), 'src/assets/content/c4-themes.json');
  const raw = readFileSync(bundlePath, 'utf8');
  const bundle = JSON.parse(raw) as ContentBundle;
  const lexemeMap = new Map(bundle.lexemes.map((lex) => [lex.lexemeId, lex]));

  let hasErrors = false;
  let puzzlesVerified = 0;
  console.log(
    `Validating content bundle ${bundle.contentVersion} (${String(bundle.themes.length)} themes, ${String(bundle.lexemes.length)} lexemes)`,
  );

  for (const theme of bundle.themes) {
    const report = validateThemeContent(theme, lexemeMap, {
      minWords: 100,
      checkLearningFields: true,
    });
    const b = report.buckets;
    console.log(
      `  [${report.valid ? 'OK' : 'FAIL'}] ${theme.themeId}: ${String(report.uniqueWordCount)} words ` +
        `(Beg:${String(b.beginner)} Easy:${String(b.easy)} Med:${String(b.medium)} Hard:${String(b.hard)} Exp:${String(b.expert)})`,
    );
    if (!report.valid) {
      hasErrors = true;
      for (const err of report.errors) {
        console.error(`    - ${err}`);
      }
      continue;
    }

    const themeLexemes = theme.lexemeIds
      .map((id) => lexemeMap.get(id))
      .filter((l): l is Lexeme => Boolean(l));
    for (const difficulty of DIFFICULTY_ORDER) {
      const gen = generatePuzzle(
        {
          puzzleId: `verify-${theme.themeId}-${difficulty}`,
          seed: `c2-verify-${theme.themeId}-${difficulty}`,
          source: 'builtin',
          themeIds: [theme.themeId],
          difficulty,
          rulesVersion: RULES_VERSION,
          generatorVersion: GENERATOR_VERSION,
          contentVersion: bundle.contentVersion,
        },
        themeLexemes,
      );
      if (!gen.ok) {
        hasErrors = true;
        console.error(`    - [SOLVE FAIL] ${theme.themeId}/${difficulty}: ${gen.message}`);
      } else {
        puzzlesVerified += 1;
      }
    }
  }

  if (!verifyDailySchedule(bundle.themes.map((t) => t.themeId), bundle.contentVersion)) {
    hasErrors = true;
  }
  console.log(`Independent solver verified ${String(puzzlesVerified)} puzzles across all themes and difficulties.`);
  if (hasErrors) {
    process.exitCode = 1;
  }
}

main();
