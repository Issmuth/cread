/**
 * Speech with `expo-speech` (80.1): hearing a word in the dictionary sheet, Read aloud and reading
 * quiz questions aloud. As `#dHear` in app.js, any speech in progress stops before new speech starts.
 * Speech needs no permission. On a web browser without speech synthesis the result is `unavailable`.
 */
import * as Speech from 'expo-speech';
import { Platform } from 'react-native';

import { failed, UNAVAILABLE, type Failed, type Unavailable } from './results';

export type SpeechResult = { kind: 'done' } | { kind: 'stopped' } | Failed | Unavailable;

export type SpeakOptions = {
  /** Called as each word starts, with its position in `text` (Read aloud highlight, 42). */
  onWord?: (charIndex: number, charLength: number) => void;
};

export function speechAvailable(): boolean {
  return Platform.OS !== 'web' || 'speechSynthesis' in globalThis;
}

/** Stops any speech in progress. */
export async function stopSpeaking(): Promise<void> {
  try {
    await Speech.stop();
  } catch {
    // Nothing was speaking.
  }
}

/** Speaks `text` and resolves when it ends, is stopped, or fails. */
export async function speak(text: string, options: SpeakOptions = {}): Promise<SpeechResult> {
  if (!speechAvailable()) return UNAVAILABLE;
  await stopSpeaking();
  return new Promise<SpeechResult>((resolve) => {
    const { onWord } = options;
    try {
      Speech.speak(text, {
        onDone: () => resolve({ kind: 'done' }),
        onStopped: () => resolve({ kind: 'stopped' }),
        onError: (error: Error) => resolve(failed(error)),
        onBoundary:
          onWord === undefined
            ? null
            : (event: { charIndex: number; charLength?: number }) =>
                onWord(event.charIndex, event.charLength ?? 0),
      });
    } catch (error) {
      resolve(failed(error));
    }
  });
}
