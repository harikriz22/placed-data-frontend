import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Submit from './pages/Submit.jsx'
import Staff from './pages/Staff.jsx'

export default function App() {
  const { pathname } = useLocation()
  if (pathname.startsWith('/admin-dashboard')) return <Staff adminOnly />
  if (pathname.startsWith('/staff')) return <Staff />
  return (
    <>
      <header className="nav">
        <div className="wrap nav-inner">
          <Link to="/"><img src="/techmindz-logo.png" alt="TechMindZ" className="brand-logo" /></Link>
          <Link to="/staff" className="nav-staff">Staff sign in</Link>
        </div>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Submit />} />
          <Route path="/submit" element={<Submit />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="footer"><div className="wrap">© {new Date().getFullYear()} TechMindZ</div></footer>
    </>
  )
}
