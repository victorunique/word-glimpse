export type NormaliseFailureReason = 'empty' | 'invalid-characters';

export type NormaliseResult =
  | {
      readonly ok: true;
      readonly display: string;
      readonly gridForm: string;
      readonly lineNumber: number;
    }
  | {
      readonly ok: false;
      readonly raw: string;
      readonly lineNumber: number;
      readonly reason: NormaliseFailureReason;
    };

const STRIPPABLE_PATTERN = /[\s'\u2018\u2019\u2010\u2011\u2013\u2014-]/g;
const ASCII_LETTERS_PATTERN = /^[A-Za-z]+$/;

export function normaliseWord(raw: string, lineNumber: number): NormaliseResult {
  const nfc = raw.normalize('NFC');
  const display = nfc.trim();
  const stripped = display.replace(STRIPPABLE_PATTERN, '');

  if (stripped.length === 0) {
    return { ok: false, raw, lineNumber, reason: 'empty' };
  }
  if (!ASCII_LETTERS_PATTERN.test(stripped)) {
    return { ok: false, raw, lineNumber, reason: 'invalid-characters' };
  }

  return {
    ok: true,
    display,
    gridForm: stripped.toUpperCase(),
    lineNumber,
  };
}
