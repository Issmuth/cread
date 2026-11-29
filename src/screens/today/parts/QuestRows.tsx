/**
 * The three daily quest rows in their `.press` (index.html:284-286 and 383-386, app.css:118-125,
 * Requirements 29.1, 29.9), shared by the Today_Screen's "Today's quests" block and the
 * Quests_Screen's "Today" block:
 *
 *   .quest{display:grid;grid-template-columns:36px 1fr auto;column-gap:12px;align-items:center;padding:11px 0}
 *   .quest+.quest{border-top:1px solid rgba(var(--ink-rgb),.16)}
 *   .quest .ic{width:36px;height:36px;border-radius:12px;background:var(--coal);color:var(--cream);font-size:19px}
 *   .quest .ic img{width:100%;height:100%;border-radius:12px}
 *   .quest .bar{grid-column:2/4;margin-top:7px;height:6px}
 *
 * A row's count and bar stop at its target (29.9).
 */
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/cards';
import { ProgressBar } from '@/components/controls';
import { ShadowView } from '@/components/controls/InsetShadow';
import { Icon, type IconName } from '@/components/vector';
import { useCopy } from '@/copy';
import type { DailyQuest, DailyQuestKind } from '@/domain';
import { questShown } from '@/engines/progressViews';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { useAvatarPicture } from './readerPicture';
import { Press } from './Well';

const ICONS: Readonly<Record<Exclude<DailyQuestKind, 'readTogether'>, IconName>> = {
  readGoal: 'book-open',
  passCheckpoint: 'flag-checkered',
};

const QuestRow = memo(function QuestRow({ quest, first }: { readonly quest: DailyQuest; readonly first: boolean }) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const picture = useAvatarPicture();
  const shown = questShown(quest);
  const partner = quest.kind === 'readTogether' ? quest.partner : undefined;
  const title =
    quest.kind === 'readGoal'
      ? t('quests.readGoal', { n: quest.target })
      : quest.kind === 'passCheckpoint'
        ? t('quests.passCheckpoint')
        : partner === undefined
          ? t('quests.readTogetherFriend', { n: quest.target })
          : t('quests.readTogether', { n: quest.target, name: partner.name });
  const ic = { width: s.questIcWidth, height: s.questIcHeight, borderRadius: s.questIcBorderRadius };
  return (
    <View
      testID={`quest-${quest.kind}`}
      style={[
        { paddingVertical: s.questPaddingVertical },
        !first && {
          borderTopWidth: s.questNextQuestBorderTopWidth,
          borderTopColor: tokens.colour.questNextQuestBorderTopColor,
        },
      ]}
    >
      <View style={[styles.row, { columnGap: s.questColumnGap }]}>
        {quest.kind === 'readTogether' ? (
          partner !== undefined ? (
            <Avatar picture={picture(partner.avatar)} size={s.questIcWidth} style={{ borderRadius: s.questIcImgBorderRadius }} />
          ) : (
            <ShadowView
              style={[styles.ic, ic, { backgroundColor: tokens.colour.questIcBackground, boxShadow: [...tokens.shadow.questIc] }]}
            >
              <Icon name="users-three" size={tokens.text.questIc.fontSize} colour="questIcColor" />
            </ShadowView>
          )
        ) : (
          <ShadowView
            style={[styles.ic, ic, { backgroundColor: tokens.colour.questIcBackground, boxShadow: [...tokens.shadow.questIc] }]}
          >
            <Icon name={ICONS[quest.kind]} size={tokens.text.questIc.fontSize} colour="questIcColor" />
          </ShadowView>
        )}
        <View style={styles.title}>
          <ThemedText textStyle="questB">{title}</ThemedText>
          {quest.kind === 'readTogether' ? (
            <ThemedText textStyle="questTag" colour="questTagColor" style={{ marginLeft: s.questTagMarginLeft }}>
              {t('quests.together')}
            </ThemedText>
          ) : null}
          {quest.kind === 'readTogether' && partner !== undefined && quest.selfProgress !== undefined && quest.partnerProgress !== undefined ? (
            // both readers' pages count: show whose are whose (UI review)
            <ThemedText textStyle="questTag" colour="questNColor" style={{ marginLeft: s.questTagMarginLeft }} testID="quest-together-split">
              {t('quests.togetherSplit', { you: quest.selfProgress, name: partner.name, them: quest.partnerProgress })}
            </ThemedText>
          ) : null}
        </View>
        <ThemedText textStyle="questN" colour="questNColor" testID={`quest-${quest.kind}-count`}>
          {t('quests.count', { progress: shown.progress, target: shown.target })}
        </ThemedText>
      </View>
      <ProgressBar
        pct={shown.pct}
        tone="press"
        size="quest"
        style={{ marginTop: s.questBarMarginTop, marginLeft: s.questIcWidth + s.questColumnGap }}
      />
    </View>
  );
});

export const QuestRows = memo(function QuestRows({ quests }: { readonly quests: readonly DailyQuest[] }) {
  return (
    <Press testID="quest-rows">
      {quests.map((quest, i) => (
        <QuestRow key={quest.kind} quest={quest} first={i === 0} />
      ))}
    </Press>
  );
});

const styles = StyleSheet.create({
  // grid-template-columns: 36px 1fr auto; align-items: center
  row: { flexDirection: 'row', alignItems: 'center' },
  // display: grid; place-items: center
  ic: { alignItems: 'center', justifyContent: 'center' },
  // the 1fr column; the tag follows the title on its line
  title: { flex: 1, minWidth: 0, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline' },
});
