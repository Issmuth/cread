/**
 * SwapRepo on the Mock_Backend (Requirements 56.5, 59.5 to 59.12, 60.16, 60.17).
 *
 * Swaps are read after the clock step, so an untouched Swap 7 days old reads as lapsed (59.12).
 * Calling a Swap off ends it with both books left with their owners and closes its chat (60.17).
 */
import type { Swap, SwapId, SwapView } from '@/domain';
import type { SwapRepo } from '../../repositories';
import { settleChats } from '../chatSim';
import { fail, found, mutate, type MockContext } from '../context';
import { readerSummary } from '../derive';
import { settled } from '../exchangeState';
import type { MockGraph } from '../graph';
const isMine = (g: MockGraph, s: Swap): boolean => s.a === g.userId || s.b === g.userId;
function swapView(g: MockGraph, swap: Swap): SwapView {
  const mineIsA = swap.a === g.userId;
  const book = (id: string) =>
    found(
      g.exchange.paperBooks.find((b) => b.id === id),
      `Paper book "${id}"`
    );
  return {
    swap,
    with: readerSummary(g, mineIsA ? swap.b : swap.a),
    given: book(mineIsA ? swap.bookA : swap.bookB),
    received: book(mineIsA ? swap.bookB : swap.bookA),
  };
}
const swapIn = (g: MockGraph, id: SwapId): Swap =>
  found(
    g.exchange.swaps.find((s) => s.id === id && isMine(g, s)),
    `Swap "${id}"`
  );
/** Ends the User's open Swap with `id` (60.17). Call inside `mutate`. */
export function callOffIn(g: MockGraph, id: SwapId): Swap {
  const swap = swapIn(g, id);
  if (swap.state !== 'open') fail('conflict', `Swap "${id}" is not under way`);
  swap.state = 'called_off';
  return swap;
}
export function createSwapRepo(ctx: MockContext): SwapRepo {
  return {
    async list(): Promise<SwapView[]> {
      const g = await settled(ctx);
      return g.exchange.swaps.filter((s) => isMine(g, s)).map((s) => swapView(g, s));
    },
    async get(id: SwapId): Promise<SwapView> {
      const g = await settled(ctx);
      return swapView(g, swapIn(g, id));
    },
    async callOff(id: SwapId): Promise<Swap> {
      await settled(ctx);
      const now = ctx.clock.now();
      return mutate(ctx, (g) => {
        const swap = callOffIn(g, id);
        settleChats(g, now, ctx.deviceNow());
        return swap;
      });
    },
  };
}
