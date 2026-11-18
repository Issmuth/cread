/**
 * `boldParts`: a Copy_Table line split at its `<b>…</b>` marks, the Prototype's bold runs inside a
 * line (`<p><b>Irisftw is 46 pages ahead.</b> Answer right…</p>`). An unclosed `<b>` runs to the end.
 *
 * Pure TypeScript: no React, React Native or DOM imports.
 */
export interface TextPart {
  readonly text: string;
  readonly bold: boolean;
}

const OPEN = '<b>';
const CLOSE = '</b>';

export function boldParts(line: string): TextPart[] {
  const parts: TextPart[] = [];
  let rest = line;
  while (rest.length > 0) {
    const open = rest.indexOf(OPEN);
    if (open < 0) {
      parts.push({ text: rest, bold: false });
      break;
    }
    if (open > 0) parts.push({ text: rest.slice(0, open), bold: false });
    const after = rest.slice(open + OPEN.length);
    const close = after.indexOf(CLOSE);
    const bold = close < 0 ? after : after.slice(0, close);
    if (bold.length > 0) parts.push({ text: bold, bold: true });
    rest = close < 0 ? '' : after.slice(close + CLOSE.length);
  }
  return parts;
}

/** The line as read without its marks (accessibility labels, speech). */
export function plainText(line: string): string {
  return boldParts(line)
    .map((p) => p.text)
    .join('');
}
