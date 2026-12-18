import {
  WORD_LIST_KIND,
  WORD_LIST_SCHEMA_VERSION,
  type CustomWordList,
  type WordListJsonDocument,
} from './types';

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

export function sanitiseCsvCell(value: string): string {
  const safe = FORMULA_PREFIX.test(value) ? `'${value}` : value;
  const needsQuote = safe.includes(',') || safe.includes('"') || safe.includes('\n') || safe.includes('\r') || safe !== value;
  if (!needsQuote) {
    return safe;
  }
  return `"${safe.replace(/"/g, '""')}"`;
}

export function exportWordListToCsv(list: CustomWordList): string {
  const lines = ['word,definition,example'];
  for (const entry of list.entries) {
    lines.push(
      [
        sanitiseCsvCell(entry.display),
        sanitiseCsvCell(entry.definition),
        sanitiseCsvCell(entry.example),
      ].join(','),
    );
  }
  return lines.join('\n');
}

export function exportWordListToTxt(list: CustomWordList): string {
  return list.entries.map((e) => e.display).join('\n');
}

export function exportWordListToJson(list: CustomWordList): string {
  const doc: WordListJsonDocument = {
    kind: WORD_LIST_KIND,
    schemaVersion: WORD_LIST_SCHEMA_VERSION,
    name: list.name,
    entries: list.entries.map((e) => {
      const base: { word: string; definition?: string; example?: string } = { word: e.display };
      if (e.definition) { base.definition = e.definition; }
      if (e.example) { base.example = e.example; }
      return base;
    }),
  };
  return JSON.stringify(doc, null, 2);
}

export const CSV_STARTER_TEMPLATE = [
  'word,definition,example',
  'kettle,A container for boiling water,Put the kettle on for tea.',
  'meadow,A field of grass and wild flowers,We walked across the meadow.',
  'harbour,A sheltered place on the coast for boats,The fishing boats returned to harbour.',
  'lantern,A lamp with a transparent case,She carried a lantern down the path.',
].join('\n');

export const JSON_STARTER_TEMPLATE = JSON.stringify(
  {
    kind: WORD_LIST_KIND,
    schemaVersion: WORD_LIST_SCHEMA_VERSION,
    name: 'My British Words',
    entries: [
      { word: 'kettle', definition: 'A container for boiling water.', example: 'Put the kettle on for tea.' },
      { word: 'meadow', definition: 'A field of grass and wild flowers.', example: 'We walked across the meadow.' },
      { word: 'harbour', definition: 'A sheltered place on the coast for boats.', example: 'Boats rested in the harbour.' },
      { word: 'lantern', definition: 'A lamp with a transparent case.', example: 'She carried a lantern.' },
    ],
  },
  null,
  2,
);
