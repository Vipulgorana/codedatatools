/**
 * Behaviour of the homepage around its own search and its long list (ADR-107). Without
 * JavaScript every category is open and the search of the header stays.
 */
export function initHomeSections(): void {
  // On a phone 159 rows are a long way to scroll, so the categories start closed there.
  if (matchMedia('(max-width: 767px)').matches)
    for (const group of document.querySelectorAll<HTMLDetailsElement>('[data-home-category]'))
      group.open = false;

  for (const button of document.querySelectorAll('.cdt-home-more'))
    button.addEventListener('click', () => {
      const group = button.closest('details');
      group?.toggleAttribute('data-all', true);
      button.remove();
      // The button is gone, so the keyboard goes on with the first tool it brought.
      group?.querySelector<HTMLElement>('li:nth-child(7) a')?.focus({ preventScroll: true });
    });

  // The header shows its search only once the one of the page has scrolled away.
  const hero = document.querySelector('[data-hero-search]');
  const field = document.querySelector<HTMLElement>('[data-header-search]');
  if (!hero || !field) return;
  new IntersectionObserver(
    ([entry]) => {
      if (entry) field.toggleAttribute('data-shown', !entry.isIntersecting);
    },
    { rootMargin: '-60px 0px 0px 0px' },
  ).observe(hero);
}
