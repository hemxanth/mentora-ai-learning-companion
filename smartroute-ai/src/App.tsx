import { Navigate, Route, Routes } from 'react-router-dom'
import { Assistant } from './components/Assistant'
import { Footer } from './components/Footer'
import { Navbar } from './components/Navbar'
import { DriverPage } from './pages/DriverPage'
import { LandingPage } from './pages/LandingPage'
import { LegalPage } from './pages/LegalPage'
import { LoginPage } from './pages/LoginPage'
import { ParentPage } from './pages/ParentPage'
import { SchoolPage } from './pages/SchoolPage'
import { TrackingPage } from './pages/TrackingPage'

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/track" element={<TrackingPage />} />
        <Route path="/parent" element={<ParentPage />} />
        <Route path="/school" element={<SchoolPage />} />
        <Route path="/driver" element={<DriverPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/privacy" element={<LegalPage />} />
        <Route path="/terms" element={<LegalPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Footer />
      <Assistant />
    </>
  )
}
