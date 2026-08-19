import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ThemeToggler } from '../common/ThemeToggler';
import {
  Car,
  Wrench,
  Fuel,
  BellRing,
  DollarSign,
  LayoutDashboard,
  UserCog,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  AlertTriangle,
  Gauge,
  Settings,
  Calendar
} from 'lucide-react';

interface SidebarItem {
  name: string;
  path: string;
  icon: React.ComponentType<any>;
}

export const DashboardLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { profile, signOut, isMockMode } = useAuth();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showConfigAlert, setShowConfigAlert] = useState(true);

  const navigationItems: SidebarItem[] = [
    { name: 'Dashboard',   path: '/dashboard', icon: LayoutDashboard },
    { name: 'Vehicles',    path: '/vehicles',  icon: Car },
    { name: 'Bookings',    path: '/bookings',  icon: Calendar },
    { name: 'Service Logs',path: '/services',  icon: Wrench },
    { name: 'Fuel Logs',   path: '/fuel',      icon: Fuel },
    { name: 'Reminders',   path: '/reminders', icon: BellRing },
    { name: 'Expenses',    path: '/expenses',  icon: DollarSign },
    { name: 'Profile',     path: '/profile',   icon: UserCog },
  ];

  if (profile?.is_admin) {
    navigationItems.push({
      name: 'Admin Panel',
      path: '/admin',
      icon: ShieldCheck,
    });
  }

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  const SpinningGear = () => (
    <Settings
      className="w-5 h-5 text-[var(--color-primary)] opacity-30"
      style={{ animation: 'spin 8s linear infinite' }}
    />
  );

  return (
    <div className="min-h-screen bg-[var(--color-background)] flex flex-col md:flex-row">

      {/* ─── Mobile Top Header ─── */}
      <header className="md:hidden flex items-center justify-between px-5 py-4 border-b border-[var(--color-border)] bg-[var(--color-card)] shadow-md z-30">
        <div
          className="flex items-center gap-3 cursor-pointer"
          onClick={() => navigate('/')}
        >
          <div className="p-2 btn-engine rounded-xl text-white shadow-md">
            <Gauge className="w-5 h-5" />
          </div>
          <span className="font-black text-lg" style={{ fontFamily: 'Outfit, sans-serif' }}>
            AutoCare <span className="text-[var(--color-primary)]">AI</span>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggler />
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 text-[var(--color-foreground)] hover:bg-[var(--color-secondary)] rounded-xl transition-colors"
            aria-label="Toggle sidebar"
          >
            {isSidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </header>

      {/* ─── Sidebar Panel ─── */}
      <aside
        className={`fixed inset-y-0 left-0 transform ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } md:relative md:translate-x-0 transition-transform duration-300 ease-in-out z-40 w-64 flex flex-col justify-between
          border-r border-[var(--color-border)] bg-[var(--color-card)] dark:bg-[hsl(220,16%,9%)] shadow-2xl md:shadow-none`}
      >
        <div className="flex flex-col flex-1 overflow-hidden">

          {/* Logo / Brand */}
          <div
            className="hidden md:flex items-center gap-3 px-5 py-5 border-b border-[var(--color-border)] cursor-pointer"
            onClick={() => navigate('/')}
          >
            <div className="p-2 btn-engine rounded-xl text-white shadow-md shadow-[var(--color-primary)]/30">
              <Gauge className="w-6 h-6" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-black text-xl tracking-tight" style={{ fontFamily: 'Outfit, sans-serif' }}>
                AutoCare<span className="text-[var(--color-primary)]"> AI</span>
              </span>
              <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--color-muted-foreground)] mt-0.5">
                Vehicle Command Center
              </span>
            </div>
          </div>

          {/* Mode badge */}
          {isMockMode && (
            <div className="mx-4 mt-3 px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center gap-2">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-500">Demo Workspace</span>
            </div>
          )}

          {/* Navigation */}
          <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.name}
                  to={item.path}
                  onClick={() => setIsSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3.5 px-4 py-3 rounded-xl font-bold text-sm transition-all duration-200 ${
                      isActive
                        ? 'bg-[var(--color-primary)] text-white shadow-lg shadow-[var(--color-primary)]/30'
                        : 'text-[var(--color-muted-foreground)] hover:bg-[var(--color-secondary)] hover:text-[var(--color-foreground)]'
                    }`
                  }
                >
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  {item.name}
                </NavLink>
              );
            })}
          </nav>

          {/* Decorative gear at bottom of nav */}
          <div className="flex justify-center pb-3">
            <SpinningGear />
          </div>
        </div>

        {/* ─── User Block ─── */}
        <div className="p-3 border-t border-[var(--color-border)]">
          <div className="flex items-center gap-3 px-3 py-3 rounded-xl bg-[var(--color-secondary)]/40 mb-2">
            <div className="relative flex-shrink-0">
              <img
                src={
                  profile?.avatar_url ||
                  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=80'
                }
                alt="User profile avatar"
                className="w-9 h-9 rounded-full border-2 border-[var(--color-primary)]/30 object-cover"
              />
              <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[var(--color-card)] bg-green-500" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-black text-sm text-[var(--color-foreground)] truncate">
                {profile?.full_name || 'Guest Driver'}
              </span>
              <span className="text-[10px] font-bold text-[var(--color-muted-foreground)] truncate uppercase tracking-wider">
                {isMockMode ? 'Offline Mode' : 'Cloud Synced'}
              </span>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-rose-500 hover:bg-rose-500/10 rounded-xl text-sm font-bold transition-all"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* ─── Main Content ─── */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* Desktop Top Bar */}
        <header className="hidden md:flex items-center justify-between px-8 py-4 border-b border-[var(--color-border)] bg-[var(--color-card)] dark:bg-[hsl(220,16%,9%)] shadow-sm z-20">
          <div className="flex items-center gap-3">
            <div className="w-1 h-7 rounded-full bg-gradient-to-b from-[var(--color-primary)] to-amber-400" />
            <h1 className="font-black text-xl tracking-tight" style={{ fontFamily: 'Outfit, sans-serif' }}>
              Command Center
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-black uppercase tracking-wider ${
              isMockMode
                ? 'bg-amber-500/10 border border-amber-500/20 text-amber-500'
                : 'bg-green-500/10 border border-green-500/20 text-green-500'
            }`}>
              {isMockMode ? (
                <><AlertTriangle className="w-3.5 h-3.5" /> Demo Mode</>
              ) : (
                <><ShieldCheck className="w-3.5 h-3.5" /> Supabase Live</>
              )}
            </div>
            <ThemeToggler />
          </div>
        </header>

        {/* Demo Mode Banner */}
        {isMockMode && showConfigAlert && (
          <div className="bg-amber-500/8 border-b border-amber-500/20 px-6 py-2.5 text-xs flex justify-between items-center">
            <span className="flex items-center gap-2 text-amber-700 dark:text-amber-300 font-semibold">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
              <span>
                <strong className="font-black">Demo Mode Active:</strong> No Supabase config detected. Data saved to browser localStorage.{' '}
                <span className="underline cursor-pointer" onClick={() => navigate('/profile')}>
                  Configure credentials →
                </span>
              </span>
            </span>
            <button
              onClick={() => setShowConfigAlert(false)}
              className="hover:bg-amber-500/15 p-1 rounded transition-colors text-amber-600 dark:text-amber-300 ml-4"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Page Content */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto bg-[var(--color-background)]">
          <div className="max-w-7xl mx-auto space-y-8" style={{ animation: 'fade-in 0.4s ease-out both' }}>
            {children}
          </div>
        </main>
      </div>

      {/* Mobile overlay */}
      {isSidebarOpen && (
        <div
          onClick={() => setIsSidebarOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 md:hidden"
        />
      )}
    </div>
  );
};
