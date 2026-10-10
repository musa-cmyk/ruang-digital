const message = 'Masih ada perubahan draft yang belum disimpan. Tinggalkan halaman dan abaikan perubahan tersebut?';

export function installUnsavedNavigationGuard(
  browser: Window = window,
  documentTarget: Document = document,
): () => void {
  function beforeUnload(event: BeforeUnloadEvent) {
    event.preventDefault();
    event.returnValue = '';
  }
  function guardNavigation(event: MouseEvent) {
    const target = event.target;
    const link = target instanceof Element ? target.closest('a[href]') : null;
    if (!link || link.getAttribute('href')?.startsWith('#')) return;
    if (!browser.confirm(message)) {
      event.preventDefault();
      event.stopPropagation();
    }
  }
  browser.addEventListener('beforeunload', beforeUnload);
  documentTarget.addEventListener('click', guardNavigation, true);
  return () => {
    browser.removeEventListener('beforeunload', beforeUnload);
    documentTarget.removeEventListener('click', guardNavigation, true);
  };
}
