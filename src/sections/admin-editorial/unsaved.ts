import { useEffect } from 'react';
import { NavigationType, unstable_useBlocker as useBlocker } from 'react-router-dom';

const eventName = 'editorial:navigate';
const discardMessage = 'Discard unsaved editorial changes?';
export const allowEditorialNavigation = () => window.dispatchEvent(new Event(eventName, { cancelable: true }));

export function useUnsavedArticleHistory(dirty: boolean) {
  const blocker = useBlocker(({ historyAction, currentLocation, nextLocation }) =>
    dirty && historyAction === NavigationType.Pop &&
    (currentLocation.pathname !== nextLocation.pathname || currentLocation.search !== nextLocation.search)
  );

  useEffect(() => {
    if (blocker.state !== 'blocked') return undefined;
    if (dirty && !window.confirm(discardMessage)) {
      blocker.reset();
      return undefined;
    }
    // Let the router restore the current history entry before replaying the traversal.
    const retry = window.setTimeout(blocker.proceed, 0);
    return () => window.clearTimeout(retry);
  }, [blocker, dirty]);
}

export function useUnsavedEditorial(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return undefined;
    const confirm = (event: Event) => {
      if (!window.confirm(discardMessage)) {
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
