import { BrowserRouter, Routes, Route } from 'react-router-dom';

import Home from './pages/Home';
import MatchView from './pages/MatchView';
import DevStats from './pages/DEV/MovesStatistics';

import './index.css'
function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/match/:username/:uuid" element={<MatchView/>} />
        <Route path="/DEV/MoveStatistics/:username/:uuid" element={<DevStats/>} />

      </Routes>
    </BrowserRouter>
  );
}

export default App;