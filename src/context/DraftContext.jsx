/**
 * DraftContext — manages portfolio data in localStorage during onboarding.
 * Data lives here until the user clicks "Deploy", at which point it gets
 * flushed to Supabase via AuthContext.deployPortfolio().
 */
import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { DEFAULT_SITE_CONTENT } from './SiteConfigContext';
import { THEME_PRESETS } from './AppearanceContext';

const STORAGE_KEY = 'portfolio_draft_v1';

// ── Default draft state ───────────────────────────────────────
const DEFAULT_DRAFT = {
  info: {
    name: '',
    first_name: '',
    last_name: '',
    title: '',
    tagline: '',
    email: '',
    location: '',
    bio: '',
    bio_extended: '',
    resume_url: '',
    github_url: '',
    linkedin_url: '',
    twitter_url: '',
    avatar_url: '',
    social_links: [],
  },
  siteContent: { ...DEFAULT_SITE_CONTENT },
  appearance: {
    preset_id: 'forest-night',
  },
  skills: [],
  projects: [],
  experience: [],
};

// ── Load from localStorage ────────────────────────────────────
function loadDraft() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DRAFT;
    const parsed = JSON.parse(raw);
    // Deep merge with defaults so new fields are always present
    return {
      ...DEFAULT_DRAFT,
      ...parsed,
      info:        { ...DEFAULT_DRAFT.info,        ...parsed.info },
      siteContent: { ...DEFAULT_DRAFT.siteContent, ...parsed.siteContent },
      appearance:  { ...DEFAULT_DRAFT.appearance,  ...parsed.appearance },
      skills:      parsed.skills      || [],
      projects:    parsed.projects    || [],
      experience:  parsed.experience  || [],
    };
  } catch {
    return DEFAULT_DRAFT;
  }
}

function saveDraft(draft) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
  } catch {/* quota exceeded — ignore */}
}

// ── Context ───────────────────────────────────────────────────
const DraftContext = createContext(null);

export function DraftProvider({ children }) {
  const [draft, setDraftState] = useState(() => loadDraft());

  // Persist every change
  const setDraft = useCallback((updater) => {
    setDraftState(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveDraft(next);
      return next;
    });
  }, []);

  // ── Granular updaters ─────────────────────────────────────

  const updateInfo = useCallback((partial) =>
    setDraft(d => ({ ...d, info: { ...d.info, ...partial } })), [setDraft]);

  const updateSiteContent = useCallback((partial) =>
    setDraft(d => ({ ...d, siteContent: { ...d.siteContent, ...partial } })), [setDraft]);

  const updateAppearance = useCallback((partial) =>
    setDraft(d => ({ ...d, appearance: { ...d.appearance, ...partial } })), [setDraft]);

  // Skills
  const addSkill = useCallback((skill) =>
    setDraft(d => ({
      ...d,
      skills: [...d.skills, { ...skill, id: `draft-${Date.now()}` }]
    })), [setDraft]);

  const updateSkill = useCallback((id, partial) =>
    setDraft(d => ({
      ...d,
      skills: d.skills.map(s => s.id === id ? { ...s, ...partial } : s)
    })), [setDraft]);

  const deleteSkill = useCallback((id) =>
    setDraft(d => ({ ...d, skills: d.skills.filter(s => s.id !== id) })), [setDraft]);

  // Projects
  const addProject = useCallback((project) =>
    setDraft(d => ({
      ...d,
      projects: [...d.projects, { ...project, id: `draft-${Date.now()}` }]
    })), [setDraft]);

  const updateProject = useCallback((id, partial) =>
    setDraft(d => ({
      ...d,
      projects: d.projects.map(p => p.id === id ? { ...p, ...partial } : p)
    })), [setDraft]);

  const deleteProject = useCallback((id) =>
    setDraft(d => ({ ...d, projects: d.projects.filter(p => p.id !== id) })), [setDraft]);

  // Experience
  const addExperience = useCallback((exp) =>
    setDraft(d => ({
      ...d,
      experience: [...d.experience, { ...exp, id: `draft-${Date.now()}` }]
    })), [setDraft]);

  const updateExperience = useCallback((id, partial) =>
    setDraft(d => ({
      ...d,
      experience: d.experience.map(e => e.id === id ? { ...e, ...partial } : e)
    })), [setDraft]);

  const deleteExperience = useCallback((id) =>
    setDraft(d => ({ ...d, experience: d.experience.filter(e => e.id !== id) })), [setDraft]);

  // Clear draft after successful deploy
  const clearDraft = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setDraftState(DEFAULT_DRAFT);
  }, []);

  // Check if draft has meaningful data (to show "continue" prompt)
  const hasDraftData = !!(
    draft.info.name ||
    draft.info.email ||
    draft.skills.length ||
    draft.projects.length
  );

  return (
    <DraftContext.Provider value={{
      draft,
      hasDraftData,
      updateInfo,
      updateSiteContent,
      updateAppearance,
      addSkill, updateSkill, deleteSkill,
      addProject, updateProject, deleteProject,
      addExperience, updateExperience, deleteExperience,
      clearDraft,
      // Raw setter for bulk imports
      setDraft,
    }}>
      {children}
    </DraftContext.Provider>
  );
}

export function useDraft() {
  const ctx = useContext(DraftContext);
  if (!ctx) throw new Error('useDraft must be inside DraftProvider');
  return ctx;
}
