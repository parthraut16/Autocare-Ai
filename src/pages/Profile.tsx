import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { User, Phone, CheckCircle, Mail, Bell, Shield, KeyRound, Loader, DollarSign } from 'lucide-react';

export default function Profile() {
  const { user, profile, updateProfile, isMockMode } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || '');
  const [loading, setLoading] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  
  // Resend API simulation state
  const [emailLoading, setEmailLoading] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setToastMsg(null);

    const { error } = await updateProfile({
      full_name: fullName,
      phone: phone,
      avatar_url: avatarUrl
    });

    if (error) {
      setToastMsg('Failed to update profile settings.');
    } else {
      setToastMsg('Profile details saved successfully!');
      setTimeout(() => setToastMsg(null), 3000);
    }
    setLoading(false);
  };

  // Simulate or trigger Resend emails via local proxy or Supabase edge function
  const triggerEmailNotification = async (type: 'welcome' | 'reminder' | 'insurance' | 'summary') => {
    setEmailLoading(type);
    setToastMsg(null);

    try {
      let response = null;

      // 1. Try local dev proxy `/api/send-email` first (for instant local testing without edge functions)
      try {
        response = await fetch('/api/send-email', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            emailType: type,
            recipientName: fullName || 'Driver',
            recipientEmail: user?.email || 'user@example.com',
            details: {
              vehicleName: 'Toyota RAV4 Hybrid',
              mileage: 48675,
              dueDate: '2026-08-10',
              totalCost: 174.50
            }
          }),
        });
      } catch (err) {
        console.warn('Local proxy call failed, falling back to Supabase edge function...', err);
      }

      // 2. Fall back to Supabase Edge Function if local proxy returned 404 or failed
      if (!response || response.status === 404) {
        const functionsUrl = import.meta.env.VITE_SUPABASE_FUNCTIONS_URL;
        const canSendReal = !isMockMode && functionsUrl && functionsUrl !== 'https://your-project-id.supabase.co/functions/v1';

        if (canSendReal) {
          response = await fetch(`${functionsUrl}/send-email`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              emailType: type,
              recipientName: fullName || 'Driver',
              recipientEmail: user?.email || 'user@example.com',
              details: {
                vehicleName: 'Toyota RAV4 Hybrid',
                mileage: 48675,
                dueDate: '2026-08-10',
                totalCost: 174.50
              }
            }),
          });
        }
      }

      if (response && response.ok) {
        setToastMsg(`Resend notification successfully dispatched! Check your inbox.`);
      } else {
        // If both failed or we are in mock mode without real connection
        if (isMockMode) {
          await new Promise((resolve) => setTimeout(resolve, 1500));
          let title = '';
          if (type === 'welcome') title = 'Welcome Onboard Email';
          if (type === 'reminder') title = 'Oil Service Alert Email';
          if (type === 'insurance') title = 'Insurance Renewal Reminder Email';
          if (type === 'summary') title = 'Monthly Maintenance Summary Email';

          setToastMsg(`[SIMULATED] "${title}" triggered successfully via Resend API mock!`);
        } else {
          throw new Error('Email dispatch failed.');
        }
      }
    } catch (err) {
      console.error('Error dispatching notification email:', err);
      setToastMsg('Failed to dispatch notification email. Using mock fallback.');
    } finally {
      setEmailLoading(null);
      setTimeout(() => setToastMsg(null), 4000);
    }
  };

  return (
    <div className="space-y-8 text-left">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-foreground">Account Settings</h2>
        <p className="text-xs text-muted-foreground mt-0.5">Manage your driver profile and notification parameters</p>
      </div>

      {toastMsg && (
        <div className={`p-4 rounded-xl text-xs font-semibold flex items-center gap-2 ${
          toastMsg.includes('Failed')
            ? 'bg-rose-500/10 border border-rose-500/20 text-rose-500'
            : 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-500'
        }`}>
          <CheckCircle className="w-4 h-4 flex-shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Profile parameters Card */}
        <div className="lg:col-span-2 bg-card border border-border rounded-3xl p-6 shadow-sm space-y-6">
          <h3 className="font-bold text-lg text-foreground flex items-center gap-2">
            <User className="w-5 h-5 text-primary" /> Driver Details
          </h3>

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Profile Photo URL</label>
              <input
                type="text"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://example.com/avatar.jpg"
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Rider"
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
                  />
                </div>
              </div>

              <div>
                <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Phone Number</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (555) 019-9000"
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold hover:opacity-95 text-xs shadow-md shadow-primary/20 transition-all flex items-center gap-2 disabled:opacity-50"
            >
              {loading && <Loader className="w-4 h-4 animate-spin" />}
              Save Profile Changes
            </button>
          </form>
        </div>

        {/* Resend Notifications Console */}
        <div className="bg-card border border-border rounded-3xl p-6 shadow-sm flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="font-bold text-lg text-foreground flex items-center gap-2">
              <Mail className="w-5 h-5 text-indigo-500" /> Notifications Sandbox
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Test your email dispatch integrations. Click a category button to mock or send automated HTML updates via the Resend API.
            </p>

            <div className="space-y-2 pt-2">
              <button
                onClick={() => triggerEmailNotification('welcome')}
                disabled={!!emailLoading}
                className="w-full flex items-center justify-between p-3 rounded-xl border border-border hover:bg-secondary text-xs text-foreground font-semibold transition-all disabled:opacity-50"
              >
                <span>Send Welcome Email</span>
                {emailLoading === 'welcome' ? <Loader className="w-4 h-4 animate-spin text-primary" /> : <CheckCircle className="w-4 h-4 text-emerald-500" />}
              </button>

              <button
                onClick={() => triggerEmailNotification('reminder')}
                disabled={!!emailLoading}
                className="w-full flex items-center justify-between p-3 rounded-xl border border-border hover:bg-secondary text-xs text-foreground font-semibold transition-all disabled:opacity-50"
              >
                <span>Send Service Due Alert</span>
                {emailLoading === 'reminder' ? <Loader className="w-4 h-4 animate-spin text-primary" /> : <Bell className="w-4 h-4 text-amber-500" />}
              </button>

              <button
                onClick={() => triggerEmailNotification('insurance')}
                disabled={!!emailLoading}
                className="w-full flex items-center justify-between p-3 rounded-xl border border-border hover:bg-secondary text-xs text-foreground font-semibold transition-all disabled:opacity-50"
              >
                <span>Send Insurance Renewal Alert</span>
                {emailLoading === 'insurance' ? <Loader className="w-4 h-4 animate-spin text-primary" /> : <Shield className="w-4 h-4 text-blue-500" />}
              </button>

              <button
                onClick={() => triggerEmailNotification('summary')}
                disabled={!!emailLoading}
                className="w-full flex items-center justify-between p-3 rounded-xl border border-border hover:bg-secondary text-xs text-foreground font-semibold transition-all disabled:opacity-50"
              >
                <span>Send Monthly Costs Summary</span>
                {emailLoading === 'summary' ? <Loader className="w-4 h-4 animate-spin text-primary" /> : <DollarSign className="w-4 h-4 text-purple-500" />}
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-border mt-6 text-3xs text-muted-foreground flex gap-1.5 items-start">
            <KeyRound className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0 mt-0.5" />
            <span>
              Real dispatches require creating a Supabase Deno Edge Function at `/functions/send-email` using your Resend API Token.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
