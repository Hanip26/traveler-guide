import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth';
import { ToastProvider } from './hooks/useToast';
import { MainLayout } from './layouts/MainLayout';
import { AdminPage } from './pages/AdminPage';
import { ArtifactsPage } from './pages/ArtifactsPage';
import { BuildsPage } from './pages/BuildsPage';
import { CharacterDetailPage } from './pages/CharacterDetailPage';
import { CharactersPage } from './pages/CharactersPage';
import { HomePage } from './pages/HomePage';
import { MaterialsPage } from './pages/MaterialsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { TierListPage } from './pages/TierListPage';
import { WeaponDetailPage } from './pages/WeaponDetailPage';
import { WeaponsPage } from './pages/WeaponsPage';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <MainLayout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/characters" element={<CharactersPage />} />
              <Route path="/characters/:slug" element={<CharacterDetailPage />} />
              <Route path="/weapons" element={<WeaponsPage />} />
              <Route path="/weapons/:slug" element={<WeaponDetailPage />} />
              <Route path="/artifacts" element={<ArtifactsPage />} />
              <Route path="/materials" element={<MaterialsPage />} />
              <Route path="/builds" element={<BuildsPage />} />
              <Route path="/tier-list" element={<TierListPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </MainLayout>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
