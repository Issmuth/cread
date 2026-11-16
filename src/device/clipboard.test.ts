import * as Clipboard from 'expo-clipboard';

import { copyToClipboard } from './clipboard';

describe('copyToClipboard', () => {
  it('puts the invite link on the clipboard', async () => {
    await expect(copyToClipboard('cread://invite/K7Q2')).resolves.toEqual({ kind: 'ok' });
    await expect(Clipboard.getStringAsync()).resolves.toBe('cread://invite/K7Q2');
  });

  it('reports a clipboard error as failed', async () => {
    jest.mocked(Clipboard.setStringAsync).mockRejectedValueOnce(new Error('no clipboard'));
    await expect(copyToClipboard('x')).resolves.toMatchObject({ kind: 'failed' });
  });
});
