import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useBlog } from "../context/BlogContext";
import { auth } from "../firebase";
import { toast } from "react-toastify";
import { Mail, CheckCircle2, RotateCw, RefreshCw, PenTool, ArrowLeft, Loader2 } from "lucide-react";

export const EmailVerificationPage: React.FC = () => {
  const { user, sendVerification, logout } = useBlog();
  const navigate = useNavigate();

  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);
  const [isVerified, setIsVerified] = useState(false);

  // Synchronize state from user
  useEffect(() => {
    if (user) {
      setIsVerified(user.emailVerified);
    }
  }, [user]);

  // If no user context, redirect to login
  useEffect(() => {
    if (!user && !checking) {
      navigate("/login");
    }
  }, [user, navigate, checking]);

  // Manually re-check email verification status
  const checkVerificationStatus = async () => {
    if (!auth.currentUser) return;
    
    setChecking(true);
    try {
      // Reload current firebase user in-place to pull the latest claims/status
      await auth.currentUser.reload();
      const updatedUser = auth.currentUser;
      setIsVerified(updatedUser.emailVerified);
      
      if (updatedUser.emailVerified) {
        toast.success("Hooray! Your email hash has been validated.");
        setTimeout(() => {
          navigate("/");
        }, 1500);
      } else {
        toast.info("Email is still unverified. Please check your inbox or request a new link.");
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err?.message || "Verification check failed. Please refresh.");
    } finally {
      setChecking(false);
    }
  };

  // Resend Verification Email Trigger
  const handleResend = async () => {
    setResending(true);
    try {
      await sendVerification();
    } catch (err: any) {
      console.error(err);
      // errors handled by sendVerification toast
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="flex min-h-[85vh] items-center justify-center px-4 py-12 sm:px-6 lg:px-8 bg-gray-50/50">
      <div className="w-full max-w-md space-y-8" id="verification-container">
        
        {/* Back Link */}
        <Link 
          to="/" 
          className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-400 hover:text-indigo-600 transition-colors uppercase tracking-wider"
          id="verification-back"
        >
          <ArrowLeft size={14} /> Back to stories
        </Link>

        {/* Card Interface */}
        <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-xl shadow-gray-100/40">
          
          {/* Brand/Heading */}
          <div className="text-center mb-6">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-md shadow-indigo-100 mb-4">
              <PenTool size={22} className="rotate-3" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-gray-900 font-sans" id="verification-title">
              Verify Your Email
            </h2>
            <p className="mt-1.5 text-sm text-gray-500">
              Complete verification to unlock full author permissions
            </p>
          </div>

          {/* Verification Status Display */}
          {user ? (
            <div className="space-y-6">
              
              <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100 text-center space-y-3">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                  <Mail size={20} />
                </div>
                <div>
                  <p className="text-xs uppercase font-extrabold text-gray-400 tracking-wider">Account Registered</p>
                  <p className="text-sm font-semibold text-gray-800 break-all mt-0.5">{user.email}</p>
                </div>
                
                <div className="pt-2">
                  {isVerified ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 border border-emerald-100 animate-pulse">
                      <CheckCircle2 size={12} className="text-emerald-500 shrink-0" />
                      Status: Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 border border-amber-100">
                      <RotateCw size={12} className="text-amber-550 shrink-0 animate-spin" />
                      Status: Pending Verification
                    </span>
                  )}
                </div>
              </div>

              {isVerified ? (
                <div className="space-y-3">
                  <p className="text-sm text-center text-gray-500 leading-relaxed">
                    Great! Your email address has been authorized. You can now post stories and respond to bloggers seamlessly.
                  </p>
                  <button
                    onClick={() => navigate("/")}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 px-4 text-sm font-semibold text-white shadow-md shadow-indigo-150 hover:bg-indigo-700 active:scale-[0.98] transition-all"
                  >
                    Explore Dashboard
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-xs text-gray-500 leading-relaxed text-center">
                    We dispatched a verification email to your address when you registered. Please confirm it to publish posts.
                  </p>

                  <div className="grid grid-cols-2 gap-3">
                    
                    {/* Check Status Button */}
                    <button
                      type="button"
                      onClick={checkVerificationStatus}
                      disabled={checking || resending}
                      className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white py-3 px-4 text-xs font-bold text-gray-700 hover:bg-gray-50 active:scale-[0.98] transition-all disabled:opacity-50"
                      id="btn-check-verify"
                    >
                      {checking ? (
                        <Loader2 size={14} className="animate-spin text-gray-400" />
                      ) : (
                        <RefreshCw size={14} />
                      )}
                      <span>I have verified</span>
                    </button>

                    {/* Resend Link Button */}
                    <button
                      type="button"
                      onClick={handleResend}
                      disabled={checking || resending}
                      className="flex items-center justify-center gap-2 rounded-xl bg-indigo-50 py-3 px-4 text-xs font-bold text-indigo-700 hover:bg-indigo-100 active:scale-[0.98] transition-all disabled:opacity-50"
                      id="btn-resend-link"
                    >
                      {resending ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Mail size={14} />
                      )}
                      <span>Resend Email</span>
                    </button>

                  </div>

                  <div className="border-t border-gray-100 my-4 pt-4 flex items-center justify-between">
                    <button
                      onClick={() => navigate("/")}
                      className="text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors"
                    >
                      Skip For Now
                    </button>
                    
                    <button
                      onClick={async () => {
                        await logout();
                        navigate("/login");
                      }}
                      className="text-xs font-bold text-gray-400 hover:text-red-500 transition-colors"
                    >
                      Sign Out
                    </button>
                  </div>

                </div>
              )}

            </div>
          ) : (
            <div className="text-center py-6">
              <Loader2 size={24} className="animate-spin text-indigo-600 mx-auto mb-2" />
              <p className="text-sm text-gray-500">Checking authenticated state context...</p>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
