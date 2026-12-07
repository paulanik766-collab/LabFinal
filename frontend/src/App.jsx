import React from 'react';
import { Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ElectionsPage from './pages/ElectionsPage';
import AdminElectionsPage from './pages/AdminElectionsPage';
import VotePage from './pages/VotePage';
import MyVotesPage from './pages/MyVotesPage';

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/elections"
          element={
            <ProtectedRoute>
              <ElectionsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/elections/:id/vote"
          element={
            <ProtectedRoute>
              <VotePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-votes"
          element={
            <ProtectedRoute>
              <MyVotesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/elections"
          element={
            <ProtectedRoute requireAdmin>
              <AdminElectionsPage />
            </ProtectedRoute>
          }
        />
      </Routes>
    </>
  );
}
