import React from 'react'
import './App.css'
import { Route, Routes } from 'react-router-dom'
import Login from '../pages/Login'
import ChatRoom from '../pages/ChatRoom'
import Profile from '../pages/Profile'
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import { AuthProvider } from '../context/AuthContext'
import { SocketProvider } from '../context/SocketContext'
import ProtectedRoute from '../components/ProtectedRoute'

const App = () => {
  return (
    <AuthProvider>
      <SocketProvider>
        <ToastContainer />
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/chat" element={
            <ProtectedRoute>
              <ChatRoom />
            </ProtectedRoute>
          } />
          <Route path="/profile" element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          } />
        </Routes>
      </SocketProvider>
    </AuthProvider>
  )
}

export default App