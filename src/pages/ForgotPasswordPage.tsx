import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useBlog } from "../context/BlogContext";
import { Mail, Loader2, PenTool, AlertCircle, ArrowLeft, CheckCircle2 } from "lucide-react";

export const ForgotPasswordPage: React.FC = () => {
  const { resetPassword } = useBlog();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError("Please key in your registered email address.");
      return;
    }
    if (!cleanEmail.includes("@")) {
      setError("Please supply a valid email format.");
      return;
    }

    setLoading(true);
    try {
      await resetPassword(cleanEmail);
      setSuccess(true);
      setEmail(""); // flush email input on success
    } catch (err: any) {
      console.error(err);
      let readableError = "Failed to dispatch recovery link. Check that the email is associated with an account.";
      if (err.code === "auth/user-not-found") {
        readableError = "No account found matching this email address.";
      } else if (err.code === "auth/invalid-email") {
        readableError = "The email address specified is invalid.";
      } else if (err.message) {
        readableError = err.message;
      }
      setError(readableError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4 py-12 sm:px-6 lg:px-8 bg-gray-50/50">
      <div className="w-full max-w-md space-y-8" id="forgot-password-container">
        
        {/* Back Link */}
        <Link 
          to="/login" 
          className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-400 hover:text-indigo-600 transition-colors uppercase tracking-wider"
          id="back-to-login"
        >
          <ArrowLeft size={14} /> Back to Sign In
        </Link>

        {/* Card Interface */}
        <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-xl shadow-gray-100/40">
          
          {/* Brand/Heading */}
          <div className="text-center mb-8">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-md shadow-indigo-100 mb-4">
              <PenTool size={22} className="rotate-3" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-gray-900 font-sans" id="recovery-title">
              Recover Password
            </h2>
            <p className="mt-1.5 text-sm text-gray-500">
              Provide your email to receive an instant recovery link
            </p>
          </div>

          {/* Form Error Banner */}
          {error && (
            <div 
              className="mb-5 flex items-start gap-2.5 rounded-xl bg-red-50 p-4 text-xs font-medium text-red-700 border border-red-100"
              id="recovery-error-banner"
            >
              <AlertCircle size={16} className="text-red-500 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Success Banner */}
          {success && (
            <div 
              className="mb-5 flex items-start gap-2.5 rounded-xl bg-emerald-50 p-4 text-xs font-medium text-emerald-800 border border-emerald-100 animate-fadeIn"
              id="recovery-success-banner"
            >
              <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Instructions Dispatched</p>
                <p className="mt-0.5 text-emerald-700 font-normal leading-relaxed">
                  We've shot over a password reset link to that email address. Please inspect your inbox (and spam folder) shortly!
                </p>
              </div>
            </div>
          )}

          {/* Form */}
          <form className="space-y-5" onSubmit={handleSubmit} id="recovery-form">
            
            {/* Registered Email Field */}
            <div className="space-y-1">
              <label htmlFor="recovery-email" className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                Account Email Address
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
                  <Mail size={16} />
                </div>
                <input
                  id="recovery-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  className="block w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-4 text-sm outline-none transition-all focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100 placeholder:text-gray-400"
                  placeholder="writer@domain.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>

            {/* Request Link Button */}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 px-4 text-sm font-semibold text-white shadow-md shadow-indigo-150 hover:bg-indigo-700 active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none"
              id="recovery-submit-button"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Sending Link...</span>
                </>
              ) : (
                <span>Request Recovery Link</span>
              )}
            </button>
          </form>

          {/* Back to Login Links */}
          <div className="mt-6 text-center text-sm">
            <span className="text-gray-500">Remembered password? </span>
            <Link
              to="/login"
              className="font-bold text-indigo-600 hover:text-indigo-800 transition-colors"
              id="back-to-signin-prompt"
            >
              Sign In
            </Link>
          </div>

        </div>
      </div>
    </div>
  );
};
