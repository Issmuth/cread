/**
 * `.stakes` on the Checkpoint_Screen (index.html:734-742, app.css:221-227, Requirements 43.1, 43.2):
 * shown while the book is in a running race of the User. The line names the reader directly ahead
 * and the gap; after a right answer it names the pages that count again and the new gap. The Track
 * is the Prototype's picture of the gate (`STAKES_TRACK`): the gate at the middle, the User's pin
 * and fill before it, moved past it once through, the reader ahead well past it.
 *
 *   .stakes{margin-top:18px;padding:14px 16px 12px;border-radius:22px;background:var(--well-2);box-shadow:...}
 *   .stakes .gate{position:absolute;bottom:0;left:50%;width:3px;height:26px;margin-left:-1.5px;background:var(--gold);border-radius:2px}
 *   .stakes .gate::before{left:50%;top:-7px;width:11px;height:11px;margin-left:-5.5px;background:var(--gold);transform:rotate(45deg)}
 */
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Track, type TrackPinSpec } from '@/components/cards';
import { ShadowView } from '@/components/controls/InsetShadow';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { useCopy } from '@/copy';
import { pagesCounted, STAKES_TRACK, type Stakes } from '@/engines/seance';
import { useTokens } from '@/theme/ThemeProvider';

import { BoldText } from '../shared/BoldText';
import { useAvatarPicture } from '../today/parts/readerPicture';

export interface CheckpointStakesProps {
  /** The stakes when the screen opened (or when the answer was given). */
  readonly before: Stakes;
  /** The stakes after a right answer, once the race has been read again. */
  readonly after: Stakes | null;
}

function useStakesLine({ before, after }: CheckpointStakesProps): string {
  const t = useCopy();
  if (after === null) {
    if (before.ahead === null) return t('checkpoint.stakeLead');
    if (before.gap === 1) return t('checkpoint.stakeAheadOne', { name: before.ahead.name });
    return t('checkpoint.stakeAhead', { name: before.ahead.name, d: before.gap });
  }
  const n = pagesCounted(before, after);
  if (after.ahead === null) {
    if (n === 0) return t('checkpoint.stakeThroughLeadNone');
    return n === 1 ? t('checkpoint.stakeThroughLeadOne') : t('checkpoint.stakeThroughLead', { n });
  }
  const ahead = { name: after.ahead.name, d: after.gap };
  if (n === 0) return t('checkpoint.stakeThroughNone', ahead);
  return n === 1 ? t('checkpoint.stakeThroughOne', ahead) : t('checkpoint.stakeThrough', { ...ahead, n });
}

export const CheckpointStakes = memo(function CheckpointStakes(props: CheckpointStakesProps) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const picture = useAvatarPicture();
  const line = useStakesLine(props);
  const { before, after } = props;
  const me = after === null ? STAKES_TRACK.me : STAKES_TRACK.meThrough;
  const ahead = before.ahead;
  const pins: TrackPinSpec[] = [
    ...(ahead === null ? [] : [{ key: ahead.id, at: STAKES_TRACK.ahead, picture: picture(ahead.avatar) }]),
    { key: 'me', at: me, me: true, picture: picture({ kind: 'self' }) },
  ];

  return (
    <ShadowView
      testID="checkpoint-stakes"
      style={{
        marginTop: s.stakesMarginTop,
        paddingTop: s.stakesPaddingTop,
        paddingBottom: s.stakesPaddingBottom,
        paddingHorizontal: s.stakesPaddingHorizontal,
        borderRadius: s.stakesBorderRadius,
        backgroundColor: tokens.colour.stakesBackground,
        boxShadow: [...tokens.shadow.stakes],
      }}
    >
      <BoldText
        text={line}
        textStyle="stakesP"
        colour="stakesPColor"
        boldStyle="stakesPB"
        boldColour="stakesPBColor"
        accessibilityLiveRegion="polite"
        testID="checkpoint-stake"
      />
      <View style={{ marginTop: s.stakesTrackMarginTop }}>
        <Track
          setting="stakes"
          fillPct={me}
          pins={pins}
          accessibilityLabel={
            ahead === null ? t('checkpoint.trackLabelLead') : t('checkpoint.trackLabel', { name: ahead.name })
          }
          testID="checkpoint-track"
        />
        <View
          {...HIDDEN_FROM_SCREEN_READERS}
          pointerEvents="none"
          style={[
            styles.gate,
            {
              left: `${STAKES_TRACK.gate}%`,
              bottom: s.stakesGateBottom,
              width: s.stakesGateWidth,
              height: s.stakesGateHeight,
              marginLeft: s.stakesGateMarginLeft,
              borderRadius: s.stakesGateBorderRadius,
              backgroundColor: tokens.colour.stakesGateBackground,
            },
          ]}
        >
          <View
            style={[
              styles.gate,
              {
                left: '50%',
                top: s.stakesGateBeforeTop,
                width: s.stakesGateBeforeWidth,
                height: s.stakesGateBeforeHeight,
                marginLeft: s.stakesGateBeforeMarginLeft,
                backgroundColor: tokens.colour.stakesGateBeforeBackground,
                transform: [{ rotate: `${s.stakesGateBeforeRotate}deg` }],
              },
            ]}
          />
        </View>
      </View>
    </ShadowView>
  );
});

const styles = StyleSheet.create({
  gate: { position: 'absolute' },
});
