/** Wires the static [data-share] button rendered in ToolLayout for canonical URL sharing. */
export function initShareButton(): void {
  const share = document.querySelector<HTMLButtonElement>('[data-share]');
  share?.addEventListener('click', async () => {
    const url = share.dataset['share'];
    const status = document.querySelector<HTMLElement>('[data-share-status]');
    const label = share.querySelector<HTMLElement>('[data-share-label]');
    if (!status || !url) return;
    try {
      if (navigator.share) {
        await navigator.share({ url });
        status.textContent = 'Shared canonical page link.';
      } else {
        await navigator.clipboard.writeText(url);
        status.textContent = 'Canonical page link copied.';
        if (label) {
          label.textContent = 'Copied';
          window.setTimeout(() => {
            label.textContent = 'Share';
          }, 2500);
        }
      }
    } catch {
      status.textContent = `Copy failed. Canonical URL: ${url}`;
    }
  });
}
