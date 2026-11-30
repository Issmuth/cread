import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import type { DailyQuest } from '@/domain';
import { installTestRepositories, testQueryClient } from '@/query/testing';
import { ThemeProvider } from '@/theme/ThemeProvider';

import { QuestRows } from './QuestRows';

const ALL = { includeHiddenElements: true } as const;

beforeEach(async () => {
  await installTestRepositories();
});

const wrap = (ui: ReactNode) => (
  <QueryClientProvider client={testQueryClient()}>
    <ThemeProvider>{ui}</ThemeProvider>
  </QueryClientProvider>
);

describe('QuestRows: the together quest', () => {
  it('names the partner and splits the pages when there is one', async () => {
    const quests: DailyQuest[] = [
      {
        kind: 'readTogether',
        progress: 8,
        target: 30,
        partner: { id: 'iris', name: 'Irisftw', avatar: { kind: 'letter', letter: 'I' } },
        selfProgress: 8,
        partnerProgress: 0,
      } as DailyQuest,
    ];
    await render(wrap(<QuestRows quests={quests} />));
    expect(screen.getByText('Read 30 pages with Irisftw', ALL)).toBeTruthy();
    expect(screen.getByTestId('quest-together-split', ALL)).toBeTruthy();
  });

  it('reads as reading with a friend, without a blank name or split, for a reader with no friend (device review)', async () => {
    await render(wrap(<QuestRows quests={[{ kind: 'readTogether', progress: 0, target: 30 }]} />));
    expect(screen.getByText('Read 30 pages with a friend', ALL)).toBeTruthy();
    expect(screen.queryByTestId('quest-together-split', ALL)).toBeNull();
  });
});
