import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CharacterPage } from '../pages/CharacterPage';
import { HostDashboardPage } from '../pages/HostDashboardPage';
import { HostSetupPage } from '../pages/HostSetupPage';
import { JoinPage } from '../pages/JoinPage';
import { LobbyPage } from '../pages/LobbyPage';
import { PlayPage } from '../pages/PlayPage';
import { ProjectorPage } from '../pages/ProjectorPage';
import { ResultsPage } from '../pages/ResultsPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/join" replace />} />
        <Route path="/join" element={<JoinPage />} />
        <Route path="/character" element={<CharacterPage />} />
        <Route path="/lobby/:roomCode" element={<LobbyPage />} />
        <Route path="/play/:roomCode" element={<PlayPage />} />
        <Route path="/results/:roomCode" element={<ResultsPage />} />

        <Route path="/host" element={<HostSetupPage />} />
        <Route path="/host/:roomCode" element={<HostDashboardPage />} />
        <Route path="/projector/:roomCode" element={<ProjectorPage />} />

        <Route path="*" element={<Navigate to="/join" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
