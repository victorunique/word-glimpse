import type { ReactElement } from 'react';
import { useGameStore } from '../../app/store/game-store';

interface FaqItem {
  readonly question: string;
  readonly answer: string;
}

const FAQ_ITEMS: readonly FaqItem[] = [
  {
    question: 'How do I select words on the grid?',
    answer:
      'Always select from the first letter to the last letter in spelling order. You can drag across the grid, tap the first and last letters, or use Arrow keys with Enter or Space. On narrow screens with large Expert boards, switch between Move (to pan) and Select (to drag).',
  },
  {
    question: 'What are the five difficulty levels?',
    answer:
      'Beginner (6x6, right and down), Easy (8x8, right and down), Medium (10x10, right, down, and forward diagonals), Hard (12x12, all 8 directions), and Expert (15x15, all 8 directions).',
  },
  {
    question: 'How do game modes, hints, and scoring work?',
    answer:
      'Classic, Stopwatch, Countdown (60s, 120s, or 180s), and Daily Challenge include 3 shared hints (Random, First Letter, or Targeted) and scoring. Zen mode hides timers and scores and offers unlimited hints. Revealing answers completes the puzzle and marks remaining words as Revealed, without setting a personal best.',
  },
  {
    question: 'How do Daily Challenges and streaks work?',
    answer:
      'Each local calendar day has one shared theme across all five difficulties. Completing or revealing today\'s challenge counts once towards your streak. You can catch up on the previous 30 local calendar days without altering your streak. Your first attempt is kept permanently, while personal best tracks your highest independently solved score.',
  },
  {
    question: 'Are my custom word lists or records uploaded anywhere?',
    answer:
      'No. WordGlimpse has no accounts, no analytics, and no background uploads. All custom lists, saved words, and statistics stay in your browser\'s local storage. Only when you explicitly click "Look up online" inside a Word Card is that single word sent to the public dictionary service.',
  },
  {
    question: 'How do offline play and Backup & Restore work?',
    answer:
      'Once offline files finish preparing (shown as Offline ready in Settings), all 50 built-in themes, daily challenges, and saved words work without an internet connection. Use Export Backup and Restore Backup in Settings to move your records between devices or safeguard them before clearing browser data.',
  },
];

function FaqCard({ item }: { readonly item: FaqItem }): ReactElement {
  return (
    <details className="wg-card p-4">
      <summary className="cursor-pointer text-base font-bold">{item.question}</summary>
      <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
        {item.answer}
      </p>
    </details>
  );
}

export function HelpFaqPage(): ReactElement {
  const reopenOnboarding = useGameStore((s) => s.reopenOnboarding);
  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl">Help &amp; FAQ</h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            British English guide to playing WordGlimpse, offline play, and privacy.
          </p>
        </div>
        <button type="button" onClick={reopenOnboarding} className="wg-btn-secondary px-4 text-sm">
          Quick Guide
        </button>
      </div>
      <div className="flex flex-col gap-3">
        {FAQ_ITEMS.map((item) => (<FaqCard key={item.question} item={item} />))}
      </div>
    </div>
  );
}
