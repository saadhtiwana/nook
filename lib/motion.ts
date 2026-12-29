/** Applies a change to the page and lets rows that have a view-transition-name slide to their new place. */
export function smoothly(update: () => void) {
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return update();
  document.startViewTransition(async () => {
    update();
    // React and the query cache draw on the next task, so the new picture is taken just after it.
    await new Promise((done) => setTimeout(done, 20));
  });
}
