import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ThemeToggler } from '../components/common/ThemeToggler';
import { ArrowLeft, Mail, Lock, User, Gauge, Loader, Wrench, Fuel, BellRing } from 'lucide-react';

export default function Auth() {
  const navigate = useNavigate();
  const { signIn, signUp, user } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  React.useEffect(() => {
    if (user) navigate('/dashboard');
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setAuthError(null);
    setSuccessMsg(null);

    try {
      if (isLogin) {
        const { error } = await signIn(email, password);
        if (error) {
          setAuthError(error.message || 'Failed to sign in. Check your credentials and try again.');
        } else {
          setSuccessMsg('Engine started! Taking you to your garage...');
          setTimeout(() => navigate('/dashboard'), 1000);
        }
      } else {
        if (!fullName.trim()) {
          setAuthError("Please enter your full name to register.");
          setLoading(false);
          return;
        }
        const { error } = await signUp(email, password, fullName);
        if (error) {
          setAuthError(error.message || 'Registration failed. Please try again.');
        } else {
          setSuccessMsg('Garage registered! Buckle up — your dashboard is loading...');
          setTimeout(() => navigate('/dashboard'), 1500);
        }
      }
    } catch (err: any) {
      setAuthError(err.message || 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--color-background)] text-[var(--color-foreground)] flex flex-col justify-center items-center px-4 relative overflow-hidden transition-colors duration-300">

      {/* Mechanical grid background */}
      <div className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `
            linear-gradient(rgba(0,0,0,0.04) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0,0,0,0.04) 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px'
        }}
      />
      <div className="dark:block hidden absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `
            linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px'
        }}
      />

      {/* Engine-orange glow blob */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full blur-[130px] opacity-15 dark:opacity-25 pointer-events-none"
        style={{ background: 'radial-gradient(circle, hsl(25,95%,52%) 0%, hsl(42,95%,55%) 50%, transparent 100%)' }}
      />

      {/* Top bar */}
      <div className="absolute top-6 left-6 right-6 flex justify-between items-center z-10">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-sm font-bold text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </button>
        <ThemeToggler />
      </div>

      {/* Auth Card */}
      <div className="w-full max-w-md bg-[var(--color-card)] dark:bg-[hsl(220,16%,10%)] rounded-2xl shadow-2xl border border-[var(--color-border)] overflow-hidden relative">

        {/* Orange top accent bar */}
        <div className="h-1.5 w-full btn-engine" />

        <div className="p-8">
          {/* Brand Header */}
          <div className="flex flex-col items-center mb-8">
            <div className="p-3.5 btn-engine rounded-2xl shadow-lg shadow-[var(--color-primary)]/30 mb-4">
              <Gauge className="w-8 h-8 text-white" />
            </div>
            <h2 className="font-black text-2xl tracking-tight mb-1" style={{ fontFamily: 'Outfit, sans-serif' }}>
              {isLogin ? 'Welcome Back, Driver' : 'Register Your Garage'}
            </h2>
            <p className="text-xs text-[var(--color-muted-foreground)] text-center">
              {isLogin
                ? 'Sign in to access your AI vehicle command center'
                : 'Create your account and add your first vehicle in minutes'}
            </p>
          </div>

          {/* Error / Success */}
          {authError && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs font-semibold leading-relaxed">
              ⚠️ {authError}
            </div>
          )}
          {successMsg && (
            <div className="mb-5 p-3.5 rounded-xl bg-green-500/10 border border-green-500/20 text-green-500 text-xs font-semibold leading-relaxed">
              ✅ {successMsg}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-[var(--color-muted-foreground)] block mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-muted-foreground)]" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Turbo"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/40 text-sm font-medium transition-all"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-[var(--color-muted-foreground)] block mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-muted-foreground)]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="driver@garage.dev"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/40 text-sm font-medium transition-all"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-[var(--color-muted-foreground)] block mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-muted-foreground)]" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/40 text-sm font-medium transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-engine w-full py-3.5 rounded-xl font-black text-sm shadow-lg shadow-[var(--color-primary)]/25 disabled:opacity-50 transition-all flex items-center justify-center gap-2 mt-6"
            >
              {loading ? (
                <><Loader className="w-5 h-5 animate-spin" /> Processing...</>
              ) : (
                <>{isLogin ? '🔑 Start Engine' : '🚗 Register Garage'}</>
              )}
            </button>
          </form>

          {/* Toggle */}
          <div className="mt-6 text-center text-xs text-[var(--color-muted-foreground)]">
            {isLogin ? (
              <p>
                New driver?{' '}
                <button
                  onClick={() => { setIsLogin(false); setAuthError(null); }}
                  className="font-black text-[var(--color-primary)] hover:underline"
                >
                  Create your garage →
                </button>
              </p>
            ) : (
              <p>
                Already registered?{' '}
                <button
                  onClick={() => { setIsLogin(true); setAuthError(null); }}
                  className="font-black text-[var(--color-primary)] hover:underline"
                >
                  Sign in instead →
                </button>
              </p>
            )}
          </div>
        </div>

        {/* Bottom feature icons */}
        <div className="px-8 py-4 border-t border-[var(--color-border)] bg-[var(--color-secondary)]/30 flex items-center justify-center gap-6">
          {[
            { icon: <Gauge className="w-4 h-4" />, label: 'Health Score' },
            { icon: <Wrench className="w-4 h-4" />, label: 'Service Logs' },
            { icon: <Fuel className="w-4 h-4" />, label: 'Fuel Tracker' },
            { icon: <BellRing className="w-4 h-4" />, label: 'Reminders' },
          ].map((f) => (
            <div key={f.label} className="flex flex-col items-center gap-1 text-[var(--color-muted-foreground)]">
              {f.icon}
              <span className="text-[9px] font-bold uppercase tracking-wider">{f.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
