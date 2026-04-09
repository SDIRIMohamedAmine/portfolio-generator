/**
 * SlugLoginPage — /`:slug`/admin-space/login
 * Signs in and verifies the user owns this slug.
 */
import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, Mail, Eye, EyeOff, AlertCircle, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function SlugLoginPage() {
  const { slug } = useParams();
  const { signIn, checkSlug } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const { data, error: signInErr } = await signIn(form.email, form.password);
    if (signInErr) {
      setError(signInErr.message === 'Invalid login credentials' ? 'Invalid email or password.' : signInErr.message);
      setLoading(false);
      return;
    }

    // Verify this user owns the slug
    const { supabase } = await import('../supabase/client');
    const { data: puData } = await supabase
      .from('platform_users')
      .select('slug')
      .eq('id', data.user.id)
      .maybeSingle();

    if (puData?.slug !== slug) {
      // Sign them back out — they don't own this slug
      const { signOut } = await import('../context/AuthContext');
      await import('../supabase/client').then(m => m.supabase.auth.signOut());
      setError(`This account does not own the portfolio "/${slug}".`);
      setLoading(false);
      return;
    }

    navigate(`/${slug}/admin-space`);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 dot-grid"
      style={{ backgroundColor: 'var(--color-bg-primary)' }}>
      {/* Glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="glow-blob w-[500px] h-[500px] opacity-10 left-1/2 -translate-x-1/2 -top-40"
          style={{ background: 'var(--color-accent)' }} />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 32, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-md">

        {/* Card */}
        <div className="rounded-2xl border overflow-hidden shadow-card-hover"
          style={{ backgroundColor: 'var(--color-bg-secondary)', borderColor: 'var(--color-border-bright)' }}>
          {/* Accent strip */}
          <div className="h-1 w-full" style={{ background: 'linear-gradient(90deg, var(--color-accent), var(--color-accent-bright))' }} />

          <div className="p-8 flex flex-col gap-6">
            {/* Header */}
            <div className="flex flex-col items-center gap-3 text-center">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center"
                style={{ background: 'color-mix(in srgb, var(--color-accent) 10%, transparent)', border: '1px solid color-mix(in srgb, var(--color-accent) 20%, transparent)' }}>
                <Lock size={24} style={{ color: 'var(--color-accent)' }} />
              </div>
              <div>
                <h1 className="font-display font-extrabold text-2xl text-text-primary">Admin access</h1>
                <p className="font-mono text-sm mt-1" style={{ color: 'var(--color-accent)' }}>/{slug}</p>
                <p className="font-body text-xs text-text-muted mt-1">Sign in with the account that owns this portfolio</p>
              </div>
            </div>

            {error && (
              <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-3 px-4 py-3 rounded-xl"
                style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)' }}>
                <AlertCircle size={16} className="text-red-400 shrink-0" />
                <p className="font-body text-sm text-red-400">{error}</p>
              </motion.div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div>
                <label className="admin-label">Email address</label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
                  <input type="email" value={form.email}
                    onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                    placeholder="your@email.com" required className="admin-input pl-10" />
                </div>
              </div>
              <div>
                <label className="admin-label">Password</label>
                <div className="relative">
                  <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
                  <input type={showPw ? 'text' : 'password'} value={form.password}
                    onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                    placeholder="Your password" required className="admin-input pl-10 pr-10" />
                  <button type="button" onClick={() => setShowPw(p => !p)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary transition-colors">
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <motion.button type="submit" disabled={loading}
                className="btn-primary justify-center w-full mt-1 disabled:opacity-60"
                whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                {loading ? (
                  <motion.span className="w-4 h-4 border-2 rounded-full"
                    style={{ borderColor: 'color-mix(in srgb, var(--color-bg-primary) 40%, transparent)', borderTopColor: 'var(--color-bg-primary)' }}
                    animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} />
                ) : (
                  <><Lock size={15} /> Sign in to admin</>
                )}
              </motion.button>
            </form>
          </div>
        </div>

        {/* Back link */}
        <div className="mt-6 text-center">
          <button onClick={() => navigate(`/${slug}`)}
            className="font-body text-sm text-text-muted hover:text-text-primary transition-colors inline-flex items-center gap-1">
            <ArrowLeft size={14} /> Back to portfolio
          </button>
        </div>
      </motion.div>
    </div>
  );
}
