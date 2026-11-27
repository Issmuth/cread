/**
 * The Screen_Gallery (development builds only, Requirement 84): the theme to open screens in, the
 * Mock_Backend switches (the Mock_Clock mode, the "year-on" seed, the share of failing calls and a
 * reset to Seed_Data), and the 52 screens by number and name in the Prototype's groups.
 *
 * Picking a screen puts the chosen theme in place and opens the screen with the params, or after the
 * step, that gives the Prototype's state (`galleryEntries.ts`). A backend switch resets the query
 * cache, so every screen reads the new data.
 */
import { useQueryClient } from '@tanstack/react-query';
import { memo, useState } from 'react';
import { View } from 'react-native';

import { BlockHead, Button, DoneButton, errorCodeOf, FieldHint, ListRow, Segmented, ToggleRow, type SegmentOption } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { errorCopy, useCopy } from '@/copy';
import { appClock, applyGalleryBackendSettings, galleryBackendSettings, galleryNextDay, type GalleryBackendSettings } from '@/data/registry';
import { toISODate } from '@/engines/calendarDay';
import type { ClockMode } from '@/data/mock/clock';
import { SCREENS, useOpen, type ScreenId } from '@/navigation';
import { clockMoved } from '@/query/clock';
import { repositories } from '@/query/ready';
import { useThemeStore } from '@/state/theme';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';
import type { ThemeName } from '@/theme/types';

import { Press } from '../screens/today/parts/Well';
import { GALLERY_SECTIONS, galleryParams } from './galleryEntries';

/** The failure shares on offer, in percent; 0 is the Mock_Backend's default (76.1). */
const FAILURE_PCTS = [0, 10, 25, 50] as const;

export default function GalleryScreen() {
  const t = useCopy();
  const s = useTokens().size;
  const [theme, setTheme] = useState<ThemeName>(() => useThemeStore.getState().name);
  const [error, setError] = useState<string | null>(null);
  const fail = (reason: unknown) => setError(t(errorCopy(errorCodeOf(reason), 'action')));

  const themes: SegmentOption<ThemeName>[] = [
    { value: 'day', label: t('gallery.day') },
    { value: 'spooky', label: t('gallery.spooky') },
  ];

  return (
    <CreadScreen testID="screen-gallery">
      <ThemedText textStyle="nav2H2" accessibilityRole="header">
        {t('gallery.title')}
      </ThemedText>
      <ThemedText textStyle="lead2" colour="lead2Color" style={{ marginBottom: s.lead2MarginBottom }}>
        {t('gallery.lead')}
      </ThemedText>
      <BlockHead title={t('gallery.theme')} />
      <Segmented options={themes} value={theme} onChange={setTheme} accessibilityLabel={t('gallery.theme')} testID="gallery-theme" />
      <View style={{ marginTop: s.blockMarginTop }}>
        <BackendSwitches onError={fail} />
      </View>
      {error !== null ? <FieldHint text={error} tone="bad" live /> : null}
      {GALLERY_SECTIONS.map((section) => (
        <View key={section.group} style={{ marginTop: s.blockMarginTop }} testID={`gallery-${section.group}`}>
          <BlockHead title={t(section.title)} />
          <Press rows>
            {section.screens.map((id, i) => (
              <ScreenRow key={id} id={id} theme={theme} divider={i > 0} onError={fail} />
            ))}
          </Press>
        </View>
      ))}
    </CreadScreen>
  );
}

const ScreenRow = memo(function ScreenRow({
  id,
  theme,
  divider,
  onError,
}: {
  readonly id: ScreenId;
  readonly theme: ThemeName;
  readonly divider: boolean;
  readonly onError: (reason: unknown) => void;
}) {
  const t = useCopy();
  const open = useOpen();
  const name = t(`screens.${id}`);
  const go = async () => {
    try {
      const params = await galleryParams(id, await repositories());
      useThemeStore.getState().update({ name: theme });
      open(id, params);
    } catch (reason) {
      onError(reason);
    }
  };
  return (
    <ListRow
      title={t('gallery.row', { nn: String(SCREENS[id].number).padStart(2, '0'), name })}
      endIcon="caret-right"
      accessibilityLabel={t('gallery.open', { name, theme: t(theme === 'day' ? 'gallery.day' : 'gallery.spooky') })}
      onPress={go}
      divider={divider}
      testID={`gallery-open-${id}`}
    />
  );
});

/** The Mock_Clock mode, the "year-on" seed, the failure share and the reset (84.3). */
function BackendSwitches({ onError }: { readonly onError: (reason: unknown) => void }) {
  const t = useCopy();
  const s = useTokens().size;
  const client = useQueryClient();
  const [settings, setSettings] = useState<GalleryBackendSettings>(galleryBackendSettings);
  // the Mock_Clock's reading, so a Next day press shows where it has got to
  const [now, setNow] = useState(() => appClock().now());
  const at = new Date(now);
  const time = `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`;

  const apply = async (next: GalleryBackendSettings, reset = false) => {
    setSettings(next);
    try {
      await applyGalleryBackendSettings(next, reset);
      // reset in place, not clear: a cleared cache leaves screens already open on their old data,
      // out of reach of later refetches (device check: Today kept Seed_Data after Next day)
      await client.resetQueries();
      setNow(appClock().now());
    } catch (reason) {
      setSettings(galleryBackendSettings());
      onError(reason);
    }
  };

  const clocks: SegmentOption<ClockMode>[] = [
    { value: 'pinned', label: t('gallery.pinned') },
    { value: 'live', label: t('gallery.live') },
  ];
  const shares: SegmentOption<string>[] = FAILURE_PCTS.map((n) => ({ value: String(n), label: t('gallery.pct', { n }) }));

  return (
    <View testID="gallery-backend">
      <BlockHead title={t('gallery.backend')} />
      <BlockHead title={t('gallery.clock')} />
      <Segmented
        options={clocks}
        value={settings.clockMode}
        onChange={(clockMode) => void apply({ ...settings, clockMode })}
        accessibilityLabel={t('gallery.clock')}
        testID="gallery-clock"
      />
      <FieldHint text={t('gallery.now', { date: toISODate(now), time })} testID="gallery-now" />
      {/* each switch is a block of its own, `.block{margin-top}` apart */}
      <View style={{ marginTop: s.blockMarginTop }}>
        <BlockHead title={t('gallery.failures')} />
        <Segmented
          options={shares}
          value={String(Math.round(settings.failureShare * 100))}
          onChange={(pct) => void apply({ ...settings, failureShare: Number(pct) / 100 })}
          accessibilityLabel={t('gallery.failures')}
          testID="gallery-failures"
        />
      </View>
      <View style={{ marginTop: s.blockMarginTop, gap: s.blockHeadMarginBottom }}>
        <Press>
          <ToggleRow
            label={t('gallery.yearOn')}
            detail={t('gallery.yearOnDetail')}
            value={settings.yearOn}
            onChange={(yearOn) => void apply({ ...settings, yearOn })}
            testID="gallery-yearon"
          />
        </Press>
        {settings.clockMode === 'pinned' ? (
          <Button
            variant="ghost"
            label={t('gallery.nextDay')}
            onPress={() => {
              void galleryNextDay().then(() => {
                setNow(appClock().now());
                clockMoved();
                return client.invalidateQueries();
              }, onError);
            }}
            testID="gallery-nextday"
          />
        ) : null}
        <DoneButton
          variant="ghost"
          label={t('gallery.reset')}
          doneLabel={t('gallery.resetDone')}
          run={() => apply(settings, true)}
          testID="gallery-reset"
        />
      </View>
    </View>
  );
}
