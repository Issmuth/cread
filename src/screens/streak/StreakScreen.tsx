/**
 * Streak_Screen (11, `#streak`, index.html:323-357, Requirements 28.9, 28.10, 28.17): the header, the
 * candle box, the month calendar and the four rows.
 */
import { View } from 'react-native';

import { CreadScreen } from '@/components/frame';
import { QuerySection } from '@/components/QuerySection';
import { useCopy } from '@/copy';
import type { StreakInfo } from '@/domain';
import { monthCalendar } from '@/engines/progressViews';
import { useStreak, useTodaySummary } from '@/query';
import { useOnboardingStore } from '@/state/onboarding';
import { useTokens } from '@/theme/ThemeProvider';

import { Nav2 } from '../library/parts/Nav2';
import { CandleBox } from './CandleBox';
import { StreakCalendar } from './StreakCalendar';
import { StreakRows } from './StreakRows';

function StreakBody({ streak }: { readonly streak: StreakInfo }) {
  const s = useTokens().size;
  const goal = useOnboardingStore((state) => state.dailyGoal);
  const pagesRead = useTodaySummary().data?.pagesRead ?? 0;
  return (
    <>
      <CandleBox streak={streak} goal={goal} pagesRead={pagesRead} />
      <StreakCalendar calendar={monthCalendar(streak.today, streak.lit, streak.frozen)} />
      <View style={{ marginTop: s.blockMarginTop }}>
        <StreakRows streak={streak} />
      </View>
    </>
  );
}

export function StreakScreen() {
  const t = useCopy();
  const s = useTokens().size;
  const streak = useStreak();
  return (
    <CreadScreen testID="screen-streak" spooky="streak">
      <Nav2 screen="streak" title={t('streak.title')} />
      <QuerySection query={streak} placeholderHeight={s.candleHeight}>
        {(info) => <StreakBody streak={info} />}
      </QuerySection>
    </CreadScreen>
  );
}
