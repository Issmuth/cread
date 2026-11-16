/**
 * Copied links and texts with `expo-clipboard` (80.1, 80.5): the invite links the Mock_Backend makes
 * (`cread://invite/{code}`) and any other copied text. Copying needs no permission.
 */
import * as Clipboard from 'expo-clipboard';

import { failed, type Failed } from './results';

export type CopyResult = { kind: 'ok' } | Failed;

export async function copyToClipboard(text: string): Promise<CopyResult> {
  try {
    const copied = await Clipboard.setStringAsync(text);
    return copied ? { kind: 'ok' } : failed(new Error('The clipboard did not take the text.'));
  } catch (error) {
    return failed(error);
  }
}
