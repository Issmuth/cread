/**
 * The Club_Screen's head (`.club-head`, index.html:1000-1003, app.css:280-284, 625-627, Requirement 50.1):
 * the club name as a button with its caret turned down (opening the Club_Sheet), the line under it,
 * and the stack of members' avatars with "+{k}", which opens the Members_Screen.
 *
 *   .club-head{display:flex;justify-content:space-between;align-items:center;margin:6px 0 16px}
 *   .stack .av{width:34px;height:34px;margin-left:-10px;box-shadow:0 0 0 2px var(--paper)}
 */
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/cards';
import { Icon } from '@/components/vector';
import { useCopy } from '@/copy';
import { GuideTarget } from '@/guide/GuideTarget';
import type { ClubMember } from '@/domain';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { useRacePicture } from '../race/parts/racePicture';

/** The avatars shown before "+{k}": index.html:1002 shows three. */
export const STACK_SHOWN = 3;

export interface ClubHeadProps {
  readonly name: string;
  readonly line: string;
  readonly memberCount: number;
  /** Empty for a club with no Track data, which hides the stack (50.7). */
  readonly members: readonly ClubMember[];
  readonly onPick: () => void;
  readonly onMembers: () => void;
}

export const ClubHead = memo(function ClubHead({ name, line, memberCount, members, onPick, onMembers }: ClubHeadProps) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const picture = useRacePicture();
  // the members other than the User, in the club's order
  const others = members.filter((m) => m.reader.avatar.kind !== 'self');
  const shown = others.slice(0, STACK_SHOWN);
  const more = memberCount - shown.length;
  const ring = { boxShadow: [{ offsetX: 0, offsetY: 0, blurRadius: 0, spreadDistance: 2, color: tokens.colour.paper }] };
  const av = { width: s.stackAvWidth, height: s.stackAvHeight, marginLeft: s.stackAvMarginLeft, borderRadius: s.stackAvWidth / 2 };
  return (
    // the Guide's tip on the club's name and faces (`club.pick`) lights the whole head
    <GuideTarget
      id="pick"
      style={[styles.head, { marginTop: s.clubHeadMarginTop, marginBottom: s.clubHeadMarginBottom, marginHorizontal: s.clubHeadMarginHorizontal }]}
    >
      <View style={styles.text}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('club.pick', { club: name })}
          onPress={onPick}
          style={({ pressed }) => [styles.pick, { gap: s.clubpickGap }, pressed && { transform: [{ translateY: s.clubpickActiveTranslateY }] }]}
          testID="club-pick"
        >
          <ThemedText textStyle="title" numberOfLines={1} style={[styles.name, { margin: s.clubHeadTitleMargin }]}>
            {name}
          </ThemedText>
          <Icon
            name="caret-right"
            size={s.clubpickIconFontSize}
            colour="clubpickIconColor"
            style={{ transform: [{ rotate: `${s.clubpickIconRotate}deg` }] }}
          />
        </Pressable>
        <ThemedText textStyle="clubHeadP" colour="clubHeadPColor" style={{ marginTop: s.clubHeadPMarginTop }} testID="club-sub">
          {line}
        </ThemedText>
      </View>
      {shown.length > 0 ? (
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={t('club.stackLabel', { n: memberCount, club: name })}
          onPress={onMembers}
          style={styles.stack}
          testID="club-stack"
        >
          {shown.map((m) => (
            <Avatar key={m.reader.id} picture={picture(m.reader.avatar)} size={s.stackAvWidth} style={[av, ring]} />
          ))}
          {more > 0 ? (
            <Avatar picture={{ kind: 'letter', letter: t('club.stackMore', { k: more }), tone: 'q' }} size={s.stackAvWidth} style={[av, ring]} />
          ) : null}
        </Pressable>
      ) : null}
    </GuideTarget>
  );
});

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  text: { flex: 1, minWidth: 0 },
  // .clubpick { display: flex; align-items: center; text-align: left }
  pick: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', maxWidth: '100%' },
  name: { flexShrink: 1 },
  stack: { flexDirection: 'row', flexShrink: 0 },
});
