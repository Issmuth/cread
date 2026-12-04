/**
 * Races_Screen (29, `#race`, index.html:844-893, Requirement 47), titled Compete (UI review): two tabs,
 * Races and the Leaderboard. Races: "Start a race", a race well per running race, the rows of races
 * waiting on their invitations, the "Set a checkpoint" panel and the finished races; races are between
 * friends and club members. The Leaderboard: this week's ranking of every reader (`parts/Leaderboard`).
 */
import { useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { Button, Segmented, type SegmentOption } from "@/components/controls";
import { CreadScreen } from "@/components/frame";
import { RouteTabBar } from "@/components/navigation";
import { QuerySection } from "@/components/QuerySection";
import { EmptyNote } from "@/components/states";
import { useCopy } from "@/copy";
import { GuideTarget } from "@/guide/GuideTarget";
import type { Race } from "@/domain";
import { isUser as isUserSummary } from "@/engines/progressViews";
import { checkpointRace, isUser, weekdayOf } from "@/engines/raceViews";
import { useOpen } from "@/navigation";
import { useRaces } from "@/query";
import { ThemedText } from "@/theme/ThemedText";
import { useTokens } from "@/theme/ThemeProvider";

import { Leaderboard } from "./parts/Leaderboard";
import { FinishedRaces, InvitedRows, WaitingRows } from "./parts/RaceRows";
import { RaceWell } from "./parts/RaceWell";
import { SetCheckpoint } from "./parts/SetCheckpoint";
import { useRaceBooks } from "./parts/useRaceBooks";

/** About one race well. */
const PLACEHOLDER_HEIGHT = 360;

export type CompeteTab = "races" | "board";

export interface RacesScreenProps {
  /** The tab it opens on: Races, or the Leaderboard (the `league` route, Today's ranking chip). */
  readonly initialTab?: CompeteTab;
  readonly testID?: string;
}

export function RacesScreen({
  initialTab = "races",
  testID = "screen-race",
}: RacesScreenProps = {}) {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const races = useRaces();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<CompeteTab>(
    params.tab === "board" ? "board" : initialTab,
  );
  const tabs = useMemo<SegmentOption<CompeteTab>[]>(
    () => [
      { value: "races", label: t("races.tabRaces") },
      { value: "board", label: t("races.tabBoard") },
    ],
    [t],
  );
  return (
    <CreadScreen
      refreshable
      testID={testID}
      layout="tabs"
      spooky="race"
      guide="race"
      bar={<RouteTabBar current="races" />}
    >
      <View
        style={[
          styles.head,
          {
            marginTop: s.clubHeadMarginTop,
            marginBottom: s.clubHeadMarginBottom,
            marginHorizontal: s.clubHeadMarginHorizontal,
          },
        ]}
      >
        <ThemedText
          textStyle="title"
          accessibilityRole="header"
          style={{ margin: s.clubHeadTitleMargin }}
        >
          {t("races.title")}
        </ThemedText>
        {tab === "races" ? (
          <Button
            size="small"
            variant="coal"
            label={t("races.start")}
            onPress={() => open("newrace")}
            testID="race-start"
          />
        ) : null}
      </View>
      <GuideTarget id="compete" style={{ marginBottom: s.searchMarginBottom }}>
        <Segmented
          options={tabs}
          value={tab}
          onChange={setTab}
          accessibilityLabel={t("races.tabs")}
          testID="compete-tabs"
        />
      </GuideTarget>
      {tab === "races" ? (
        <QuerySection query={races} placeholderHeight={PLACEHOLDER_HEIGHT}>
          {(list) => <RaceList races={list} />}
        </QuerySection>
      ) : (
        <Leaderboard />
      )}
    </CreadScreen>
  );
}

function RaceList({ races }: { readonly races: readonly Race[] }) {
  const t = useCopy();
  const s = useTokens().size;
  const books = useRaceBooks(races);
  const running = races.filter(
    (r) => r.state === "running" && r.readers.some(isUser),
  );
  // A race the User started waits with its invitations out until a reader joins (47.2).
  const waiting = races.filter(
    (r) => r.state === "waiting" && r.readers.some(isUser),
  );
  const finished = races.filter(
    (r) => r.state === "finished" && r.readers.some(isUser),
  );
  // races others invited the User to (UI review)
  const invited = races.filter(
    (r) => r.state !== "finished" && r.invited.some(isUserSummary),
  );
  const gate = checkpointRace(running);
  // a reader in no race yet: the Start a race button above is the way in
  if (running.length + waiting.length + finished.length + invited.length === 0)
    return (
      <EmptyNote
        icon="flag-checkered"
        title={t("empty.racesTitle")}
        text={t("empty.races")}
        testID="races-empty"
      />
    );
  return (
    <>
      <InvitedRows races={invited} books={books} />
      {running.map((race, i) => {
        const book = books.get(race.bookId);
        const n = race.readers.length;
        return (
          <RaceWell
            key={race.id}
            race={race}
            book={book}
            line={
              race.endsOn !== undefined
                ? t("races.readersEnds", { n, day: weekdayOf(race.endsOn) })
                : t("races.readersOpen", { n })
            }
            accessibilityLabel={t("races.wellLabel", {
              title: book?.title ?? "",
            })}
            testID={`race-well-${race.id}`}
            // the Guide's tip on the track points at the first race's
            trackTarget={i === 0}
            // Each further race well stands a block apart from the one above.
            style={i > 0 ? { marginTop: s.blockMarginTop } : undefined}
          />
        );
      })}
      <WaitingRows races={waiting} books={books} apart={running.length > 0} />
      {gate !== null ? <SetCheckpoint race={gate} /> : null}
      <FinishedRaces races={finished} books={books} />
    </>
  );
}

const styles = StyleSheet.create({
  // .club-head { display: flex; justify-content: space-between; align-items: center }
  head: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
});
