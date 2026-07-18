import React from 'react';
import { ShoppingCart, LayoutDashboard, Store, LogIn, LogOut, User as UserIcon, ShieldAlert } from 'lucide-react';
import { User } from '../types';

interface NavbarProps {
  currentUser: User | null;
  cartCount: number;
  currentView: 'store' | 'cart' | 'dashboard' | 'orders';
  setView: (view: 'store' | 'cart' | 'dashboard' | 'orders') => void;
  onOpenAuth: () => void;
  onLogout: () => void;
  toggleRole: () => void;
}

export default function Navbar({
  currentUser,
  cartCount,
  currentView,
  setView,
  onOpenAuth,
  onLogout,
  toggleRole
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200/80 bg-white/90 backdrop-blur-md" id="app-header">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <div 
          className="flex cursor-pointer items-center space-x-2.5 group" 
          onClick={() => setView('store')}
          id="nav-logo"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-500/20 transition-transform group-hover:scale-105">
            <Store className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
              Nexus<span className="text-blue-600 font-bold ml-1">E-Store</span>
            </h1>
          </div>
        </div>

        {/* Quick Demo Assist Banner */}
        <div className="hidden md:flex items-center space-x-2 rounded-full bg-blue-50/55 border border-blue-100/80 px-3.5 py-1 text-xs text-blue-800" id="dev-role-switcher">
          <ShieldAlert className="h-3.5 w-3.5 text-blue-600" />
          <span>Role: <strong>{currentUser ? currentUser.role.toUpperCase() : 'VISITOR'}</strong></span>
          <button 
            onClick={toggleRole}
            className="ml-2 font-semibold underline hover:text-blue-900 cursor-pointer text-blue-600"
            title="Switch user role for testing purposes"
            id="btn-toggle-role"
          >
            (Switch)
          </button>
        </div>

        {/* Navigation Elements */}
        <nav className="flex items-center space-x-1.5 sm:space-x-3" id="nav-elements">
          {/* Storefront Link */}
          <button
            onClick={() => setView('store')}
            className={`flex items-center space-x-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold tracking-wide transition-all duration-200 ${
              currentView === 'store'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/10'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
            id="nav-store-link"
          >
            <Store className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Store</span>
          </button>

          {/* Cart Link with Badge */}
          <button
            onClick={() => setView('cart')}
            className={`relative flex items-center space-x-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold tracking-wide transition-all duration-200 ${
              currentView === 'cart'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/10'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
            id="nav-cart-link"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Cart</span>
            {cartCount > 0 && (
              <span 
                className={`absolute -top-1 -right-1 flex h-4.5 w-4.5 items-center justify-center rounded-full text-[9px] font-bold ring-2 transition-all animate-pulse ${
                  currentView === 'cart' ? 'bg-white text-blue-600 ring-blue-600' : 'bg-blue-600 text-white ring-white'
                }`}
                id="cart-badge-count"
              >
                {cartCount}
              </span>
            )}
          </button>

          {/* Admin Dashboard Link */}
          <button
            onClick={() => setView('dashboard')}
            className={`flex items-center space-x-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold tracking-wide transition-all duration-200 ${
              currentView === 'dashboard'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/10'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
            id="nav-dashboard-link"
          >
            <LayoutDashboard className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Dashboard</span>
          </button>

          {/* User auth controls */}
          <div className="h-5 w-px bg-slate-200 hidden sm:block mx-1"></div>

          {currentUser ? (
            <div className="flex items-center space-x-2" id="nav-user-logged">
              <div className="hidden lg:flex flex-col text-right">
                <span className="text-xs font-bold text-slate-800 leading-none">{currentUser.username}</span>
                <span className="text-[10px] text-slate-400 font-semibold capitalize mt-0.5">{currentUser.role}</span>
              </div>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-100 font-bold text-xs uppercase">
                {currentUser.username.substring(0, 2)}
              </div>
              <button
                onClick={onLogout}
                className="rounded-xl p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                title="Log Out"
                id="btn-logout"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="flex items-center space-x-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-blue-500/15 hover:bg-blue-700 transition-all cursor-pointer"
              id="btn-login-trigger"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Login</span>
            </button>
          )}
        </nav>
      </div>
      
      {/* Mobile Demo Switcher Bar */}
      <div className="flex md:hidden items-center justify-between bg-blue-50/55 border-t border-b border-blue-100 px-4 py-1.5 text-xs text-blue-800">
        <div className="flex items-center space-x-1.5">
          <ShieldAlert className="h-3.5 w-3.5 text-blue-600" />
          <span>Role: <strong>{currentUser ? currentUser.role.toUpperCase() : 'VISITOR'}</strong></span>
        </div>
        <button 
          onClick={toggleRole}
          className="font-bold underline hover:text-blue-900 cursor-pointer text-blue-600"
          id="btn-toggle-role-mobile"
        >
          Switch Role
        </button>
      </div>
    </header>
  );
}
