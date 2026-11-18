/**
 * Add_Own_Screen (42, `#addown`, index.html:1291-1313, app.css:702-711, Requirement 57.6 to 57.10):
 * the lead, the cover box "Add the cover" beside a live Spine and "Take a picture" / "Attach a
 * picture", the Title (60) and Author (40) fields, the Condition (Worn), "Open to swap" and "Put it
 * on my shelf".
 *
 * - The Spine shows the title as typed, or "Title" (57.7), in cloth `#4f3f31` and title `#eadcbf`
 *   until a picture is chosen (57.9).
 * - A picture is cropped to 2 : 3 at 240 × 360 for the cover box, while the Spine takes the
 *   Spine_Colourist's colours of the uncropped picture (57.8, 15.13), as `tint(ownSpine,
 *   coverColours(img))` does.
 * - "Put it on my shelf" waits for a title, adds the book once and opens the Exchange_Screen (57.10).
 */
import { useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { Button, errorCodeOf, Field, FieldHint, Segmented, ToggleRow } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { Spine } from '@/components/shelf';
import { Icon } from '@/components/vector';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { errorCopy, useCopy } from '@/copy';
import { cameraAvailable, cropToCover240x360, pickPhoto, skiaPixelSource, takePhoto, type PictureResult } from '@/device';
import type { PaperCondition, SpineSpec } from '@/domain';
import { colouriseUri } from '@/engines/spineColourist';
import { useOpen } from '@/navigation';
import { useAddPaperBookMutation } from '@/query';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { useConditions } from '../exchange/OwnBookSheet';
import { Nav2 } from '../library/parts/Nav2';
import { FieldLabel } from '../newrace/NewRaceParts';
import { Foot } from '../start/Foot';
import { Press } from '../today/parts/Well';

/** `maxlength` of the Title and Author fields (index.html:1306-1307). */
export const OWN_TITLE_MAX = 60;
export const OWN_AUTHOR_MAX = 40;
/** The Spine before a picture is chosen (57.9). */
export const OWN_CLOTH = '#4f3f31';
export const OWN_TITLE_COLOUR = '#eadcbf';
/** `style="--w:32px;--h:146px"` on `#ownSpine` (index.html:1300). */
const OWN_SPINE = { w: 32, h: 146 } as const;
/** `style="margin-bottom:16px"` on the lead (index.html:1297). */
const LEAD_MARGIN_BOTTOM = 16;
/** `style="margin-top:16px"` on the toggle's panel (index.html:1310). */
const OPEN_MARGIN_TOP = 16;

type PictureState = { cover: string; cloth: string; title: string } | null;

export function AddOwnScreen() {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const open = useOpen();
  const conditions = useConditions();
  const add = useAddPaperBookMutation();
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [condition, setCondition] = useState<PaperCondition>('Worn');
  const [openToSwap, setOpenToSwap] = useState(true);
  const [picture, setPicture] = useState<PictureState>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pending = useRef(false);

  const spine: SpineSpec = {
    ...OWN_SPINE,
    title: title.trim() === '' ? t('addOwn.spineTitle') : title.trim(),
    cloth: picture?.cloth ?? OWN_CLOTH,
    titleColour: picture?.title ?? OWN_TITLE_COLOUR,
  };

  const choosePicture = async (get: () => Promise<PictureResult>, deniedLine: string) => {
    setNotice(null);
    const result = await get();
    if (result.kind === 'denied') {
      setNotice(deniedLine);
      return;
    }
    if (result.kind !== 'ok') return;
    const crop = await cropToCover240x360(result.picture.uri);
    if (crop.kind !== 'ok') return;
    // the Spine takes the uncropped picture's colours, not the crop's (15.13)
    const colours = await colouriseUri(skiaPixelSource, result.picture.uri);
    setPicture({
      cover: crop.uri,
      cloth: colours.kind === 'found' ? colours.cloth : OWN_CLOTH,
      title: colours.kind === 'found' ? colours.title : OWN_TITLE_COLOUR,
    });
  };
  const take = () => choosePicture(takePhoto, t('addOwn.cameraOff'));
  const attach = () => choosePicture(pickPhoto, t('addOwn.photosOff'));

  const put = async () => {
    const tt = title.trim();
    if (tt === '' || pending.current) return;
    pending.current = true;
    setError(null);
    try {
      await add.mutateAsync({
        title: tt,
        author: author.trim(),
        condition,
        openToSwap,
        spineColours: { cloth: spine.cloth, title: spine.titleColour },
        ...(picture !== null ? { coverUri: picture.cover } : {}),
      });
      open('exchange');
    } catch (reason) {
      setError(t(errorCopy(errorCodeOf(reason), 'action')));
    } finally {
      pending.current = false;
    }
  };

  return (
    <CreadScreen testID="screen-addown" spooky="addown">
      <Nav2 screen="addown" title={t('addOwn.title')} />
      <ThemedText textStyle="lead2" colour="lead2Color" style={{ marginBottom: LEAD_MARGIN_BOTTOM }}>
        {t('addOwn.lead')}
      </ThemedText>
      <View style={[styles.top, { gap: s.ownTopGap }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('addOwn.coverLabel')}
          onPress={attach}
          style={({ pressed }) => [
            styles.cover,
            {
              width: s.ownCoverWidth,
              height: s.ownCoverHeight,
              borderRadius: s.ownCoverBorderRadius,
              gap: s.ownCoverGap,
              backgroundColor: tokens.colour.ownCoverBackground,
            },
            picture === null
              ? { borderWidth: s.ownCoverBorderWidth, borderStyle: 'dashed', borderColor: tokens.colour.ownCoverBorderColor }
              : { boxShadow: [...tokens.shadow.ownCoverHas] },
            pressed && { transform: [{ scale: s.ownCoverActiveScale }] },
          ]}
          testID="addown-cover"
        >
          {picture !== null ? (
            <Image source={{ uri: picture.cover }} resizeMode="cover" style={[StyleSheet.absoluteFill, { borderRadius: s.ownCoverBorderRadius }]} testID="addown-cover-image" />
          ) : (
            <>
              <Icon name="camera" size={s.ownCoverIconFontSize} colour="ownCoverIconColor" />
              <ThemedText textStyle="ownCover" colour="ownCoverColor" style={styles.center}>
                {t('addOwn.cover')}
              </ThemedText>
            </>
          )}
        </Pressable>
        <View {...HIDDEN_FROM_SCREEN_READERS}>
          <Spine book={spine} open testID="addown-spine" />
        </View>
        <View style={[styles.acts, { gap: s.ownActsGap }]}>
          {/* no camera on the web (85.2) */}
          {cameraAvailable() ? <Button variant="ghost" icon="camera" label={t('addOwn.take')} onPress={take} testID="addown-take" /> : null}
          <Button variant="ghost" icon="plus" label={t('addOwn.attach')} onPress={attach} testID="addown-attach" />
        </View>
      </View>
      {notice !== null ? <FieldHint text={notice} tone="bad" testID="addown-denied" /> : null}
      <Field
        label={t('addOwn.titleField')}
        value={title}
        onChangeText={setTitle}
        placeholder={t('addOwn.titlePlaceholder')}
        maxLength={OWN_TITLE_MAX}
        autoComplete="off"
        testID="addown-title"
      />
      <Field
        label={t('addOwn.author')}
        value={author}
        onChangeText={setAuthor}
        placeholder={t('addOwn.authorPlaceholder')}
        maxLength={OWN_AUTHOR_MAX}
        autoComplete="off"
        testID="addown-author"
      />
      <FieldLabel text={t('own.condition')} />
      <Segmented options={conditions} value={condition} onChange={setCondition} accessibilityLabel={t('own.condition')} testID="addown-condition" />
      <Press style={{ marginTop: OPEN_MARGIN_TOP }}>
        <ToggleRow label={t('own.open')} value={openToSwap} onChange={setOpenToSwap} testID="addown-open" />
      </Press>
      <Foot>
        <Button variant="coal" label={t('addPaper.put')} unavailable={title.trim() === ''} onPress={put} testID="addown-put" />
        {error !== null ? <FieldHint text={error} tone="bad" /> : null}
      </Foot>
    </CreadScreen>
  );
}

const styles = StyleSheet.create({
  // .own-top { display: flex; align-items: flex-end }
  top: { flexDirection: 'row', alignItems: 'flex-end' },
  // .own-cover { flex: none; display: grid; justify-items: center; align-content: center; text-align: center }
  cover: { flexGrow: 0, flexShrink: 0, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  center: { textAlign: 'center' },
  // .own-acts { flex: 1; min-width: 0; display: grid }
  acts: { flex: 1, minWidth: 0 },
});
