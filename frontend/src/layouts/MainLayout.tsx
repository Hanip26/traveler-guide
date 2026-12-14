import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { ToastContainer } from '../components/Toast';

export function MainLayout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const isFullBleed = pathname === '/';

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main
        className={
          isFullBleed
            ? 'w-full flex-1'
            : 'mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8'
        }
      >
        {children}
      </main>
      <Footer />
      <ToastContainer />
    </div>
  );
}
