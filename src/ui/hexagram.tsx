/** Six bars. The first digit is the bottom one, and the stylesheet stacks them upward. */
export function Hexagram({ lines }: { readonly lines: string }) {
  return (
    <div class="hexagram" role="img" aria-label="Hexagram figure">
      {Array.from(lines, (line, index) => (
        <div key={index} class={line === '0' ? 'bar is-broken' : 'bar'} />
      ))}
    </div>
  );
}
