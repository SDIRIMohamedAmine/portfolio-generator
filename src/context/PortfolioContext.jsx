/**
 * PortfolioContext — multi-tenant version.
 *
 * Two modes:
 *  1. "slug mode"  — fetches data for a specific slug (public portfolio page & admin).
 *                    Pass <PortfolioProvider slug="foulen"> to activate.
 *  2. "draft mode" — reads from DraftContext (onboarding preview).
 *                    Pass <PortfolioProvider draft={draftData}> to activate.
 *
 * The context shape is identical in both modes so all existing components work unchanged.
 */
import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '../supabase/client';

const DEFAULT_INFO = {
  name: 'Your Name',
  first_name: 'Your',
  last_name: 'Name',
  title: 'Professional',
  tagline: '& Creator',
  email: 'hello@yoursite.dev',
  location: 'Your City',
  bio: 'Edit this in the admin panel → Profile section.',
  bio_extended: '',
  resume_url: '#',
  github_url: '#',
  linkedin_url: '#',
  twitter_url: '#',
  avatar_url: '',
  social_links: [],
};

const DEFAULT_SKILLS = [];
const DEFAULT_PROJECTS = [];
const DEFAULT_EXPERIENCE = [];

const PortfolioContext = createContext(null);

// ── Helper: resolve user_id from slug ─────────────────────────
async function getUserIdBySlug(slug) {
  if (!slug) return null;
  const { data } = await supabase
    .from('platform_users')
    .select('id')
    .eq('slug', slug)
    .eq('is_deployed', true)
    .maybeSingle();
  return data?.id || null;
}

// ── Legacy single-tenant fetch (id = 1, no user_id) ──────────
async function fetchLegacy() {
  const [infoRes, skillsRes, projectsRes, expRes] = await Promise.all([
    supabase.from('portfolio_info').select('*').eq('id', 1).maybeSingle(),
    supabase.from('skills').select('*').is('user_id', null).order('display_order'),
    supabase.from('projects').select('*').is('user_id', null).order('display_order'),
    supabase.from('experience').select('*').is('user_id', null).order('display_order'),
  ]);
  return {
    info:       infoRes.data,
    skills:     skillsRes.data,
    projects:   projectsRes.data,
    experience: expRes.data,
  };
}

// ── Multi-tenant fetch by user_id ─────────────────────────────
async function fetchByUserId(userId) {
  const [infoRes, skillsRes, projectsRes, expRes] = await Promise.all([
    supabase.from('portfolio_info').select('*').eq('user_id', userId).maybeSingle(),
    supabase.from('skills').select('*').eq('user_id', userId).order('display_order'),
    supabase.from('projects').select('*').eq('user_id', userId).order('display_order'),
    supabase.from('experience').select('*').eq('user_id', userId).order('display_order'),
  ]);
  return {
    info:       infoRes.data,
    skills:     skillsRes.data,
    projects:   projectsRes.data,
    experience: expRes.data,
  };
}

export function PortfolioProvider({ children, slug = null, userId = null, draft = null }) {
  const [info, setInfo]           = useState(DEFAULT_INFO);
  const [skills, setSkills]       = useState(DEFAULT_SKILLS);
  const [projects, setProjects]   = useState(DEFAULT_PROJECTS);
  const [experience, setExperience] = useState(DEFAULT_EXPERIENCE);
  const [loading, setLoading]     = useState(true);
  const [resolvedUserId, setResolvedUserId] = useState(userId);

  const applyData = useCallback((data) => {
    if (data.info) {
      const sl = data.info.social_links;
      setInfo({
        ...DEFAULT_INFO,
        ...data.info,
        social_links: Array.isArray(sl) ? sl : (sl ? JSON.parse(sl) : []),
      });
    }
    if (data.skills?.length)     setSkills(data.skills);
    if (data.projects?.length)   setProjects(data.projects);
    if (data.experience?.length) setExperience(data.experience);
  }, []);

  const fetchAll = useCallback(async () => {
    // Draft mode — data comes from prop, no DB fetch needed
    if (draft) {
      applyData(draft);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      let uid = resolvedUserId;

      if (!uid && slug) {
        // Try to resolve slug → user_id
        uid = await getUserIdBySlug(slug);
        if (uid) setResolvedUserId(uid);
      }

      let data;
      if (uid) {
        data = await fetchByUserId(uid);
      } else {
        // Fallback: legacy single-tenant (id=1)
        data = await fetchLegacy();
      }

      applyData(data);
    } catch (err) {
      console.warn('Portfolio fetch error:', err.message);
    } finally {
      setLoading(false);
    }
  }, [slug, resolvedUserId, draft, applyData]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // When draft prop changes (preview updates), re-apply immediately
  useEffect(() => {
    if (draft) applyData(draft);
  }, [draft, applyData]);

  return (
    <PortfolioContext.Provider value={{
      info, skills, projects, experience,
      loading,
      refetch: fetchAll,
      userId: resolvedUserId,
    }}>
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio() {
  const ctx = useContext(PortfolioContext);
  if (!ctx) throw new Error('usePortfolio must be inside PortfolioProvider');
  return ctx;
}
