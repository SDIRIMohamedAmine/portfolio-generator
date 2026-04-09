import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '../supabase/client';

const AuthContext = createContext(null);

// Strip the draft-prefixed id so Postgres uses gen_random_uuid()
const stripId = (obj) => {
  const { id, ...rest } = obj;
  return rest;
};

export function AuthProvider({ children }) {
  const [user, setUser]                 = useState(null);
  const [platformUser, setPlatformUser] = useState(null);
  const [loading, setLoading]           = useState(true);

  const fetchPlatformUser = useCallback(async (authUser) => {
    if (!authUser) { setPlatformUser(null); return; }
    const { data } = await supabase
      .from('platform_users')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle();
    setPlatformUser(data || null);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      const u = session?.user ?? null;
      setUser(u);
      fetchPlatformUser(u).finally(() => setLoading(false));
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user ?? null;
      setUser(u);
      fetchPlatformUser(u);
    });

    return () => subscription.unsubscribe();
  }, [fetchPlatformUser]);

  // ── Auth actions ──────────────────────────────────────────────

  const signUp = async (email, password) => {
    const { data, error } = await supabase.auth.signUp({ email, password });
    return { data, error };
  };

  const signIn = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    return { data, error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setPlatformUser(null);
  };

  // ── Slug actions ──────────────────────────────────────────────

  const checkSlug = async (slug) => {
    if (!slug || slug.length < 3) return { available: false, error: 'Too short' };
    const fmt = /^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/;
    if (!fmt.test(slug)) return { available: false, error: 'Only lowercase letters, numbers, hyphens (3-30 chars)' };

    const RESERVED = ['create', 'admin', 'login', 'app', 'api', 'www', 'help', 'about', 'pricing', 'preview'];
    if (RESERVED.includes(slug)) return { available: false, error: 'That name is reserved' };

    const { data } = await supabase
      .from('platform_users')
      .select('slug')
      .eq('slug', slug)
      .maybeSingle();
    return { available: !data, error: data ? 'Already taken' : null };
  };

  const deployPortfolio = async (slug, draftData) => {
    if (!user) return { error: 'Not signed in' };
    try {
      // 1. Create platform_users row
      const { error: puErr } = await supabase.from('platform_users').upsert({
        id:           user.id,
        slug,
        email:        user.email,
        display_name: draftData.info?.name || slug,
        is_deployed:  true,
      }, { onConflict: 'id' });
      if (puErr) return { error: puErr.message };

      const uid = user.id;

      // 2. Upsert portfolio_info
      if (draftData.info) {
        const { id: _id, ...infoRest } = draftData.info;
        const { error } = await supabase.from('portfolio_info').upsert(
          { ...infoRest, user_id: uid, is_draft: false },
          { onConflict: 'user_id' }
        );
        if (error) return { error: error.message };
      }

      // 3. Upsert site_content
      if (draftData.siteContent) {
        const { id: _id, ...scRest } = draftData.siteContent;
        const { error } = await supabase.from('site_content').upsert(
          { ...scRest, user_id: uid, is_draft: false },
          { onConflict: 'user_id' }
        );
        if (error) return { error: error.message };
      }

      // 4. Upsert site_appearance
      if (draftData.appearance) {
        const { id: _id, ...appRest } = draftData.appearance;
        const { error } = await supabase.from('site_appearance').upsert(
          { ...appRest, user_id: uid, is_draft: false },
          { onConflict: 'user_id' }
        );
        if (error) return { error: error.message };
      }

      // 5. Insert skills — strip draft id, let Postgres generate a real UUID
      if (draftData.skills?.length) {
        await supabase.from('skills').delete().eq('user_id', uid);
        const rows = draftData.skills.map(s => ({
          ...stripId(s),
          user_id: uid,
          is_draft: false,
        }));
        const { error } = await supabase.from('skills').insert(rows);
        if (error) return { error: `Skills: ${error.message}` };
      }

      // 6. Insert projects
      if (draftData.projects?.length) {
        await supabase.from('projects').delete().eq('user_id', uid);
        const rows = draftData.projects.map(p => ({
          ...stripId(p),
          user_id: uid,
          is_draft: false,
        }));
        const { error } = await supabase.from('projects').insert(rows);
        if (error) return { error: `Projects: ${error.message}` };
      }

      // 7. Insert experience
      if (draftData.experience?.length) {
        await supabase.from('experience').delete().eq('user_id', uid);
        const rows = draftData.experience.map(e => ({
          ...stripId(e),
          user_id: uid,
          is_draft: false,
        }));
        const { error } = await supabase.from('experience').insert(rows);
        if (error) return { error: `Experience: ${error.message}` };
      }

      await fetchPlatformUser(user);
      return { error: null };
    } catch (err) {
      console.error('deployPortfolio exception:', err);
      return { error: err.message || 'Unexpected error during deployment.' };
    }
  };

  const ownsSlug = (slug) => platformUser?.slug === slug;
  const isLegacyAdmin = user?.email === process.env.REACT_APP_ADMIN_EMAIL;

  return (
    <AuthContext.Provider value={{
      user,
      platformUser,
      loading,
      isLegacyAdmin,
      signUp,
      signIn,
      signOut,
      checkSlug,
      deployPortfolio,
      ownsSlug,
      refetchPlatformUser: () => fetchPlatformUser(user),
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
