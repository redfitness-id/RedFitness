import { useEffect } from 'react';

const eventName = 'editorial:navigate';
export const allowEditorialNavigation = () => window.dispatchEvent(new Event(eventName, { cancelable: true }));

export function useUnsavedEditorial(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return undefined;
    const confirm = (event: Event) => {
      if (!window.confirm('Discard unsaved editorial changes?')) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    const link = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element && event.target.closest('a[href]');
      if (anchor instanceof HTMLAnchorElement && (!anchor.target || anchor.target === '_self') && anchor.href !== location.href) confirm(event);
    };
    window.addEventListener(eventName, confirm);
    window.addEventListener('beforeunload', beforeUnload);
    document.addEventListener('click', link, true);
    return () => {
      window.removeEventListener(eventName, confirm);
      window.removeEventListener('beforeunload', beforeUnload);
      document.removeEventListener('click', link, true);
    };
  }, [dirty]);
}
