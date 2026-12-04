import type { BookDetail, FeaturedShelf, BookId, CatalogueBook, ContentVariant, DrawerId, IndexCard } from '@/domain';

/** The catalogue and book metadata (Requirements 25, 31, 33, 34, 57.2). */
export interface CatalogueRepo {
  /** Rejects `not_found` for an unknown book. */
  getBook(id: BookId): Promise<CatalogueBook>;
  /** The books with these ids, in the order given. Rejects `not_found` when any id is unknown. */
  getBooks(ids: readonly BookId[]): Promise<CatalogueBook[]>;
  /** The Book_Screen: the book, where it stands for the User and its borrow history (34.3 to 34.10). */
  getBookDetail(id: BookId): Promise<BookDetail>;
  /** The First_Book_Screen options of the day or night Content_Variant, in screen order (5.6, 5.7). */
  firstBookOptions(variant: ContentVariant): Promise<CatalogueBook[]>;
  /** Cread's featured shelf in the Content_Variant: the week's theme and its books, newest pick last. */
  featured(variant: ContentVariant): Promise<FeaturedShelf>;
  /** A drawer's index cards in the Content_Variant, shortest first (33.1, 33.5, 5.6). */
  drawer(id: DrawerId, variant: ContentVariant): Promise<IndexCard[]>;
  /**
   * Every Catalogue_Book, oldest published first (the Explore tab's "All books" shelf, user 4 Dec): its
   * Newest order is the list reversed, and it searches and sorts the list on the phone.
   */
  listAll(): Promise<CatalogueBook[]>;
  /** Index cards of the Catalogue_Books matching a non-empty query, shortest first (31.8). */
  search(query: string): Promise<IndexCard[]>;
  /** The best Catalogue_Book match for a title, author or ISBN, or null when none matches (57.2). */
  bestMatch(query: string): Promise<CatalogueBook | null>;
}
