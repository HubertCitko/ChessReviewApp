import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import MatchView from './pages/MatchView';
import './index.css'
function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/match" element={<MatchView/>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;