import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '../supabase/client';

export const DEFAULT_STATS = [
  { value: '5+',  label: 'Years of Experience' },
  { value: '40+', label: 'Projects Completed' },
  { value: '20+', label: 'Happy Clients' },
  { value: '3',   label: 'Awards Won' },
];

export const DEFAULT_SITE_CONTENT = {
  hero_badge:            'Open to opportunities',
  hero_typing_strings:   ['Creative Professional', 'Problem Solver'],
  hero_cta_primary:      'View My Work',
  hero_cta_secondary:    'Get in Touch',
  hero_resume_label:     'Download CV',
  hero_scroll_label:     'scroll',
  about_eyebrow:         'About Me',
  about_title1:          'Passion meets',
  about_title2:          'purpose',
  about_skills_title:    'My Toolkit',
  // stats is now a JSONB array — legacy flat keys kept for migration compat
  stats:                 DEFAULT_STATS,
  stat1_value: '5+',  stat1_label: 'Years of Experience',
  stat2_value: '40+', stat2_label: 'Projects Completed',
  stat3_value: '20+', stat3_label: 'Happy Clients',
  stat4_value: '3',   stat4_label: 'Awards Won',
  projects_eyebrow:         'Portfolio',
  projects_title1:          'Work that',
  projects_title2:          'speaks for itself',
  projects_subtitle:        "A selection of projects I'm proud of.",
  projects_filter_all:      'All',
  projects_filter_featured: 'Featured',
  projects_github_cta:      'See more on GitHub',
  experience_eyebrow: 'My Journey',
  experience_title1:  'Experience &',
  experience_title2:  'milestones',
  contact_eyebrow:             'Contact',
  contact_title1:              "Let's create something",
  contact_title2:              'together',
  contact_subtitle:            "I'm always open to new ideas and collaborations.",
  contact_email_label:         'Email',
  contact_location_label:      'Location',
  contact_socials_label:       'Find me on',
  contact_form_title:          'Send a message',
  contact_name_placeholder:    'Your name',
  contact_email_placeholder:   'your@email.com',
  contact_message_placeholder: 'Tell me about your project or idea...',
  contact_submit_label:        'Send Message',
  contact_success_title:       'Message sent!',
  contact_success_body:        "Thank you for reaching out. I'll get back to you shortly.",
  footer_tagline: 'Built with love and React',
};

const SiteConfigContext = createContext(null);

function parseConfig(data) {
  // Parse hero_typing_strings
  let typingStrings = DEFAULT_SITE_CONTENT.hero_typing_strings;
  if (data.hero_typing_strings) {
    typingStrings = typeof data.hero_typing_strings === 'string'
      ? JSON.parse(data.hero_typing_strings)
      : data.hero_typing_strings;
  }

  // Parse stats JSONB array — fall back to legacy flat keys if missing
  let stats = DEFAULT_STATS;
  if (data.stats) {
    stats = typeof data.stats === 'string' ? JSON.parse(data.stats) : data.stats;
  } else if (data.stat1_value) {
    // Migrate legacy flat keys on the fly
    stats = [];
    for (let i = 1; i <= 4; i++) {
      if (data[`stat${i}_value`]) {
        stats.push({ value: data[`stat${i}_value`], label: data[`stat${i}_label`] || '' });
      }
    }
  }

  return { ...DEFAULT_SITE_CONTENT, ...data, hero_typing_strings: typingStrings, stats };
}

export function SiteConfigProvider({ children, userId = null, draft = null, legacy = false }) {
  const [config, setConfig] = useState(DEFAULT_SITE_CONTENT);
  const [loading, setLoading] = useState(true);

  const fetchConfig = useCallback(async () => {
    if (draft) {
      setConfig(parseConfig(draft));
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      let query = supabase.from('site_content').select('*');
      if (userId)      query = query.eq('user_id', userId).maybeSingle();
      else if (legacy) query = query.eq('id', 1).maybeSingle();
      else { setLoading(false); return; }
      const { data, error } = await query;
      if (!error && data) setConfig(parseConfig(data));
    } catch (err) {
      console.warn('Could not fetch site_content:', err.message);
    } finally {
      setLoading(false);
    }
  }, [userId, draft, legacy]);

  useEffect(() => { fetchConfig(); }, [fetchConfig]);
  useEffect(() => { if (draft) setConfig(parseConfig(draft)); }, [draft]);

  return (
    <SiteConfigContext.Provider value={{ config, loading, refetchConfig: fetchConfig }}>
      {children}
    </SiteConfigContext.Provider>
  );
}

export function useSiteConfig() {
  const ctx = useContext(SiteConfigContext);
  if (!ctx) throw new Error('useSiteConfig must be inside SiteConfigProvider');
  return ctx;
}
