/** A plain GET form, so search works without JavaScript. */
export function SearchBox({ defaultValue }: { defaultValue?: string }) {
  return (
    <form action="/resources" role="search" className="flex w-full gap-2">
      <input name="q" type="search" aria-label="Search rooms" placeholder="Room or building" defaultValue={defaultValue} className="field mt-0 flex-1" />
      <button className="button">Search</button>
    </form>
  );
}
