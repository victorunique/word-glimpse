export type DifficultyId = 'beginner' | 'easy' | 'medium' | 'hard' | 'expert';

export type Direction = 'E' | 'W' | 'S' | 'N' | 'SE' | 'SW' | 'NE' | 'NW';

export interface DifficultySpec {
  readonly id: DifficultyId;
  readonly label: string;
  readonly gridSize: number;
  readonly minTargets: number;
  readonly maxTargets: number;
  readonly minLength: number;
  readonly maxLength: number;
  readonly difficultyFactorTenths: number;
  readonly directions: readonly Direction[];
}

const ALL_EIGHT_DIRECTIONS: readonly Direction[] = [
  'E',
  'W',
  'S',
  'N',
  'SE',
  'SW',
  'NE',
  'NW',
];

export const DIFFICULTY_ORDER: readonly DifficultyId[] = [
  'beginner',
  'easy',
  'medium',
  'hard',
  'expert',
];

export const DIFFICULTIES: Readonly<Record<DifficultyId, DifficultySpec>> = {
  beginner: {
    id: 'beginner',
    label: 'Beginner',
    gridSize: 6,
    minTargets: 4,
    maxTargets: 5,
    minLength: 3,
    maxLength: 5,
    difficultyFactorTenths: 10,
    directions: ['E', 'S'],
  },
  easy: {
    id: 'easy',
    label: 'Easy',
    gridSize: 8,
    minTargets: 6,
    maxTargets: 8,
    minLength: 3,
    maxLength: 6,
    difficultyFactorTenths: 11,
    directions: ['E', 'S'],
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    gridSize: 10,
    minTargets: 8,
    maxTargets: 12,
    minLength: 4,
    maxLength: 8,
    difficultyFactorTenths: 12,
    directions: ['E', 'S', 'SE', 'NE'],
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    gridSize: 12,
    minTargets: 12,
    maxTargets: 16,
    minLength: 4,
    maxLength: 10,
    difficultyFactorTenths: 14,
    directions: ALL_EIGHT_DIRECTIONS,
  },
  expert: {
    id: 'expert',
    label: 'Expert',
    gridSize: 15,
    minTargets: 16,
    maxTargets: 22,
    minLength: 5,
    maxLength: 12,
    difficultyFactorTenths: 16,
    directions: ALL_EIGHT_DIRECTIONS,
  },
};

export function getDifficultySpec(id: DifficultyId): DifficultySpec {
  return DIFFICULTIES[id];
}
