import React, { useState } from 'react';
import { Mail, Lock, User as UserIcon, X, Check, EyeOff, Eye, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (userData: any) => void;
}

export default function AuthModal({ isOpen, onClose, onLoginSuccess }: AuthModalProps) {
  const [isLogin, setIsLogin] = useState<boolean>(true);
  const [email, setEmail] = useState<string>('');
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
    const payload = isLogin ? { email, password } : { email, username, password };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'An error occurred during authentication.');
      }

      setSuccess(isLogin ? 'Successfully logged in!' : 'Account registered successfully!');
      setTimeout(() => {
        onLoginSuccess(data);
        onClose();
        // Reset form
        setEmail('');
        setUsername('');
        setPassword('');
        setError(null);
        setSuccess(null);
      }, 1000);
    } catch (err: any) {
      setError(err.message || 'Connection failed.');
    } finally {
      setLoading(false);
    }
  };

  // Pre-fill helpers for evaluation speed
  const handlePreFill = (role: 'admin' | 'demo') => {
    setError(null);
    if (role === 'admin') {
      setEmail('admin@store.com');
      setPassword('admin123');
      setIsLogin(true);
    } else {
      setEmail('demo@user.com');
      setPassword('demo123');
      setIsLogin(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm" id="auth-modal-overlay">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8"
        id="auth-modal-card"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          id="btn-auth-close"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Modal Header */}
        <div className="text-center" id="auth-modal-header">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-500/25">
            <Sparkles className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-xl font-extrabold tracking-tight text-slate-900">
            {isLogin ? 'Welcome Back' : 'Create an Account'}
          </h2>
          <p className="mt-1 text-xs text-slate-450">
            {isLogin ? 'Sign in to access secure orders and checkout' : 'Get started with our premium e-store catalog'}
          </p>
        </div>

        {/* Fast evaluation credentials helper */}
        <div className="mt-6 rounded-2xl bg-amber-50/50 border border-amber-200/60 p-4 text-xs" id="demo-credentials-box">
          <span className="block font-bold text-amber-950 mb-2">⚡ Quick Evaluation Logins:</span>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => handlePreFill('demo')}
              className="rounded-lg bg-white border border-amber-200 px-2.5 py-1.5 text-[10px] font-bold text-amber-900 shadow-3xs hover:bg-amber-50 cursor-pointer"
              type="button"
              id="btn-prefill-customer"
            >
              Demo Customer
            </button>
            <button
              onClick={() => handlePreFill('admin')}
              className="rounded-lg bg-blue-600 text-white px-2.5 py-1.5 text-[10px] font-bold shadow-md shadow-blue-500/10 hover:bg-blue-700 transition-all cursor-pointer"
              type="button"
              id="btn-prefill-admin"
            >
              Merchant Admin
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-6 space-y-4" id="form-auth">
          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-850 font-medium" id="auth-error-msg">
              {error}
            </div>
          )}
          {success && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800 flex items-center space-x-1" id="auth-success-msg">
              <Check className="h-4 w-4 text-emerald-600" />
              <span>{success}</span>
            </div>
          )}

          {/* Email */}
          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider text-[10px]" htmlFor="auth-email">Email Address</label>
            <div className="relative mt-1">
              <Mail className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                id="auth-email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-4 pl-10 text-xs text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 transition-all duration-200"
                required
              />
            </div>
          </div>

          {/* Username (Signup Only) */}
          {!isLogin && (
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider text-[10px]" htmlFor="auth-username">Username</label>
              <div className="relative mt-1">
                <UserIcon className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  id="auth-username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. janesmith"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-4 pl-10 text-xs text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 transition-all duration-200"
                  required
                />
              </div>
            </div>
          )}

          {/* Password */}
          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider text-[10px]" htmlFor="auth-password">Password</label>
            <div className="relative mt-1">
              <Lock className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                id="auth-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-10 pl-10 text-xs text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 transition-all duration-200"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-900 cursor-pointer"
                id="btn-auth-toggle-pwd"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-blue-600 py-3 text-xs font-bold text-white shadow-md shadow-blue-500/10 hover:bg-blue-700 transition-all cursor-pointer disabled:opacity-50"
            id="btn-auth-submit"
          >
            {loading ? 'Processing...' : isLogin ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        {/* Toggle modal types */}
        <div className="mt-6 border-t border-slate-100 pt-4 text-center">
          <button
            onClick={() => {
              setIsLogin(!isLogin);
              setError(null);
            }}
            className="text-xs font-semibold text-slate-500 hover:text-blue-600 transition-colors cursor-pointer"
            id="btn-toggle-auth-type"
          >
            {isLogin ? "Don't have an account? Sign Up" : 'Already have an account? Sign In'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
