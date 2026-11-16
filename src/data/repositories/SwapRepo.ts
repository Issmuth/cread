import type { Swap, SwapId, SwapView } from '@/domain';

/** Agreed Swaps (Requirements 56.5, 59.5 to 59.12, 60.16, 60.17). Handovers are recorded through `ExchangeRepo`. */
export interface SwapRepo {
  /** The User's Swaps, under way and done (56.5). */
  list(): Promise<SwapView[]>;
  /** The Swap_Done_Screen (59.5 to 59.9). Rejects `not_found` for an unknown Swap. */
  get(id: SwapId): Promise<SwapView>;
  /** "Call off this swap": ends the Swap with both books left with their owners (60.17). */
  callOff(id: SwapId): Promise<Swap>;
}
