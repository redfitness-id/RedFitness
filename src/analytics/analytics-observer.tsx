import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { analytics } from './gtm';

export default function AnalyticsObserver() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    analytics.visit(pathname, search);
  }, [pathname, search]);

  return null;
}
