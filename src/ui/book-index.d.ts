declare module 'virtual:book-index' {
  import type { Listing } from '../core/shelf.ts';

  const listings: readonly Listing[];
  export default listings;
}
