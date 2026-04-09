/**
 * DraftPreviewPage — /preview
 * Renders a full portfolio page using the localStorage draft data.
 * Identical to the public portfolio page but fed from DraftContext.
 * A banner at the top lets the user return to the wizard or deploy.
 */
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Rocket } from 'lucide-react';
import { useDraft } from '../context/DraftContext';
import { PortfolioProvider } from '../context/PortfolioContext';
import { SiteConfigProvider } from '../context/SiteConfigContext';
import { AppearanceProvider, applyPreset, DEFAULT_VARS, applyVars } from '../context/AppearanceContext';
import { useActiveSection } from '../hooks/useActiveSection';
import Navbar      from '../components/Navbar';
import Hero        from '../components/Hero';
import About       from '../components/About';
import Projects    from '../components/Projects';
import Experience  from '../components/Experience';
import Contact     from '../components/Contact';
import Footer      from '../components/Footer';
import { SectionDivider } from '../components/ui/SectionReveal';

const SECTIONS = ['hero', 'about', 'projects', 'experience', 'contact'];

function PreviewBanner({ onBack, onDeploy }) {
  return (
    <div className="fixed top-0 left-0 right-0 z-[9999] flex items-center justify-between px-4 py-2.5"
      style={{ backgroundColor: 'color-mix(in srgb, var(--color-accent) 95%, black)', color: 'var(--color-bg-primary)' }}>
      <button onClick={onBack}
        className="flex items-center gap-2 font-display font-semibold text-sm hover:opacity-80 transition-opacity">
        <ArrowLeft size={15} /> Back to editor
      </button>
      <span className="font-mono text-xs font-bold tracking-widest uppercase opacity-80">
        👁 Preview mode — not yet published
      </span>
      <button onClick={onDeploy}
        className="flex items-center gap-2 font-display font-bold text-sm px-4 py-1.5 rounded-full transition-all"
        style={{ backgroundColor: 'var(--color-bg-primary)', color: 'var(--color-accent)' }}
        onMouseEnter={e => e.currentTarget.style.opacity = '0.85'}
        onMouseLeave={e => e.currentTarget.style.opacity = '1'}>
        <Rocket size={14} /> Deploy now
      </button>
    </div>
  );
}

function PortfolioInner() {
  const activeSection = useActiveSection(SECTIONS);
  return (
    <div className="pt-[44px]"> {/* offset for banner height */}
      <Navbar activeSection={activeSection} />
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
    </div>
  );
}

export default function DraftPreviewPage() {
  const navigate = useNavigate();
  const { draft } = useDraft();

  // Apply the draft theme immediately
  useEffect(() => {
    const presetId = draft.appearance?.preset_id;
    if (presetId && presetId !== 'custom') {
      applyPreset(presetId);
    } else {
      applyVars(DEFAULT_VARS);
    }
  }, [draft.appearance]);

  // Build the data objects PortfolioProvider and SiteConfigProvider expect
  const portfolioData = {
    info: {
      ...draft.info,
      name: `${draft.info.first_name} ${draft.info.last_name}`.trim() || draft.info.name || 'Your Name',
    },
    skills:     draft.skills,
    projects:   draft.projects,
    experience: draft.experience,
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--color-bg-primary)' }}>
      <PreviewBanner
        onBack={() => navigate('/create')}
        onDeploy={() => navigate('/create', { state: { goToDeploy: true } })}
      />

      {/* Feed draft data directly into the providers */}
      <AppearanceProvider draft={draft.appearance}>
        <PortfolioProvider draft={portfolioData}>
          <SiteConfigProvider draft={draft.siteContent}>
            <PortfolioInner />
          </SiteConfigProvider>
        </PortfolioProvider>
      </AppearanceProvider>
    </div>
  );
}
