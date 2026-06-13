import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useBlog } from "../context/BlogContext";
import { PenTool, Notebook, LogOut, LogIn, Compass, User, Menu, X, Sun, Moon, Search, Shield } from "lucide-react";

export const Header: React.FC = () => {
  const { user, profile, logout, darkMode, toggleDarkMode } = useBlog();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (path: string) => location.pathname === path;
  const isAdmin = profile?.role === "admin" || user?.email?.toLowerCase() === "sks510805@gmail.com";

  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-100 bg-white/85 dark:bg-gray-950/85 dark:border-gray-900 backdrop-blur-md transition-colors duration-200">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2" id="nav-logo">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-200 dark:shadow-none">
            <PenTool size={20} className="rotate-3 flex-shrink-0" />
          </div>
          <span className="font-sans text-xl font-bold tracking-tight text-gray-900 dark:text-white">
            Intelli<span className="text-indigo-600 dark:text-indigo-400">Blog</span>
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-5 md:flex">
          <Link
            to="/"
            id="nav-link-feed"
            className={`flex items-center gap-1.5 text-sm font-semibold transition-colors duration-200 ${
              isActive("/") 
                ? "text-indigo-600 dark:text-indigo-400" 
                : "text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
            }`}
          >
            <Compass size={16} />
            Feed Explorer
          </Link>

          <Link
            to="/search"
            id="nav-link-search"
            className={`flex items-center gap-1.5 text-sm font-semibold transition-colors duration-200 ${
              isActive("/search") 
                ? "text-indigo-600 dark:text-indigo-400" 
                : "text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
            }`}
          >
            <Search size={16} />
            Advanced Search
          </Link>

          {user ? (
            <>
              <Link
                to="/create"
                id="nav-link-create"
                className={`flex items-center gap-1.5 text-sm font-semibold transition-colors duration-200 ${
                  isActive("/create") 
                    ? "text-indigo-600 dark:text-indigo-400" 
                    : "text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
                }`}
              >
                <Notebook size={16} />
                Write Post
              </Link>

              <Link
                to="/profile"
                id="nav-link-profile"
                className={`flex items-center gap-1.5 text-sm font-semibold transition-colors duration-200 ${
                  isActive("/profile") 
                    ? "text-indigo-600 dark:text-indigo-400" 
                    : "text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
                }`}
              >
                <User size={16} />
                My Profile
              </Link>

              {isAdmin && (
                <Link
                  to="/admin"
                  id="nav-link-admin"
                  className={`flex items-center gap-1.5 text-sm font-semibold transition-colors duration-200 ${
                    isActive("/admin") 
                      ? "text-red-500 dark:text-red-400 font-bold" 
                      : "text-gray-600 dark:text-gray-300 hover:text-red-505 dark:hover:text-red-400"
                  }`}
                >
                  <Shield size={16} />
                  Admin Panel
                </Link>
              )}

              {/* User Meta Card & Logout */}
              <div className="flex items-center gap-4 border-l border-gray-100 dark:border-gray-900 pl-4">
                <div className="flex items-center gap-2">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || "User"}
                      referrerPolicy="no-referrer"
                      className="h-8 w-8 rounded-full border border-gray-200 dark:border-gray-800"
                    />
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-950 text-sm font-bold text-indigo-700 dark:text-indigo-300">
                      {user.displayName?.[0] || "U"}
                    </div>
                  )}
                  <div className="text-left">
                    <p className="text-xs font-bold text-gray-800 dark:text-gray-200 line-clamp-1 max-w-[120px]">
                      {user.displayName}
                    </p>
                    <p className="text-[10px] text-gray-400 dark:text-gray-500">Writer</p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    logout();
                    navigate("/");
                  }}
                  id="nav-btn-logout"
                  className="flex items-center gap-1.5 rounded-lg border border-gray-100 dark:border-gray-900 p-2 text-xs font-bold text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900 hover:text-red-650 dark:hover:text-red-400 transition-colors duration-200"
                  title="Logout"
                >
                  <LogOut size={14} />
                  <span>Exit</span>
                </button>
              </div>
            </>
          ) : (
            <button
              onClick={() => navigate("/login")}
              id="nav-btn-login"
              className="flex items-center gap-2 rounded-xl bg-gray-900 dark:bg-gray-100 dark:text-gray-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-600 dark:hover:bg-indigo-500 dark:hover:text-white transition-all duration-200"
            >
              <LogIn size={15} />
              Sign In
            </button>
          )}

          {/* Theme Toggle Button */}
          <button
            onClick={toggleDarkMode}
            className="flex items-center justify-center rounded-xl border border-gray-100 dark:border-gray-950 bg-gray-50/50 dark:bg-gray-900/50 p-2.5 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors"
            aria-label="Toggle Theme"
          >
            {darkMode ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </nav>

        {/* Mobile Action Controls */}
        <div className="flex items-center gap-3 md:hidden">
          {/* Theme Toggle Button */}
          <button
            onClick={toggleDarkMode}
            className="flex items-center justify-center rounded-xl bg-gray-55 dark:bg-gray-900 p-2 text-gray-500 dark:text-gray-400"
            aria-label="Toggle Theme"
          >
            {darkMode ? <Sun size={17} /> : <Moon size={17} />}
          </button>

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="rounded-lg p-2 text-gray-600 dark:text-gray-400 hover:bg-gray-55 dark:hover:bg-gray-900 focus:outline-none"
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="border-t border-gray-150 dark:border-gray-900 bg-white dark:bg-gray-950 px-4 py-3 shadow-lg md:hidden">
          <div className="flex flex-col gap-3">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-2 rounded-lg py-2 px-3 text-sm font-medium ${
                isActive("/") 
                  ? "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-650 dark:text-indigo-400 font-bold" 
                  : "text-gray-700 dark:text-gray-300 hover:bg-gray-55 dark:hover:bg-gray-900"
              }`}
            >
              <Compass size={18} />
              Feed Explorer
            </Link>

            <Link
              to="/search"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-2 rounded-lg py-2 px-3 text-sm font-medium ${
                isActive("/search") 
                  ? "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-650 dark:text-indigo-400 font-bold" 
                  : "text-gray-700 dark:text-gray-300 hover:bg-gray-55 dark:hover:bg-gray-900"
              }`}
            >
              <Search size={18} />
              Advanced Search
            </Link>

            {user ? (
              <>
                <Link
                  to="/create"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2 rounded-lg py-2 px-3 text-sm font-medium ${
                    isActive("/create") 
                      ? "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-650 dark:text-indigo-400 font-bold" 
                      : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-900"
                  }`}
                >
                  <Notebook size={18} />
                  Write Post
                </Link>

                <Link
                  to="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2 rounded-lg py-2 px-3 text-sm font-medium ${
                    isActive("/profile") 
                      ? "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-650 dark:text-indigo-400 font-bold" 
                      : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-900"
                  }`}
                >
                  <User size={18} />
                  My Profile
                </Link>

                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-2 rounded-lg py-2 px-3 text-sm font-medium ${
                      isActive("/admin") 
                        ? "bg-red-50 dark:bg-red-950/40 text-red-650 dark:text-red-400 font-bold" 
                        : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-900"
                    }`}
                  >
                    <Shield size={18} className="text-red-500" />
                    Admin Panel
                  </Link>
                )}

                <div className="my-1 border-t border-gray-100 dark:border-gray-900" />

                <div className="flex items-center gap-3 px-3 py-1">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || "User"}
                      referrerPolicy="no-referrer"
                      className="h-10 w-10 rounded-full border border-gray-150 dark:border-gray-800"
                    />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-950 text-sm font-extrabold text-indigo-700 dark:text-indigo-300">
                      {user.displayName?.[0] || "U"}
                    </div>
                  )}
                  <div>
                    <h4 className="text-sm font-bold text-gray-805 dark:text-gray-250">{user.displayName}</h4>
                    <p className="text-xs text-gray-400 dark:text-gray-500">{user.email}</p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    logout();
                    navigate("/");
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                >
                  <LogOut size={18} />
                  Sign Out
                </button>
              </>
            ) : (
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate("/login");
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gray-900 dark:bg-gray-100 dark:text-gray-900 py-2.5 px-4 text-sm font-semibold text-white dark:hover:bg-indigo-600 transition-all"
              >
                <LogIn size={18} />
                Sign In
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
