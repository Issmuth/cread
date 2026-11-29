/**
 * A long press on a line looks up the word under the finger (decision I84), found by measuring the
 * line's own pieces; a tap passes on to the page. Measured with a fixed-width measurer, as Jest has
 * no fonts.
 */
import { fireEvent, render, screen } from '@testing-library/react-native';

import { createLineMeasurer } from '@/engines/lineMeasure';
import { ThemeProvider } from '@/theme/ThemeProvider';

import type { ReaderFit } from './pagination/usePageFit';
import { PageLine, type PressedWord } from './PageLine';

// every character 10 pt wide; a gap a space (10) plus 2 of word spacing
const measurer = createLineMeasurer((w) => w.length * 10, 10, { letterSpacing: 0, wordSpacing: 2 });
const fit = { measurer, fontFamily: 'serif', fontSize: 16, lineHeight: 24, letterSpacing: 0, wordSpacing: 2 } as unknown as ReaderFit;
const text = '“But the raven’s cry.';

async function renderLine(onWord: (w: PressedWord) => void, onTap = jest.fn()) {
  await render(
    <ThemeProvider>
      <PageLine
        text={text}
        line={{ start: 0, end: text.length, indent: 0, top: 0, paragraphStart: true }}
        marks={{}}
        fit={fit}
        ink="#000"
        selected={null}
        hunting={false}
        huntFound={false}
        onWord={onWord}
        onTap={onTap}
        onHit={jest.fn()}
        onMiss={jest.fn()}
      />
    </ThemeProvider>,
  );
  return screen.getByLabelText(text);
}

describe('PageLine long press', () => {
  it('looks up the word under the finger, the word an opening quote opens, and nothing on a gap', async () => {
    const onWord = jest.fn();
    const line = await renderLine(onWord);
    // “But (0-40) gap (40-52) the (52-82) gap (82-94) raven’s (94-164)
    await fireEvent(line, 'longPress', { nativeEvent: { locationX: 2 } });
    await fireEvent(line, 'longPress', { nativeEvent: { locationX: 100 } });
    await fireEvent(line, 'longPress', { nativeEvent: { locationX: 45 } });
    expect(onWord.mock.calls.map(([w]: [PressedWord]) => [w.word, w.lookup])).toEqual([
      ['But', 'but'],
      ['raven’s', 'raven'],
    ]);
  });

  it('passes a tap on to the page, and offers a look-up action per word to screen readers', async () => {
    const onTap = jest.fn();
    const onWord = jest.fn();
    const line = await renderLine(onWord, onTap);
    await fireEvent.press(line);
    expect(onTap).toHaveBeenCalledTimes(1);
    expect(onWord).not.toHaveBeenCalled();
    const labels = (line.props.accessibilityActions as { label?: string }[]).map((a) => a.label);
    expect(labels).toEqual(['Look up But', 'Look up the', 'Look up raven’s', 'Look up cry']);
  });
});
