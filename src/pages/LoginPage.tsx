import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useBlog } from "../context/BlogContext";
import { Mail, Lock, Eye, EyeOff, Loader2, PenTool, AlertCircle, ArrowLeft } from "lucide-react";

export const LoginPage: React.FC = () => {
  const { loginWithEmail, loginWithGoogle, user } = useBlog();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Redirect path helper
  const from = (location.state as any)?.from?.pathname || "/";

  // If user is already logged in, redirect
  React.useEffect(() => {
    if (user) {
      navigate(from, { replace: true });
    }
  }, [user, navigate, from]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Trim and validate input
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError("Email address is required.");
      return;
    }
    if (!cleanEmail.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Password is required.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      await loginWithEmail(cleanEmail, password);
      navigate(from, { replace: true });
    } catch (err: any) {
      console.error(err);
      let readableError = "Failed to sign in. Please check your credentials.";
      if (err.code === "auth/user-not-found" || err.code === "auth/wrong-password") {
        readableError = "Invalid email or password.";
      } else if (err.code === "auth/invalid-credential") {
        readableError = "Invalid login credentials. Please try again.";
      } else if (err.code === "auth/too-many-requests") {
        readableError = "Account is temporarily locked due to too many failed login attempts. Try again later or reset your password.";
      } else if (err.message) {
        readableError = err.message;
      }
      setError(readableError);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      await loginWithGoogle();
      navigate(from, { replace: true });
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "Google Authentication failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4 py-12 sm:px-6 lg:px-8 bg-gray-50/50">
      <div className="w-full max-w-md space-y-8" id="login-container">
        
        {/* Back Link */}
        <Link 
          to="/" 
          className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-400 hover:text-indigo-600 transition-colors uppercase tracking-wider"
          id="back-to-feed"
        >
          <ArrowLeft size={14} /> Back to stories
        </Link>

        {/* Card Interface */}
        <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-xl shadow-gray-100/40">
          
          {/* Brand/Heading */}
          <div className="text-center mb-8">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-md shadow-indigo-100 mb-4">
              <PenTool size={22} className="rotate-3" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-gray-900 font-sans" id="login-title">
              Welcome Back
            </h2>
            <p className="mt-1.5 text-sm text-gray-500">
              Sign in to share your stories with the world
            </p>
          </div>

          {/* Form Error Message */}
          {error && (
            <div 
              className="mb-5 flex items-start gap-2.5 rounded-xl bg-red-50 p-4 text-xs font-medium text-red-700 border border-red-100" 
              id="login-error-banner"
            >
              <AlertCircle size={16} className="text-red-500 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Form */}
          <form className="space-y-5" onSubmit={handleSubmit} id="login-form">
            
            {/* Email Field */}
            <div className="space-y-1">
              <label htmlFor="email-address" className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                Email Address
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
                  <Mail size={16} />
                </div>
                <input
                  id="email-address"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  className="block w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-4 text-sm outline-none transition-all focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100 placeholder:text-gray-400"
                  placeholder="name@domain.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors"
                  id="forgot-password-link"
                >
                  Forgot Password?
                </Link>
              </div>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
                  <Lock size={16} />
                </div>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  className="block w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-10 text-sm outline-none transition-all focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100 placeholder:text-gray-400"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Persistent Login Note */}
            <div className="text-center">
              <p className="text-[11px] text-gray-400">
                🔒 Logins are automatically persisted on your device securely.
              </p>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 px-4 text-sm font-semibold text-white shadow-md shadow-indigo-150 hover:bg-indigo-700 active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none"
              id="login-submit-button"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Signing In...</span>
                </>
              ) : (
                <span>Sign In with Email</span>
              )}
            </button>
          </form>

          {/* Social Divider */}
          <div className="relative my-6 text-center">
            <div className="absolute inset-x-0 top-1/2 -z-10 h-px bg-gray-100" />
            <span className="bg-white px-3 text-xs font-bold text-gray-400 uppercase tracking-widest">
              or continue with
            </span>
          </div>

          {/* Google Sign In option */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-gray-200 bg-white py-3 px-4 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50 active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none"
            id="login-google-button"
          >
            {loading ? (
              <Loader2 size={16} className="animate-spin text-gray-400" />
            ) : (
              <svg className="h-4 w-4" viewBox="0 0 24 24">
                <path
                  fill="#EA4335"
                  d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.19-5.136 4.19A5.207 5.207 0 0 1 8.7 13.38a5.207 5.207 0 0 1 5.29-5.21c2.3 0 3.82 1 4.7 1.83l3.27-3.27C19.98 4.725 17.22 3 13.99 3 7.92 3 3 7.92 3 14s4.92 11 10.99 11c6.28 0 10.45-4.41 10.45-10.63 0-.71-.06-1.4-.18-2.085H12.24Z"
                />
              </svg>
            )}
            <span>Sign In with Google</span>
          </button>

          {/* Prompt Register */}
          <div className="mt-8 text-center text-sm">
            <span className="text-gray-500">Don't have an account? </span>
            <Link
              to="/register"
              className="font-bold text-indigo-600 hover:text-indigo-800 transition-colors"
              id="register-link-prompt"
            >
              Sign Up Free
            </Link>
          </div>

        </div>
      </div>
    </div>
  );
};
