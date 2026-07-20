import { Outlet } from 'react-router-dom';
import { Truck } from 'lucide-react';
import { ThemeToggle } from '../context/ThemeContext';

const AuthLayout = () => {
  return (
    <div className="min-h-[100dvh] grid grid-cols-1 lg:grid-cols-2 bg-gray-50 dark:bg-gray-900 overflow-x-hidden">
      <div className="hidden lg:flex flex-col justify-between bg-brand-600 text-white p-12 relative overflow-hidden">
        <div
          className="absolute top-0 left-0 w-full h-full opacity-20 pointer-events-none"
          style={{ backgroundImage: 'radial-gradient(circle at 20% 40%, rgba(255,255,255,0.8) 0%, transparent 60%)' }}
        />
        <div
          className="absolute bottom-0 right-0 w-3/4 h-3/4 opacity-10 pointer-events-none"
          style={{ backgroundImage: 'radial-gradient(circle at 80% 80%, rgba(0,0,0,0.8) 0%, transparent 60%)' }}
        />

        <div className="relative z-10 flex items-center gap-3">
          <Truck size={36} className="text-white drop-shadow-md" />
          <span className="text-3xl font-bold tracking-tight">SpeedyDelivery</span>
        </div>

        <div className="relative z-10">
          <h1 className="text-5xl font-extrabold leading-tight mb-6">
            Your goods,<br />delivered fast<br />and secure.
          </h1>
          <p className="text-brand-100 text-lg max-w-md leading-relaxed">
            Join the fastest growing delivery network. Manage your deliveries, track in real-time, and get your items exactly when you need them with ease.
          </p>
        </div>

        <div className="relative z-10 text-sm font-medium text-brand-200">
          © {new Date().getFullYear()} SpeedyDelivery. All rights reserved.
        </div>
      </div>

      <div className="flex flex-col justify-center items-center px-4 pt-safe pb-safe py-8 sm:p-12 lg:p-24 relative w-full min-w-0">
        <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
          <ThemeToggle />
        </div>
        <div className="w-full max-w-md min-w-0">
          <div className="flex lg:hidden items-center justify-center gap-2 mb-8 text-brand-600 dark:text-brand-500">
            <Truck size={32} />
            <span className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">SpeedyDelivery</span>
          </div>
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
