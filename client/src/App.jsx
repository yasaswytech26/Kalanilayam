import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import PageTransition from './components/PageTransition';
import PageEnter from './components/PageEnter';
import TopLoader from './components/TopLoader';
import Home from './pages/Home';
import Events from './pages/Events';
import Register from './pages/Register';
import Success from './pages/Success';
import Contact from './pages/Contact';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import NotFound from './pages/NotFound';
import { isAdminHost } from './utils/adminHost';

export default function App() {
  useEffect(() => {
    const splash = document.getElementById('app-splash');
    if (!splash) return;
    const timer = setTimeout(() => {
      splash.classList.add('app-splash-hide');
      setTimeout(() => splash.remove(), 500);
    }, 550);
    return () => clearTimeout(timer);
  }, []);

  return <>
    <TopLoader />
    <Routes>
      {isAdminHost ? <>
        <Route path="/" element={<PageEnter><AdminDashboard /></PageEnter>} />
        <Route path="/login" element={<PageEnter><AdminLogin /></PageEnter>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </> : <>
        <Route element={<Layout><PageTransition /></Layout>}>
          <Route index element={<Home />} />
          <Route path="events" element={<Events />} />
          <Route path="register" element={<Register />} />
          <Route path="success" element={<Success />} />
          <Route path="contact" element={<Contact />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="admin/login" element={<PageEnter><AdminLogin /></PageEnter>} />
        <Route path="admin" element={<PageEnter><AdminDashboard /></PageEnter>} />
      </>}
    </Routes>
  </>;
}
