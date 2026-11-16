import type { Seal } from '@/domain';

/** Wax_Seals (Requirement 62). */
export interface SealRepo {
  /** The 24 seals in family order, each with its progress computed from the User's data (62.1, 62.5). */
  list(): Promise<Seal[]>;
}
