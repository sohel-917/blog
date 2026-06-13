import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useBlog } from "../context/BlogContext";
import { User, Mail, Lock, Image, Eye, EyeOff, Loader2, PenTool, AlertCircle, ArrowLeft } from "lucide-react";

export const RegisterPage: React.FC = () => {
  const { registerWithEmail, loginWithGoogle, user } = useBlog();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [photoURL, setPhotoURL] = useState("");
  
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // If user is already logged in, redirect to home
  React.useEffect(() => {
    if (user) {
      navigate("/");
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Form inputs checks
    const cleanName = displayName.trim();
    const cleanEmail = email.trim();
    const cleanPhoto = photoURL.trim();

    if (!cleanName) {
      setError("Please provide a name/pen-name.");
      return;
    }
    if (!cleanEmail) {
      setError("Please provide a valid email address.");
      return;
    }
    if (!cleanEmail.includes("@")) {
      setError("Please enter a valid email address (e.g., mail@domain.com).");
      return;
    }
    if (!password) {
      setError("Please type a secure password.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match. Please re-enter.");
      return;
    }

    setLoading(true);
    try {
      await registerWithEmail(cleanEmail, password, cleanName, cleanPhoto || undefined);
      navigate("/");
    } catch (err: any) {
      console.error(err);
      let readableError = "Failed to register. Please try again.";
      if (err.code === "auth/email-already-in-use") {
        readableError = "An account with this email address already exists.";
      } else if (err.code === "auth/invalid-email") {
        readableError = "The email address is invalid.";
      } else if (err.code === "auth/weak-password") {
        readableError = "The password selected is not strong enough. Ensure at least 6 characters.";
      } else if (err.message) {
        readableError = err.message;
      }
      setError(readableError);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setError(null);
    setLoading(true);
    try {
      await loginWithGoogle();
      navigate("/");
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "Google Authentication failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[90vh] items-center justify-center px-4 py-12 sm:px-6 lg:px-8 bg-gray-50/50">
      <div className="w-full max-w-md space-y-8" id="register-container">
        
        {/* Back Link */}
        <Link 
          to="/" 
          className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-400 hover:text-indigo-600 transition-colors uppercase tracking-wider"
          id="back-to-home-link"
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
            <h2 className="text-2xl font-bold tracking-tight text-gray-900 font-sans" id="register-title">
              Join IntelliBlog
            </h2>
            <p className="mt-1.5 text-sm text-gray-500">
              Create your writer profile and begin broadcasting stories
            </p>
          </div>

          {/* Form Error Message */}
          {error && (
            <div 
              className="mb-5 flex items-start gap-2.5 rounded-xl bg-red-50 p-4 text-xs font-medium text-red-700 border border-red-100" 
              id="register-error-banner"
            >
              <AlertCircle size={16} className="text-red-500 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Form */}
          <form className="space-y-4" onSubmit={handleSubmit} id="register-form">
            
            {/* Display Name Field */}
            <div className="space-y-1">
              <label htmlFor="display-name" className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                Full Name / Pen Name
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
                  <User size={16} />
                </div>
                <input
                  id="display-name"
                  name="displayName"
                  type="text"
                  required
                  className="block w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-4 text-sm outline-none transition-all focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100 placeholder:text-gray-400"
                  placeholder="Ernest Hemingway"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>

            {/* Email Field */}
            <div className="space-y-1">
              <label htmlFor="register-email" className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                Email Address
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
                  <Mail size={16} />
                </div>
                <input
                  id="register-email"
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

            {/* Optional Avatar Photo URL Field */}
            <div className="space-y-1">
              <label htmlFor="avatar-url" className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center justify-between">
                <span>Avatar image URL (Optional)</span>
                <span className="text-[10px] lowercase text-gray-400 font-normal">Web link to .png/.jpg</span>
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
                  <Image size={16} />
                </div>
                <input
                  id="avatar-url"
                  name="photoURL"
                  type="url"
                  className="block w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-4 text-sm outline-none transition-all focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100 placeholder:text-gray-400"
                  placeholder="https://example.com/avatar.jpg"
                  value={photoURL}
                  onChange={(e) => setPhotoURL(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>

            {/* Grid for Password + Confirm Password */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              
              {/* Password Field */}
              <div className="space-y-1">
                <label htmlFor="register-password" className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Password
                </label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
                    <Lock size={16} />
                  </div>
                  <input
                    id="register-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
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
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Confirm Password Field */}
              <div className="space-y-1">
                <label htmlFor="confirm-password" className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Confirm Password
                </label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
                    <Lock size={16} />
                  </div>
                  <input
                    id="confirm-password"
                    name="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    className="block w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-10 text-sm outline-none transition-all focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100 placeholder:text-gray-400"
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600"
                  >
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

            </div>

            {/* Note on persistency */}
            <p className="text-[10px] text-gray-450 text-center text-gray-400">
              By joining, you agree to automatic secure local auth storage persistence.
            </p>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 px-4 text-sm font-semibold text-white shadow-md shadow-indigo-150 hover:bg-indigo-700 active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none"
              id="register-submit-button"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Creating Account...</span>
                </>
              ) : (
                <span>Register Account</span>
              )}
            </button>
          </form>

          {/* Social Divider */}
          <div className="relative my-5 text-center">
            <div className="absolute inset-x-0 top-1/2 -z-10 h-px bg-gray-100" />
            <span className="bg-white px-3 text-xs font-bold text-gray-400 uppercase tracking-widest">
              or credentials via
            </span>
          </div>

          {/* Google signup option */}
          <button
            type="button"
            onClick={handleGoogleSignUp}
            disabled={loading}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-gray-200 bg-white py-3 px-4 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50 active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none"
            id="register-google-button"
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
            <span>Sign Up with Google</span>
          </button>

          {/* Prompt Login */}
          <div className="mt-6 text-center text-sm">
            <span className="text-gray-500">Already have an account? </span>
            <Link
              to="/login"
              className="font-bold text-indigo-600 hover:text-indigo-800 transition-colors"
              id="login-link-prompt"
            >
              Sign In Instead
            </Link>
          </div>

        </div>
      </div>
    </div>
  );
};
