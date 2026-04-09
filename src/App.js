import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider }      from './context/AuthContext';
import { DraftProvider }     from './context/DraftContext';
import { AppearanceProvider } from './context/AppearanceContext';
import PlatformLanding       from './pages/PlatformLanding';
import OnboardingWizard      from './pages/OnboardingWizard';
import DraftPreviewPage      from './pages/DraftPreviewPage';
import SlugPortfolioPage     from './pages/SlugPortfolioPage';
import SlugAdminPage         from './pages/SlugAdminPage';
import SlugLoginPage         from './pages/SlugLoginPage';

/**
 * /:slug/project/:id is handled INSIDE SlugPortfolioPage
 * so all providers (Appearance, Portfolio, SiteConfig) are already available.
 */
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <DraftProvider>
          <AppearanceProvider legacy={false}>
            <Routes>
              <Route path="/"        element={<PlatformLanding />} />
              <Route path="/create"  element={<OnboardingWizard />} />
              <Route path="/preview" element={<DraftPreviewPage />} />

              <Route path="/:slug/admin-space/login" element={<SlugLoginPage />} />
              <Route path="/:slug/admin-space/*"     element={<SlugAdminPage />} />

              {/* Both /:slug and /:slug/project/:id go through SlugPortfolioPage */}
              <Route path="/:slug/project/:id" element={<SlugPortfolioPage />} />
              <Route path="/:slug"             element={<SlugPortfolioPage />} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppearanceProvider>
        </DraftProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
