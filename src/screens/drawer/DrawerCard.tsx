/**
 * One index card of the Drawer_Screen (`.libcard.icard`, index.html:505-516, Requirement 33.2 to 33.4):
 * the head "{DRAWER} · {mm} MIN", the title (a link where the book has a Book_Screen), "{author} ·
 * {year}", and the foot "{pages} pages · {c} checkpoint(s)" beside "Add to shelf", a Done_Control
 * that puts the book on Up next and then reads "On your shelf".
 */
import { memo } from "react";
import { StyleSheet, View } from "react-native";

import { CardText, LibraryCard } from "@/components/cards";
import { Button, DoneButton } from "@/components/controls";
import { IndexCardTitle, useIndexCardStyle } from "@/components/shelf";
import { useCopy } from "@/copy";
import type { IndexCard } from "@/domain";
import { useOpen } from "@/navigation";
import { useAddToUpNextMutation, useLibrary } from "@/query";

import { useContentVariant } from "../library/parts/covers";
import { useTokens } from "@/theme/ThemeProvider";

/** `08 MIN`: the minutes in two digits (index.html:511). */
export const cardMinutes = (minutes: number): string =>
  String(minutes).padStart(2, "0");

export interface DrawerCardProps {
  readonly card: IndexCard;
  /** The drawer's name as the heading shows it; the head sets it in capitals. */
  readonly drawer: string;
}

export const DrawerCard = memo(function DrawerCard({
  card,
  drawer,
}: DrawerCardProps) {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const add = useAddToUpNextMutation();
  const padding = useIndexCardStyle();
  const { bookId } = card;
  // a book already on a shelf says so, rather than offering to add it again (device review)
  const library = useLibrary(useContentVariant()).data;
  const onShelf =
    bookId !== undefined &&
    library !== undefined &&
    (library.reading.includes(bookId) ||
      library.upNext.includes(bookId) ||
      library.finished.some((f) => f.bookId === bookId));
  const foot =
    card.checkpoints === 1 ? "drawer.cardFootOne" : "drawer.cardFootMany";
  return (
    <LibraryCard
      head={t("drawer.cardHead", {
        drawer: drawer.toUpperCase(),
        mm: cardMinutes(card.readMinutes),
      })}
      style={padding}
    >
      <IndexCardTitle
        title={card.title}
        onPress={
          bookId === undefined
            ? undefined
            : () => open("book", { book: bookId })
        }
      />
      <CardText>
        {t("drawer.cardBy", { author: card.author, year: card.year })}
      </CardText>
      <View
        style={[
          styles.foot,
          { gap: s.icFootGap, marginTop: s.icFootMarginTop },
        ]}
      >
        <CardText textStyle="icFoot" style={styles.footText}>
          {t(foot, { pages: card.pages, c: card.checkpoints })}
        </CardText>
        {onShelf ? (
          <Button
            size="small"
            variant="coal"
            label={t("drawer.onYourShelf")}
            disabled
            onPress={() => undefined}
            testID={`on-${card.title}`}
          />
        ) : (
          <DoneButton
            size="small"
            variant="coal"
            label={t("drawer.addToShelf")}
            doneLabel={t("drawer.onYourShelf")}
            // A card with no catalogue book has nothing to put on a shelf; it confirms as the Prototype does.
            run={() =>
              bookId === undefined
                ? undefined
                : add.mutateAsync(bookId).then(() => undefined)
            }
            testID={`add-${card.title}`}
          />
        )}
      </View>
    </LibraryCard>
  );
});

const styles = StyleSheet.create({
  // .ic-foot { display: flex; justify-content: space-between; align-items: center }
  foot: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  footText: { flexShrink: 1 },
});
