/** The Client_Adapter to the Cread_API (backend Requirement 36). The phone's token store is `./secureTokenStore`. */
export { createHttpRepositories, type FetchLike, type HttpClient, type HttpRepositoriesOptions } from './createHttpRepositories';
export { isRead, REPO_READS } from './reads';
export { memoryTokenStore, type TokenStore } from './tokenStore';
