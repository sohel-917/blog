import React from "react";
import { Navigate, useLocation, Link } from "react-router-dom";
import { useBlog } from "../context/BlogContext";
import { Loader2, AlertTriangle, ShieldCheck, Mail } from "lucide-react";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireVerified?: boolean;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ 
  children, 
  requireVerified = false 
}) => {
  const { user, loadingAuth } = useBlog();
  const location = useLocation();

  // 1. Show full screen elegant spinner while Firebase resolves user state (IndexedDB Persistent Login)
  if (loadingAuth) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center p-8 bg-gray-50/20" id="auth-loading-spinner">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-10 w-10 animate-spin text-indigo-600 ease-in-out" />
          <div className="text-center">
            <h3 className="text-sm font-bold text-gray-800">Securing Session...</h3>
            <p className="text-xs text-gray-400 mt-0.5">Please wait while verifying credentials</p>
          </div>
        </div>
      </div>
    );
  }

  // 2. Redirect anonymous visitors to LoginPage, saving location context for round-trip return
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // 3. Optional: Enforce email verification for active workflows
  if (requireVerified && !user.emailVerified) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center animate-fadeIn" id="unverified-email-banner">
        <div className="bg-white rounded-2xl border border-amber-100 p-8 shadow-xl shadow-gray-150/10 space-y-6">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-500 border border-amber-100">
            <AlertTriangle size={28} />
          </div>
          
          <div className="space-y-2">
            <h3 className="text-lg font-extrabold text-gray-900">Email Verification Required</h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              We require an authenticated email to broadcast new articles or write comments. This secures our platform from automated spambots.
            </p>
          </div>

          <div className="bg-amber-50/50 rounded-xl p-4 border border-amber-100/60 flex items-center gap-3 text-left">
            <Mail size={20} className="text-amber-600 shrink-0" />
            <div>
              <p className="text-xs font-bold text-amber-800">Your profile email</p>
              <p className="text-[11px] text-amber-700 font-medium break-all mt-0.5">{user.email}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2">
            <Link
              to="/verify-email"
              className="flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-2.5 px-4 text-xs font-bold text-white hover:bg-indigo-700 transition-all"
            >
              Verify My Email
            </Link>
            
            <Link
              to="/"
              className="text-xs font-bold text-gray-500 hover:text-gray-800 py-1 transition-all"
            >
              Back to Main Feed
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 4. Authorized Access
  return <>{children}</>;
};
