import * as Speech from 'expo-speech';
import type { SpeechOptions } from 'expo-speech';

import { speak } from './speech';

const speech = jest.mocked(Speech);

afterEach(() => jest.clearAllMocks());

describe('speak', () => {
  it('stops earlier speech, passes word boundaries on and resolves when done', async () => {
    speech.speak.mockImplementationOnce((_text: string, options?: SpeechOptions) => {
      const boundary = options?.onBoundary as ((ev: { charIndex: number; charLength: number }) => void) | null;
      boundary?.({ charIndex: 5, charLength: 7 });
      options?.onDone?.();
    });
    const onWord = jest.fn();
    await expect(speak('Call Ishmael.', { onWord })).resolves.toEqual({ kind: 'done' });
    expect(speech.stop).toHaveBeenCalledTimes(1);
    expect(speech.stop.mock.invocationCallOrder[0]).toBeLessThan(
      speech.speak.mock.invocationCallOrder[0]
    );
    expect(speech.speak).toHaveBeenCalledWith('Call Ishmael.', expect.any(Object));
    expect(onWord).toHaveBeenCalledWith(5, 7);
  });

  it('resolves stopped when the speech is stopped', async () => {
    speech.speak.mockImplementationOnce((_text: string, options?: SpeechOptions) => {
      options?.onStopped?.();
    });
    await expect(speak('garret')).resolves.toEqual({ kind: 'stopped' });
  });

  it('resolves failed on a speech error', async () => {
    speech.speak.mockImplementationOnce((_text: string, options?: SpeechOptions) => {
      options?.onError?.(new Error('no voice'));
    });
    await expect(speak('garret')).resolves.toMatchObject({ kind: 'failed' });
  });
});
