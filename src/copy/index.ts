/** The Copy_Table (Requirement 5). Entry files live in `entries/`. */
export { defineCopy, mergeCopy, type CopyEntry, type CopyTable, type PlaceholderNames } from './define';
export { COPY } from './entries';
export { sealNameKey, sealRuleKey } from './entries/seals';
export { errorCopy, type ErrorContext, type ErrorCopyKey } from './errorCopy';
export {
  copyFor,
  lookup,
  type Copy,
  type CopyArgs,
  type CopyKey,
  type CopyLookup,
  type CopyParams,
  type CopyPlaceholders,
} from './lookup';
export { fillPlaceholders, lookupEntry, placeholders, wordingFor, type CopyValue, type CopyValues } from './placeholders';
export { useCopy } from './useCopy';
