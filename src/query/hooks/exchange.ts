/** The exchange (Paper_Shelves, Swap_Requests, Swaps and handovers), swap chat and Meet_Ups, and places. */
import type {
  ChatEntryId,
  ClubPlace,
  HandoverWho,
  MeetPlaceOption,
  MeetUpProposal,
  NewPaperBook,
  PaperBook,
  PaperBookId,
  PaperBookUpdate,
  PaperShelfOwner,
  PublicPlace,
  ReaderId,
  RequestId,
  SavedPlace,
  SwapAnswer,
  SwapChat,
  SwapId,
  SwapRequestView,
  SwapView,
  TheirShelf,
} from '@/domain';

import { keys } from '../keys';
import { useRepoMutation, useRepoQuery, type RepoQueryOptions as Opts } from '../repoHooks';

// Paper_Shelves and Swap_Requests

export function useMyPaperShelf(options?: Opts<PaperBook[]>) {
  return useRepoQuery(keys.exchange.myShelf(), (r) => r.exchange.myShelf(), options);
}

export function useShelvesToBrowse(options?: Opts<PaperShelfOwner[]>) {
  return useRepoQuery(keys.exchange.browse(), (r) => r.exchange.shelvesToBrowse(), options);
}

export function useTheirShelf(ownerId: ReaderId, options?: Opts<TheirShelf>) {
  return useRepoQuery(keys.exchange.theirShelf(ownerId), (r) => r.exchange.theirShelf(ownerId), options);
}

export function useIncomingRequests(options?: Opts<SwapRequestView[]>) {
  return useRepoQuery(keys.exchange.incoming(), (r) => r.exchange.incoming(), options);
}

export function useOutgoingRequests(options?: Opts<SwapRequestView[]>) {
  return useRepoQuery(keys.exchange.outgoing(), (r) => r.exchange.outgoing(), options);
}

export function useSwapRequest(id: RequestId, options?: Opts<SwapRequestView>) {
  return useRepoQuery(keys.exchange.request(id), (r) => r.exchange.getRequest(id), options);
}

export function useAddPaperBookMutation() {
  return useRepoMutation('exchange.addPaperBook', (r, book: NewPaperBook) => r.exchange.addPaperBook(book));
}

export function useUpdatePaperBookMutation() {
  return useRepoMutation(
    'exchange.updatePaperBook',
    (r, v: { readonly id: PaperBookId; readonly update: PaperBookUpdate }) => r.exchange.updatePaperBook(v.id, v.update),
  );
}

export function useRemovePaperBookMutation() {
  return useRepoMutation('exchange.removePaperBook', (r, id: PaperBookId) => r.exchange.removePaperBook(id));
}

export function useAskSwapMutation() {
  return useRepoMutation('exchange.ask', (r, v: { readonly ownerId: ReaderId; readonly bookId: PaperBookId }) =>
    r.exchange.ask(v.ownerId, v.bookId),
  );
}

export function useWithdrawRequestMutation() {
  return useRepoMutation('exchange.withdraw', (r, id: RequestId) => r.exchange.withdraw(id));
}

export function useAnswerRequestMutation() {
  return useRepoMutation('exchange.answer', (r, v: { readonly id: RequestId; readonly answer: SwapAnswer }) =>
    r.exchange.answer(v.id, v.answer),
  );
}

export function useRecordHandoverMutation() {
  return useRepoMutation('exchange.recordHandover', (r, v: { readonly swapId: SwapId; readonly who: HandoverWho }) =>
    r.exchange.recordHandover(v.swapId, v.who),
  );
}

// Swaps

export function useSwaps(options?: Opts<SwapView[]>) {
  return useRepoQuery(keys.swap.list(), (r) => r.swap.list(), options);
}

export function useSwap(id: SwapId, options?: Opts<SwapView>) {
  return useRepoQuery(keys.swap.detail(id), (r) => r.swap.get(id), options);
}

export function useCallOffSwapMutation() {
  return useRepoMutation('swap.callOff', (r, id: SwapId) => r.swap.callOff(id));
}

// swap chat and Meet_Ups

export function useSwapChat(swapId: SwapId, options?: Opts<SwapChat>) {
  return useRepoQuery(keys.chat.detail(swapId), (r) => r.chat.get(swapId), options);
}

export function useMeetPlaces(swapId: SwapId, options?: Opts<MeetPlaceOption[]>) {
  return useRepoQuery(keys.chat.meetPlaces(swapId), (r) => r.chat.meetPlaces(swapId), options);
}

export function useSendChatMutation() {
  return useRepoMutation('chat.send', (r, v: { readonly swapId: SwapId; readonly text: string }) =>
    r.chat.send(v.swapId, v.text),
  );
}

export function useProposeMeetUpMutation() {
  return useRepoMutation('chat.propose', (r, v: { readonly swapId: SwapId; readonly proposal: MeetUpProposal }) =>
    r.chat.propose(v.swapId, v.proposal),
  );
}

export function useAgreeMeetUpMutation() {
  return useRepoMutation('chat.agree', (r, v: { readonly swapId: SwapId; readonly proposalId: ChatEntryId }) =>
    r.chat.agree(v.swapId, v.proposalId),
  );
}

export function useDeclineMeetUpMutation() {
  return useRepoMutation('chat.declineProposal', (r, v: { readonly swapId: SwapId; readonly proposalId: ChatEntryId }) =>
    r.chat.declineProposal(v.swapId, v.proposalId),
  );
}

// places

export function usePlaceSearch(query: string, options?: Opts<PublicPlace[]>) {
  return useRepoQuery(keys.place.search(query), (r) => r.place.search(query), options);
}

export function useSavedPlaces(options?: Opts<SavedPlace[]>) {
  return useRepoQuery(keys.place.saved(), (r) => r.place.saved(), options);
}

export function useClubPlaces(options?: Opts<ClubPlace[]>) {
  return useRepoQuery(keys.place.clubPlaces(), (r) => r.place.clubPlaces(), options);
}

export function useSavePlaceMutation() {
  return useRepoMutation('place.save', (r, place: PublicPlace) => r.place.save(place));
}

export function useRemovePlaceMutation() {
  return useRepoMutation('place.remove', (r, name: string) => r.place.remove(name));
}
