/** Wires the static [data-share] button rendered in ToolLayout for canonical URL sharing. */
export function initShareButton(): void {
  const share = document.querySelector<HTMLButtonElement>('[data-share]');
  share?.addEventListener('click', async () => {
    const url = share.dataset['share'];
    const status = document.querySelector<HTMLElement>('[data-share-status]');
    const label = share.querySelector<HTMLElement>('[data-share-label]');
    if (!status || !url) return;
    try {
      // The share sheet is for phones and tablets. On a computer a copied link is what helps.
      if (matchMedia('(pointer: coarse)').matches && navigator.share) {
        await navigator.share({ title: document.title, url });
        status.textContent = 'Link shared.';
      } else {
        await navigator.clipboard.writeText(url);
        status.textContent = 'Link copied.';
        if (label) {
          label.textContent = 'Link copied';
          window.setTimeout(() => {
            label.textContent = 'Share';
          }, 2500);
        }
      }
    } catch (error) {
      // Closing the share sheet is not a mistake.
      if (error instanceof DOMException && error.name === 'AbortError') return;
      status.textContent = `The link could not be copied: ${url}`;
    }
  });
}
