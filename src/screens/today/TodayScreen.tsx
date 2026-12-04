/**
 * Today_Screen (10, `#today`, index.html:238-321, Requirement 27): the top bar, the current book well,
 * then the Race block, today's quests, the friends feed, the read-along well and "Your shelf", over
 * the Tab_Bar.
 */
import { memo } from 'react';
import { View } from 'react-native';

import { BlockHead } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { RouteTabBar } from '@/components/navigation';
import { QuerySection } from '@/components/QuerySection';
import { useCopy } from '@/copy';
import type { BookId } from '@/domain';
import { runningRaceOn } from '@/engines/progressViews';
import { GuideTarget } from '@/guide/GuideTarget';
import { useOpen } from '@/navigation';
import { useBook, useQuestBoard, useRaces, useTodaySummary } from '@/query';
import { useOnboardingStore } from '@/state/onboarding';
import { useTokens } from '@/theme/ThemeProvider';

import { CurrentBookWell } from './CurrentBookWell';
import { PickBookWell } from './PickBookWell';
import { FeedBlock } from './FeedBlock';
import { QuestRows } from './parts/QuestRows';
import { RaceBlock } from './RaceBlock';
import { ReadAlongWell } from './ReadAlongWell';
import { ShelfBlock } from './ShelfBlock';
import { TodayTopBar } from './TodayTopBar';

/** The Race block, while the current book is in a running race of the User (27.6). */
const CurrentRace = memo(function CurrentRace({ bookId }: { readonly bookId: BookId }) {
  const races = useRaces().data;
  const book = useBook(bookId).data;
  const race = races === undefined ? undefined : runningRaceOn(races, bookId);
  return race === undefined || book === undefined ? null : (
    <GuideTarget id="race">
      <RaceBlock race={race} pages={book.pages} />
    </GuideTarget>
  );
});

const QuestsBlock = memo(function QuestsBlock() {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const board = useQuestBoard();
  return (
    <View style={{ marginTop: s.blockMarginTop }} testID="today-quests">
      <GuideTarget id="quests">
        <BlockHead title={t('today.questsTitle')} action={{ label: t('today.seeAllQuests'), onPress: () => open('quests') }} />
        <QuerySection query={board} placeholderHeight={3 * s.questIcHeight}>
          {(b) => <QuestRows quests={b.daily} />}
        </QuerySection>
      </GuideTarget>
    </View>
  );
});

export function TodayScreen() {
  const today = useTodaySummary().data;
  const goal = useOnboardingStore((state) => state.dailyGoal);
  const bookId = today?.currentBookId ?? null;
  return (
    <CreadScreen refreshable testID="screen-today" layout="tabs" spooky="today" guide="today" bar={<RouteTabBar current="today" />}>
      <TodayTopBar />
      {today !== undefined && bookId !== null ? (
        <GuideTarget id="book">
          <CurrentBookWell bookId={bookId} pagesRead={today.pagesRead} goal={goal} pace={today.readingPace} />
        </GuideTarget>
      ) : today !== undefined ? (
        // nothing open: three short reads to start tonight (UI review)
        <PickBookWell />
      ) : null}
      {bookId !== null ? <CurrentRace bookId={bookId} /> : null}
      <QuestsBlock />
      <FeedBlock />
      <ReadAlongWell />
      <ShelfBlock currentBookId={bookId} />
    </CreadScreen>
  );
}
