import type { ChatEntryId, MeetPlaceOption, MeetUpProposal, SwapChat, SwapId } from '@/domain';

/**
 * The swap chat and Meet_Ups (Requirement 60). The other member's replies and typing indicator arrive
 * after a call resolves (60.5, 60.14), so callers read the chat again with `get`.
 * Every change rejects `conflict` once the chat is closed (60.17, 60.18).
 */
export interface ChatRepo {
  /** Rejects `not_found` unless the User is one of the Swap's two members (60.1). */
  get(swapId: SwapId): Promise<SwapChat>;
  /** Sends a message of 1 to 240 characters (60.4, 60.5). Rejects `invalid_input` otherwise. */
  send(swapId: SwapId, text: string): Promise<SwapChat>;
  /** "Send the proposal", saving a searched place when asked (60.14). */
  propose(swapId: SwapId, proposal: MeetUpProposal): Promise<SwapChat>;
  /** "Agree" on a proposal: sets the Meet_Up and marks other open proposals past (60.6, 60.15). */
  agree(swapId: SwapId, proposalId: ChatEntryId): Promise<SwapChat>;
  /** "Another time": marks the proposal past and adds the User's message (60.7). */
  declineProposal(swapId: SwapId, proposalId: ChatEntryId): Promise<SwapChat>;
  /** The Meet_Sheet's Place list: places of the clubs both members share, then the User's saved places (60.10). */
  meetPlaces(swapId: SwapId): Promise<MeetPlaceOption[]>;
}
