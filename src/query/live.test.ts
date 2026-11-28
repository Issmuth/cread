import { QueryClient } from '@tanstack/react-query';

import { keys } from './keys';
import { applyLiveAreas } from './live';

describe('Live_Channel invalidation (task 16.2)', () => {
  it('invalidates the queries of each named area, ignoring names it does not know', async () => {
    const client = new QueryClient();
    client.setQueryData(keys.inbox.all, 1);
    client.setQueryData([...keys.feed.all, 'list'], 2);
    client.setQueryData(keys.shelf.all, 3);
    await applyLiveAreas(client, ['inbox', 'feed', 'feed', 'nonsense']);
    expect(client.getQueryState(keys.inbox.all)?.isInvalidated).toBe(true);
    expect(client.getQueryState([...keys.feed.all, 'list'])?.isInvalidated).toBe(true);
    expect(client.getQueryState(keys.shelf.all)?.isInvalidated).toBe(false);
  });
});
