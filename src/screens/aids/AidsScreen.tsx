/**
 * The Aids_Screen (`#aids`, screen 23; Requirement 42): the page preview over the reading aids panel.
 * Changes apply to the preview at once, are saved in the Local_Store and reach the Reader_Screen
 * (42.4). It has no visible Back control (the platform back leaves it) and, after dark, only the one
 * quiet corner web (the `aids` Spooky_Layer).
 */
import { useShallow } from 'zustand/react/shallow';

import { CreadScreen } from '@/components/frame';
import { useAidsStore } from '@/state/aids';
import { previewPaper } from '@/theme/readingPaper';
import { useTokens } from '@/theme/ThemeProvider';

import { AidsPanel } from './AidsPanel';
import { AidsPreview, usePreviewText } from './AidsPreview';
import { usePreviewAloud } from './usePreviewAloud';

export function AidsScreen() {
  const tokens = useTokens();
  const aids = useAidsStore(
    useShallow((s) => ({
      typeface: s.typeface,
      size: s.size,
      spacing: s.spacing,
      paper: s.paper,
      lineFocus: s.lineFocus,
      readAloud: s.readAloud,
    })),
  );
  const update = useAidsStore((s) => s.update);
  const paper = previewPaper(tokens, aids.paper);
  const { text, firstEnd } = usePreviewText();
  const aloud = usePreviewAloud(text, firstEnd);

  return (
    <CreadScreen
      layout="aids"
      spooky="aids"
      bars={{ top: paper.background, bottom: tokens.colour.wellBackground }}
      testID="screen-aids"
    >
      <AidsPreview aids={aids} paper={paper} say={aloud.say} />
      <AidsPanel aids={aids} onChange={update} onReadAloud={aloud.setReadAloud} />
    </CreadScreen>
  );
}
