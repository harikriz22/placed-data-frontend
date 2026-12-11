import { NavLink, Route, Routes, useLocation } from 'react-router-dom'
import Home from './pages/Home.jsx'
import Leaderboard from './pages/Leaderboard.jsx'
import Stories from './pages/Stories.jsx'
import Submit from './pages/Submit.jsx'
import Staff from './pages/Staff.jsx'

export default function App() {
  if (useLocation().pathname.startsWith('/staff')) return <Staff />
  return (
    <>
      <header className="nav">
        <div className="wrap nav-inner">
          <NavLink to="/" className="brand">TECH<span>MINDZ</span> <small>Placements</small></NavLink>
          <nav>
            <NavLink to="/" end>Home</NavLink>
            <NavLink to="/leaderboard">Leaderboard</NavLink>
            <NavLink to="/stories">Success Stories</NavLink>
            <NavLink to="/submit" className="btn btn-sm">Submit Placement</NavLink>
          </nav>
        </div>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/stories" element={<Stories />} />
          <Route path="/submit" element={<Submit />} />
          <Route path="*" element={<div className="wrap section"><h1>Page not found</h1></div>} />
        </Routes>
      </main>
      <footer className="footer"><div className="wrap">© {new Date().getFullYear()} TechMindZ · Verified placement records</div></footer>
    </>
  )
}
