/**
 * SlugPortfolioPage — renders /:slug and /:slug/project/:id
 * Resolves slug → user_id once, then wraps the correct page
 * in AppearanceProvider + PortfolioProvider + SiteConfigProvider.
 */
import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { PortfolioProvider } from '../context/PortfolioContext';
import { SiteConfigProvider } from '../context/SiteConfigContext';
import { AppearanceProvider } from '../context/AppearanceContext';
import Navbar      from '../components/Navbar';
import Hero        from '../components/Hero';
import About       from '../components/About';
import Projects    from '../components/Projects';
import Experience  from '../components/Experience';
import Contact     from '../components/Contact';
import Footer      from '../components/Footer';
import ProjectDetails from './ProjectDetails';
import { SectionDivider } from '../components/ui/SectionReveal';
import { useActiveSection } from '../hooks/useActiveSection';
import { supabase } from '../supabase/client';

const SECTIONS = ['hero', 'about', 'projects', 'experience', 'contact'];

function CustomCursor() {
  const dotRef  = useRef(null);
  const ringRef = useRef(null);
  const [hovering, setHovering] = useState(false);
  useEffect(() => {
    const dot = dotRef.current; const ring = ringRef.current;
    if (!dot || !ring) return;
    let mx = 0, my = 0, rx = 0, ry = 0, id;
    const onMove  = e => { mx = e.clientX; my = e.clientY; dot.style.left = `${mx}px`; dot.style.top = `${my}px`; };
    const tick    = () => { rx += (mx - rx) * 0.12; ry += (my - ry) * 0.12; ring.style.left = `${rx}px`; ring.style.top = `${ry}px`; id = requestAnimationFrame(tick); };
    const onEnter = () => setHovering(true);
    const onLeave = () => setHovering(false);
    document.addEventListener('mousemove', onMove);
    id = requestAnimationFrame(tick);
    const els = document.querySelectorAll('a, button, [role="button"]');
    els.forEach(el => { el.addEventListener('mouseenter', onEnter); el.addEventListener('mouseleave', onLeave); });
    return () => { document.removeEventListener('mousemove', onMove); cancelAnimationFrame(id); };
  }, []);
  return (
    <>
      <div ref={dotRef}  className="cursor-dot" />
      <div ref={ringRef} className={`cursor-ring ${hovering ? 'hovering' : ''}`} />
    </>
  );
}

function Loader() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ backgroundColor: 'var(--color-bg-primary)' }}>
      <div className="flex flex-col items-center gap-4">
        <motion.div className="w-10 h-10 border-2 rounded-full"
          style={{ borderColor: 'var(--color-border-bright)', borderTopColor: 'var(--color-accent)' }}
          animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} />
        <p className="font-mono text-xs text-text-muted tracking-[0.2em] uppercase">Loading</p>
      </div>
    </div>
  );
}

function NotFound({ slug }) {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-6 p-6"
      style={{ backgroundColor: 'var(--color-bg-primary)' }}>
      <div className="text-6xl">🔍</div>
      <div className="text-center">
        <h1 className="font-display font-extrabold text-3xl text-text-primary mb-2">Portfolio not found</h1>
        <p className="font-body text-text-muted">
          <span className="font-mono" style={{ color: 'var(--color-accent)' }}>/{slug}</span> doesn't exist yet.
        </p>
      </div>
      <div className="flex gap-3">
        <button onClick={() => navigate('/')} className="btn-primary">Create your own</button>
        <button onClick={() => navigate(-1)} className="btn-outline">Go back</button>
      </div>
    </div>
  );
}

// ── Portfolio main page ───────────────────────────────────────
function PortfolioMain({ userId, slug }) {
  const activeSection = useActiveSection(SECTIONS);
  const [minTimeDone, setMinTimeDone] = useState(false);
  useEffect(() => { const t = setTimeout(() => setMinTimeDone(true), 600); return () => clearTimeout(t); }, []);
  return (
    <div className="min-h-screen relative" style={{ backgroundColor: 'var(--color-bg-primary)' }}>
      <CustomCursor />
      <AnimatePresence>{!minTimeDone && <Loader key="loader" />}</AnimatePresence>
      {minTimeDone && (
        <>
          <Navbar activeSection={activeSection} slug={slug} />
          <main>
            <Hero />
            <SectionDivider />
            <About />
            <SectionDivider />
            <Projects />
            <SectionDivider />
            <Experience />
            <SectionDivider />
            <Contact />
          </main>
          <Footer />
          <motion.button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="fixed bottom-8 right-8 w-10 h-10 rounded-full flex items-center justify-center z-40 shadow-card"
            style={{ backgroundColor: 'var(--color-bg-card)', border: '1px solid var(--color-border-bright)', color: 'var(--color-text-muted)' }}
            animate={{ opacity: activeSection !== 'hero' ? 1 : 0, scale: activeSection !== 'hero' ? 1 : 0 }}
            whileHover={{ scale: 1.1, borderColor: 'var(--color-accent)', color: 'var(--color-accent)' }}>
            ↑
          </motion.button>
        </>
      )}
    </div>
  );
}

// ── Shared providers wrapper ──────────────────────────────────
function SlugProviders({ userId, slug, children }) {
  return (
    <AppearanceProvider userId={userId}>
      <PortfolioProvider userId={userId} slug={slug}>
        <SiteConfigProvider userId={userId}>
          {children}
        </SiteConfigProvider>
      </PortfolioProvider>
    </AppearanceProvider>
  );
}

// ── Main — resolves slug → user_id ────────────────────────────
export default function SlugPortfolioPage() {
  const { slug } = useParams();
  const location = useLocation();
  const [state, setState]   = useState('loading');
  const [userId, setUserId] = useState(null);

  // Detect if we're on a project detail sub-route
  const isProjectDetail = location.pathname.includes('/project/');

  useEffect(() => {
    async function resolve() {
      if (slug === process.env.REACT_APP_LEGACY_SLUG) {
        setState('found'); setUserId(null); return;
      }
      const { data } = await supabase
        .from('platform_users')
        .select('id')
        .eq('slug', slug)
        .eq('is_deployed', true)
        .maybeSingle();
      if (data?.id) { setUserId(data.id); setState('found'); }
      else setState('notfound');
    }
    resolve();
  }, [slug]);

  if (state === 'loading') return <Loader />;
  if (state === 'notfound') return <NotFound slug={slug} />;

  return (
    <SlugProviders userId={userId} slug={slug}>
      {isProjectDetail ? <ProjectDetails /> : <PortfolioMain userId={userId} slug={slug} />}
    </SlugProviders>
  );
}
