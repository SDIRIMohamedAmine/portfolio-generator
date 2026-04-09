/**
 * SlugAdminPage — /`:slug`/admin-space
 * Verifies the signed-in user owns this slug, then renders the AdminDashboard
 * with all data providers scoped to that user's user_id.
 */
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { PortfolioProvider } from '../context/PortfolioContext';
import { SiteConfigProvider } from '../context/SiteConfigContext';
import { AppearanceProvider } from '../context/AppearanceContext';
import AdminDashboard from '../components/admin/AdminDashboard';

function Loader() {
  return (
    <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: 'var(--color-bg-primary)' }}>
      <div className="flex flex-col items-center gap-4">
        <motion.div className="w-10 h-10 border-2 rounded-full"
          style={{ borderColor: 'var(--color-border-bright)', borderTopColor: 'var(--color-accent)' }}
          animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} />
        <p className="font-mono text-xs text-text-muted tracking-widest">Verifying access…</p>
      </div>
    </div>
  );
}

function AccessDenied({ slug, reason }) {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-6 p-6"
      style={{ backgroundColor: 'var(--color-bg-primary)' }}>
      <div className="text-6xl">🚫</div>
      <div className="text-center">
        <h1 className="font-display font-bold text-2xl text-text-primary mb-2">Access Denied</h1>
        <p className="font-body text-text-muted max-w-sm">{reason}</p>
      </div>
      <div className="flex gap-3">
        <button onClick={() => navigate(`/${slug}/admin-space/login`)} className="btn-primary">
          Sign in as owner
        </button>
        <button onClick={() => navigate(`/${slug}`)} className="btn-outline">
          View portfolio
        </button>
      </div>
    </div>
  );
}

export default function SlugAdminPage() {
  const { slug } = useParams();
  const { user, loading: authLoading, platformUser, ownsSlug } = useAuth();
  const navigate = useNavigate();
  const [state, setState] = useState('checking'); // checking | authorized | denied | noauth
  const [userId, setUserId] = useState(null);

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      // Not signed in at all
      navigate(`/${slug}/admin-space/login`, { replace: true });
      return;
    }

    // User is signed in — check if they own this slug
    if (ownsSlug(slug)) {
      setUserId(user.id);
      setState('authorized');
    } else if (platformUser !== null) {
      // Loaded but wrong slug
      setState('denied');
    } else {
      // platformUser still loading — wait
      setState('checking');
    }
  }, [authLoading, user, platformUser, slug, ownsSlug, navigate]);

  // Still loading platformUser
  if (authLoading || state === 'checking') return <Loader />;

  if (state === 'denied') {
    return (
      <AccessDenied slug={slug}
        reason={`Your account is not the owner of "/${slug}". Please sign in with the correct account.`} />
    );
  }

  if (state === 'noauth') return null; // redirected

  // Authorized — render admin with scoped providers
  return (
    <AppearanceProvider userId={userId}>
      <PortfolioProvider userId={userId}>
        <SiteConfigProvider userId={userId}>
          <AdminDashboard userId={userId} slug={slug} />
        </SiteConfigProvider>
      </PortfolioProvider>
    </AppearanceProvider>
  );
}
