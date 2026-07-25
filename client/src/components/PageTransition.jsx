import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import PageEnter from './PageEnter';

export default function PageTransition() {
  const location = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [location.pathname]);
  return <PageEnter key={location.pathname}><Outlet /></PageEnter>;
}
