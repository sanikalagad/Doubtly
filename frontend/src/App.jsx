import React from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout.jsx'
import { useAuth } from './context/AuthContext.jsx'
import LoginPage from './pages/Login/Login.jsx'
import RegisterPage from './pages/Register/Register.jsx'
import Dashboard from './pages/Dashboard/Dashboard.jsx'
import Questions from './pages/Questions/Questions.jsx'
import AskDoubt from './pages/Questions/AskDoubt.jsx'
import DoubtDetail from './pages/Questions/DoubtDetail.jsx'
import LeaderboardPage from './pages/Leaderboard/LeaderboardPage.jsx'
import ProfilePage from './pages/Profile/Profile.jsx'
import CategoriesPage from './pages/Categories/Categories.jsx'
import ChatPage from './pages/Chat/Chat.jsx'
import RewardsPage from './pages/Rewards/Rewards.jsx'
import RewardsAdminPage from './pages/Rewards/RewardsAdmin.jsx'
import StudyGroupsPage from './pages/StudyGroups/StudyGroups.jsx'
import ModerationPage from './pages/Moderation/Moderation.jsx'
import AdminPage from './pages/Admin/Admin.jsx'
import LiveSessionPage from './pages/Sessions/LiveSession.jsx'

function Protected({ children }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<AppLayout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/questions" element={<Questions />} />
        <Route path="/questions/ask" element={<AskDoubt />} />
        <Route path="/questions/:id" element={<DoubtDetail />} />
        <Route path="/categories" element={<CategoriesPage />} />
        <Route path="/leaderboard" element={<LeaderboardPage />} />
        <Route path="/profile" element={<Protected><ProfilePage /></Protected>} />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="/study-groups" element={<StudyGroupsPage />} />
        <Route path="/rewards" element={<RewardsPage />} />
        <Route path="/rewards/admin" element={<Protected><RewardsAdminPage /></Protected>} />
        <Route path="/moderation" element={<Protected><ModerationPage /></Protected>} />
        <Route path="/admin" element={<Protected><AdminPage /></Protected>} />
        <Route path="/sessions/:id" element={<Protected><LiveSessionPage /></Protected>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
