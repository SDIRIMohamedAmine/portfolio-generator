import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Rocket, Palette, Globe, ArrowRight, Check, Eye, EyeOff, AlertCircle, ChevronRight, LogOut, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDraft } from '../context/DraftContext';

function GlowOrb({ style }) {
  return <div className="absolute rounded-full pointer-events-none" style={{ filter: 'blur(120px)', opacity: 0.15, ...style }} />;
}

function FeatureCard({ icon: Icon, title, desc, delay }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 32 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col gap-4 p-6 rounded-2xl border"
      style={{ backgroundColor: 'var(--color-bg-card)', borderColor: 'var(--color-border)' }}>
      <div className="w-11 h-11 rounded-xl flex items-center justify-center"
        style={{ background: 'color-mix(in srgb, var(--color-accent) 12%, transparent)', border: '1px solid color-mix(in srgb, var(--color-accent) 20%, transparent)' }}>
        <Icon size={20} style={{ color: 'var(--color-accent)' }} />
      </div>
      <div>
        <h3 className="font-display font-bold text-base text-text-primary mb-1">{title}</h3>
        <p className="font-body text-sm text-text-secondary leading-relaxed">{desc}</p>
      </div>
    </motion.div>
  );
}

function ExamplePortfolio({ name, slug, theme, delay }) {
  const colors = {
    gold:   { bg: '#04100a', accent: '#e8b04b' },
    teal:   { bg: '#040f10', accent: '#2dd4bf' },
    rose:   { bg: '#100609', accent: '#f472b6' },
    purple: { bg: '#0d0812', accent: '#c084fc' },
  }[theme] || { bg: '#0a0a0a', accent: '#e8b04b' };
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.96 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={{ once: true }}
      transition={{ duration: 0.5, delay }} whileHover={{ y: -4 }}
      className="rounded-2xl overflow-hidden border cursor-pointer group"
      style={{ backgroundColor: colors.bg, borderColor: '#ffffff15' }}>
      <div className="p-4 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full" style={{ backgroundColor: colors.accent }} />
          <div className="h-2 w-20 rounded-full" style={{ backgroundColor: '#ffffff20' }} />
        </div>
        <div className="space-y-1.5">
          <div className="h-3 w-32 rounded-full" style={{ backgroundColor: '#ffffff30' }} />
          <div className="h-2 w-24 rounded-full" style={{ backgroundColor: '#ffffff15' }} />
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {[1,2,3,4].map(i => (
            <div key={i} className="h-10 rounded-lg" style={{ backgroundColor: '#ffffff08', border: '1px solid #ffffff10' }} />
          ))}
        </div>
      </div>
      <div className="px-4 pb-3 flex items-center justify-between">
        <div>
          <p className="font-display font-bold text-xs" style={{ color: colors.accent }}>{name}</p>
          <p className="font-mono text-[10px]" style={{ color: '#ffffff40' }}>yourapp.com/{slug}</p>
        </div>
        <ChevronRight size={14} style={{ color: colors.accent }} className="opacity-0 group-hover:opacity-100 transition-opacity" />
      </div>
    </motion.div>
  );
}

// ── Auth modal ─────────────────────────────────────────────────
function AuthModal({ mode: initialMode, onClose }) {
  const { signUp, signIn } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode]     = useState(initialMode);
  const [form, setForm]     = useState({ email: '', password: '', confirm: '' });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState('');
  const [verifyPending, setVerifyPending] = useState(false); // show "check your email"

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (mode === 'signup' && form.password !== form.confirm) { setError('Passwords do not match.'); return; }
    if (form.password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    setLoading(true);

    if (mode === 'signup') {
      const { data, error: err } = await signUp(form.email, form.password);
      if (err) { setError(err.message); setLoading(false); return; }
      // Supabase sends a confirmation email — show the "check your inbox" screen
      setVerifyPending(true);
      setLoading(false);
    } else {
      const { error: err } = await signIn(form.email, form.password);
      if (err) {
        setError(err.message === 'Invalid login credentials' ? 'Invalid email or password.' : err.message);
        setLoading(false); return;
      }
      onClose();
      navigate('/create');
    }
  };

  // ── Email verification pending screen ──────────────────
  if (verifyPending) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        style={{ backgroundColor: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)' }}
        onClick={onClose}>
        <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }}
          onClick={e => e.stopPropagation()}
          className="w-full max-w-md rounded-2xl border overflow-hidden text-center"
          style={{ backgroundColor: 'var(--color-bg-secondary)', borderColor: 'var(--color-border-bright)' }}>
          <div className="h-1 w-full" style={{ background: 'linear-gradient(90deg, var(--color-accent), var(--color-accent-bright), #4ecdc4)' }} />
          <div className="p-8 flex flex-col items-center gap-5">
            <div className="w-16 h-16 rounded-full flex items-center justify-center"
              style={{ background: 'color-mix(in srgb, var(--color-accent) 12%, transparent)', border: '2px solid color-mix(in srgb, var(--color-accent) 30%, transparent)' }}>
              <Mail size={28} style={{ color: 'var(--color-accent)' }} />
            </div>
            <div>
              <h2 className="font-display font-extrabold text-2xl text-text-primary mb-2">Check your inbox!</h2>
              <p className="font-body text-sm text-text-secondary leading-relaxed">
                We sent a verification link to<br />
                <span className="font-semibold" style={{ color: 'var(--color-accent)' }}>{form.email}</span>
              </p>
              <p className="font-body text-sm text-text-muted mt-3">
                Click the link in that email to verify your account, then come back and sign in.
              </p>
            </div>
            <motion.button
              onClick={() => { setVerifyPending(false); setMode('signin'); setForm(f => ({ ...f, password: '', confirm: '' })); }}
              className="btn-primary w-full justify-center"
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
              I verified — Sign in now
            </motion.button>
            <button onClick={onClose} className="font-body text-sm text-text-muted hover:text-text-primary transition-colors">
              Close
            </button>
          </div>
        </motion.div>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)' }}
      onClick={onClose}>
      <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }} onClick={e => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border overflow-hidden"
        style={{ backgroundColor: 'var(--color-bg-secondary)', borderColor: 'var(--color-border-bright)' }}>
        <div className="h-1 w-full" style={{ background: 'linear-gradient(90deg, var(--color-accent), var(--color-accent-bright), #4ecdc4)' }} />
        <div className="p-8 flex flex-col gap-5">
          <div>
            <h2 className="font-display font-extrabold text-2xl text-text-primary">
              {mode === 'signup' ? 'Create your account' : 'Welcome back'}
            </h2>
            <p className="font-body text-sm text-text-muted mt-1">
              {mode === 'signup' ? 'Start building your portfolio for free.' : 'Sign in to access your portfolio.'}
            </p>
          </div>

          {error && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-3 px-4 py-3 rounded-xl"
              style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)' }}>
              <AlertCircle size={15} className="text-red-400 shrink-0" />
              <p className="font-body text-sm text-red-400">{error}</p>
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label className="admin-label">Email address</label>
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)}
                placeholder="you@example.com" required className="admin-input" />
            </div>
            <div>
              <label className="admin-label">Password</label>
              <div className="relative">
                <input type={showPw ? 'text' : 'password'} value={form.password}
                  onChange={e => set('password', e.target.value)}
                  placeholder="Min. 8 characters" required className="admin-input pr-10" />
                <button type="button" onClick={() => setShowPw(p => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary transition-colors">
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            {mode === 'signup' && (
              <div>
                <label className="admin-label">Confirm password</label>
                <input type={showPw ? 'text' : 'password'} value={form.confirm}
                  onChange={e => set('confirm', e.target.value)}
                  placeholder="Repeat your password" required className="admin-input" />
              </div>
            )}
            <motion.button type="submit" disabled={loading}
              className="btn-primary justify-center mt-1 w-full disabled:opacity-60"
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
              {loading ? (
                <motion.span className="w-4 h-4 border-2 rounded-full"
                  style={{ borderColor: 'color-mix(in srgb, var(--color-bg-primary) 40%, transparent)', borderTopColor: 'var(--color-bg-primary)' }}
                  animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} />
              ) : mode === 'signup' ? 'Create account' : 'Sign in'}
            </motion.button>
          </form>

          <p className="font-body text-sm text-text-muted text-center">
            {mode === 'signup' ? 'Already have an account? ' : "Don't have an account? "}
            <button onClick={() => { setMode(mode === 'signup' ? 'signin' : 'signup'); setError(''); }}
              className="font-semibold hover:underline" style={{ color: 'var(--color-accent)' }}>
              {mode === 'signup' ? 'Sign in' : 'Sign up for free'}
            </button>
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── Main landing ───────────────────────────────────────────────
const FEATURES = [
  { icon: Palette, title: 'Fully customizable',  desc: 'Choose your color theme, typography, and layout. Every section is editable.' },
  { icon: Globe,   title: 'Your own URL',         desc: 'Get yourapp.com/yourname — share it anywhere. Professional, memorable, yours.' },
  { icon: Rocket,  title: 'Deploy in seconds',    desc: 'Build with our guided wizard, preview it live, then publish with one click.' },
];

const STEPS = [
  { n: '01', title: 'Create an account', desc: 'Sign up free — no credit card needed.' },
  { n: '02', title: 'Build your portfolio', desc: 'Fill in your info, skills, and projects using our step-by-step wizard.' },
  { n: '03', title: 'Preview & deploy', desc: 'See exactly how it looks, then publish it at yourapp.com/yourname.' },
];

export default function PlatformLanding() {
  const { user, platformUser, signOut } = useAuth();
  const { hasDraftData } = useDraft();
  const navigate = useNavigate();
  const [authModal, setAuthModal] = useState(null);

  useEffect(() => {
    document.documentElement.style.setProperty('--color-bg-primary',    '#04100a');
    document.documentElement.style.setProperty('--color-bg-secondary',  '#071a0e');
    document.documentElement.style.setProperty('--color-bg-card',       '#071510');
    document.documentElement.style.setProperty('--color-accent',        '#e8b04b');
    document.documentElement.style.setProperty('--color-accent-bright', '#f5c96a');
    document.documentElement.style.setProperty('--color-text-primary',  '#eef5f0');
    document.documentElement.style.setProperty('--color-text-secondary','#8aab94');
    document.documentElement.style.setProperty('--color-text-muted',    '#3d6650');
    document.documentElement.style.setProperty('--color-border',        '#0f2e1c');
    document.documentElement.style.setProperty('--color-border-bright', '#1a4a2e');
    document.body.style.backgroundColor = '#04100a';
  }, []);

  const handleCTA = () => {
    if (user && platformUser?.is_deployed) navigate(`/${platformUser.slug}/admin-space`);
    else if (user) navigate('/create');
    else setAuthModal('signup');
  };

  return (
    <div className="min-h-screen relative overflow-hidden" style={{ backgroundColor: 'var(--color-bg-primary)' }}>
      <GlowOrb style={{ width: 600, height: 600, background: 'var(--color-accent)', top: -200, right: -200 }} />
      <GlowOrb style={{ width: 400, height: 400, background: '#4ecdc4', bottom: 0, left: -150 }} />
      <div className="absolute inset-0 dot-grid opacity-40 pointer-events-none" />

      {/* Navbar */}
      <nav className="relative z-10 flex items-center justify-between px-6 lg:px-12 h-16 border-b"
        style={{ borderColor: 'var(--color-border)' }}>
        <span className="font-display font-extrabold text-xl" style={{ color: 'var(--color-text-primary)' }}>
          Folio<span style={{ color: 'var(--color-accent)' }}>.</span>
        </span>
        <div className="flex items-center gap-3">
          {user ? (
            <>
              {platformUser?.is_deployed && (
                <button onClick={() => navigate(`/${platformUser.slug}/admin-space`)} className="btn-outline text-sm py-2 px-4">
                  My Portfolio
                </button>
              )}
              <button onClick={() => navigate('/create')} className="btn-primary text-sm py-2 px-4">
                {hasDraftData ? 'Continue editing' : platformUser?.is_deployed ? 'Edit portfolio' : 'Build portfolio'}
              </button>
              <button onClick={signOut}
                className="flex items-center gap-1.5 font-body text-sm text-text-muted hover:text-text-primary transition-colors px-2">
                <LogOut size={14} /> Sign out
              </button>
            </>
          ) : (
            <>
              <button onClick={() => setAuthModal('signin')} className="btn-outline text-sm py-2 px-4">Sign in</button>
              <button onClick={() => setAuthModal('signup')} className="btn-primary text-sm py-2 px-4">Get started free</button>
            </>
          )}
        </div>
      </nav>

      {/* Hero */}
      <section className="relative z-10 flex flex-col items-center text-center px-6 pt-24 pb-20">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border mb-8 font-mono text-xs"
          style={{ borderColor: 'color-mix(in srgb, var(--color-accent) 30%, transparent)', color: 'var(--color-accent)', background: 'color-mix(in srgb, var(--color-accent) 8%, transparent)' }}>
          <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: 'var(--color-accent)' }} />
          Free to deploy · No credit card required
        </motion.div>

        <motion.h1 initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.1 }}
          className="font-display font-extrabold text-5xl md:text-7xl leading-[1.05] tracking-tight max-w-4xl"
          style={{ color: 'var(--color-text-primary)' }}>
          Your portfolio,{' '}
          <span style={{ background: 'linear-gradient(90deg, var(--color-accent), var(--color-accent-bright), #4ecdc4)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
            live in minutes
          </span>
        </motion.h1>

        <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.2 }}
          className="font-body text-lg md:text-xl max-w-2xl mt-6 leading-relaxed" style={{ color: 'var(--color-text-secondary)' }}>
          Build a stunning portfolio with our guided wizard. Preview it live, then deploy it at
          <span className="font-mono" style={{ color: 'var(--color-accent)' }}> yoursite.com/yourname</span>.
        </motion.p>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.35 }}
          className="flex flex-wrap items-center justify-center gap-4 mt-10">
          <motion.button onClick={handleCTA} className="btn-primary text-base px-8 py-4 gap-3"
            whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}>
            Build your portfolio free <ArrowRight size={18} />
          </motion.button>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}
          className="flex items-center gap-6 mt-8">
          {['No credit card', 'Deploy in minutes', 'Always free*'].map(t => (
            <div key={t} className="flex items-center gap-1.5 font-body text-xs" style={{ color: 'var(--color-text-muted)' }}>
              <Check size={12} style={{ color: 'var(--color-accent)' }} />{t}
            </div>
          ))}
        </motion.div>
      </section>

      {/* Example portfolios */}
      <section className="relative z-10 px-6 lg:px-12 pb-20">
        <motion.p initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
          className="font-mono text-xs text-center tracking-[0.25em] uppercase mb-8" style={{ color: 'var(--color-text-muted)' }}>
          Portfolios built on Folio
        </motion.p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-3xl mx-auto">
          <ExamplePortfolio name="Sarah K."  slug="sarahk"  theme="gold"   delay={0} />
          <ExamplePortfolio name="Karim B."  slug="karimb"  theme="teal"   delay={0.1} />
          <ExamplePortfolio name="Léa M."    slug="leam"    theme="rose"   delay={0.2} />
          <ExamplePortfolio name="David R."  slug="davidr"  theme="purple" delay={0.3} />
        </div>
      </section>

      {/* Features */}
      <section className="relative z-10 px-6 lg:px-12 py-20 border-t" style={{ borderColor: 'var(--color-border)' }}>
        <div className="max-w-5xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-12">
            <p className="font-mono text-xs tracking-[0.25em] uppercase mb-3" style={{ color: 'var(--color-accent)' }}>Why Folio</p>
            <h2 className="font-display font-extrabold text-3xl md:text-4xl" style={{ color: 'var(--color-text-primary)' }}>
              Everything you need,<br />nothing you don't
            </h2>
          </motion.div>
          <div className="grid md:grid-cols-3 gap-5">
            {FEATURES.map((f, i) => <FeatureCard key={f.title} {...f} delay={i * 0.1} />)}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="relative z-10 px-6 lg:px-12 py-20 border-t" style={{ borderColor: 'var(--color-border)' }}>
        <div className="max-w-4xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-14">
            <p className="font-mono text-xs tracking-[0.25em] uppercase mb-3" style={{ color: 'var(--color-accent)' }}>How it works</p>
            <h2 className="font-display font-extrabold text-3xl md:text-4xl" style={{ color: 'var(--color-text-primary)' }}>
              From zero to live in 3 steps
            </h2>
          </motion.div>
          <div className="flex flex-col md:flex-row gap-6 md:gap-0">
            {STEPS.map((step, i) => (
              <motion.div key={step.n} initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}
                transition={{ delay: i * 0.15 }}
                className="flex-1 flex flex-col md:items-center text-center relative">
                {i < STEPS.length - 1 && (
                  <div className="hidden md:block absolute top-6 left-1/2 w-full h-px"
                    style={{ background: 'linear-gradient(90deg, var(--color-accent), transparent)' }} />
                )}
                <div className="relative z-10 w-12 h-12 rounded-full flex items-center justify-center font-display font-extrabold text-sm mx-auto mb-4"
                  style={{ backgroundColor: 'color-mix(in srgb, var(--color-accent) 15%, var(--color-bg-card))', border: '2px solid color-mix(in srgb, var(--color-accent) 40%, transparent)', color: 'var(--color-accent)' }}>
                  {step.n}
                </div>
                <h3 className="font-display font-bold text-base mb-2 px-4" style={{ color: 'var(--color-text-primary)' }}>{step.title}</h3>
                <p className="font-body text-sm px-4" style={{ color: 'var(--color-text-secondary)' }}>{step.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="relative z-10 px-6 py-24 text-center">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <h2 className="font-display font-extrabold text-4xl md:text-5xl mb-6" style={{ color: 'var(--color-text-primary)' }}>
            Ready to stand out?
          </h2>
          <motion.button onClick={handleCTA} className="btn-primary text-base px-8 py-4"
            whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}>
            Build your portfolio free <ArrowRight size={16} />
          </motion.button>
          <p className="font-mono text-xs mt-4" style={{ color: 'var(--color-text-muted)' }}>*Free tier available. Paid plans coming soon.</p>
        </motion.div>
      </section>

      <footer className="relative z-10 border-t px-6 py-8 text-center" style={{ borderColor: 'var(--color-border)' }}>
        <p className="font-mono text-xs" style={{ color: 'var(--color-text-muted)' }}>
          © {new Date().getFullYear()} Folio. All rights reserved.
        </p>
      </footer>

      <AnimatePresence>
        {authModal && <AuthModal mode={authModal} onClose={() => setAuthModal(null)} />}
      </AnimatePresence>
    </div>
  );
}
