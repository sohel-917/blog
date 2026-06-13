import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { BlogProvider } from "./context/BlogContext";
import { Header } from "./components/Header";
import { HomePage } from "./pages/HomePage";
import { EditPostPage } from "./pages/EditPostPage";
import { PostDetailPage } from "./pages/PostDetailPage";
import { ProfilePage } from "./pages/ProfilePage";
import { SearchPage } from "./pages/SearchPage";
import { AdminPage } from "./pages/AdminPage";

// New Auth Pages
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { ForgotPasswordPage } from "./pages/ForgotPasswordPage";
import { EmailVerificationPage } from "./pages/EmailVerificationPage";

import { ProtectedRoute } from "./components/ProtectedRoute";

import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

export default function App() {
  return (
    <BlogProvider>
      <Router>
        <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 flex flex-col text-gray-800 dark:text-gray-100 antialiased selection:bg-indigo-500 selection:text-white transition-colors duration-200">
          <Header />
          <div className="flex-grow">
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<HomePage />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/posts/:id" element={<PostDetailPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/verify-email" element={<EmailVerificationPage />} />

              {/* Protected Routes */}
              <Route 
                path="/create" 
                element={
                  <ProtectedRoute requireVerified={true}>
                    <EditPostPage />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/edit/:id" 
                element={
                  <ProtectedRoute requireVerified={true}>
                    <EditPostPage />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/profile" 
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/admin" 
                element={
                  <ProtectedRoute>
                    <AdminPage />
                  </ProtectedRoute>
                } 
              />
            </Routes>
          </div>
          
          <footer className="w-full bg-white dark:bg-gray-950 border-t border-gray-100 dark:border-gray-900 py-8 mt-16 text-center text-xs text-gray-400 dark:text-gray-500 font-medium transition-colors duration-200">
            <p>© 2026 IntelliBlog Platform. Crafted with full-stack Node nodes & Gemini AI.</p>
          </footer>
        </div>
        
        <ToastContainer 
          position="bottom-right" 
          autoClose={3000} 
          hideProgressBar={false} 
          newestOnTop={false} 
          closeOnClick 
          rtl={false} 
          pauseOnFocusLoss 
          draggable 
          pauseOnHover 
          theme="light" 
          aria-label="Notification Container"
        />
      </Router>
    </BlogProvider>
  );
}
