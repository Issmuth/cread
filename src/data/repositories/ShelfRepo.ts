import type { BookId, ContentVariant, FinishedBook, Library } from '@/domain';

/** The User's Reading, Finished and Up next shelves (Requirements 25.7, 31, 32, 33.4, 45.9). */
export interface ShelfRepo {
  /** The three shelves; Up next follows the day or night Content_Variant (5.6, 5.7). */
  getLibrary(variant: ContentVariant): Promise<Library>;
  /** "Start reading": puts the book on the Reading shelf, keeping it on Finished if it is there (25.7). */
  addToReading(bookId: BookId): Promise<Library>;
  /** "Add to shelf" from a drawer (33.4). */
  addToUpNext(bookId: BookId): Promise<Library>;
  /** "Off Up next" on the Book_Screen (34.5): takes the book off Up next in both Content_Variants. */
  removeFromUpNext(bookId: BookId): Promise<Library>;
  /** Moves the book to the Finished shelf with today's date on the Mock_Clock (45.9). */
  markFinished(bookId: BookId): Promise<FinishedBook>;
}
