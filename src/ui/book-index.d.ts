declare module 'virtual:book-index' {
  const listings: readonly import('../core/shelf.ts').Listing[];
  export default listings;
}
