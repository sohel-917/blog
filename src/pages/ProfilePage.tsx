import React, { useState, useEffect } from "react";
import { useBlog } from "../context/BlogContext";
import { PostCard } from "../components/PostCard";
import { useNavigate } from "react-router-dom";
import { PageTransition } from "../components/PageTransition";
import { 
  User, 
  Mail, 
  Calendar, 
  BookOpen, 
  Heart, 
  Save, 
  Edit2, 
  ShieldAlert, 
  LogOut, 
  Bookmark, 
  Copy, 
  Check, 
  MessageSquare, 
  Plus,
  Compass
} from "lucide-react";
import { toast } from "react-toastify";

const AVATAR_PRESETS = [
  { name: "Aesthetic Teal", url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80" },
  { name: "Cyber Punk", url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80" },
  { name: "Sunset Warmth", url: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=80" },
  { name: "Neon Slate", url: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80" },
  { name: "Retro Vibe", url: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=300&q=80" }
];

export const ProfilePage: React.FC = () => {
  const { 
    user, 
    profile, 
    posts, 
    updateProfileDetails, 
    likePost, 
    hasUserLiked,
    getComments,
    logout 
  } = useBlog();
  const navigate = useNavigate();

  // Navigation tab selections
  const [activeTab, setActiveTab] = useState<"publications" | "bookmarks">("publications");

  // Local storage bookmarks state
  const [bookmarkedPosts, setBookmarkedPosts] = useState<any[]>([]);

  // Editing profile states
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editPhoto, setEditPhoto] = useState("");
  const [editBio, setEditBio] = useState("");
  const [saving, setSaving] = useState(false);

  // Stats queries states
  const [commentCountWritten, setCommentCountWritten] = useState(0);
  const [loadingCommentsCount, setLoadingCommentsCount] = useState(false);

  // Utility states
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [likedPostIds, setLikedPostIds] = useState<Record<string, boolean>>({});

  // Ensure user is strictly authenticated
  useEffect(() => {
    if (!user) {
      toast.warning("Please sign in to view your profile dashboard.");
      navigate("/");
    }
  }, [user, navigate]);

  // Load and check bookmark status & liked cards status
  useEffect(() => {
    const fetchRectionsAndBookmarks = async () => {
      if (!user) return;
      
      // Calculate list likes
      const likesState: Record<string, boolean> = {};
      await Promise.all(
        posts.map(async (docPost) => {
          likesState[docPost.id] = await hasUserLiked(docPost.id);
        })
      );
      setLikedPostIds(likesState);

      // Extract client side bookmarks
      const bookmarksKey = `user_bookmarks_${user.uid}`;
      const savedIds = JSON.parse(localStorage.getItem(bookmarksKey) || "[]");
      const matched = posts.filter((p) => savedIds.includes(p.id));
      setBookmarkedPosts(matched);
    };

    fetchRectionsAndBookmarks();
  }, [posts, user]);

  // Handle personal commentary analytics computation asynchronously
  useEffect(() => {
    const computePersonalComments = async () => {
      if (!user || posts.length === 0) return;
      try {
        setLoadingCommentsCount(true);
        const commentPromises = posts.map(async (post) => {
          try {
            const list = await getComments(post.id);
            return list.filter((comm) => comm.authorId === user.uid).length;
          } catch {
            return 0;
          }
        });
        const results = await Promise.all(commentPromises);
        const sum = results.reduce((a, b) => a + b, 0);
        setCommentCountWritten(sum);
      } catch (err) {
        console.error("Failed to compile user comments telemetry:", err);
      } finally {
        setLoadingCommentsCount(false);
      }
    };

    computePersonalComments();
  }, [posts, user]);

  // Populate editing fields when entering edit state
  const handleStartEditing = () => {
    if (!profile) return;
    setEditName(profile.displayName || user?.displayName || "");
    setEditPhoto(profile.photoURL || user?.photoURL || "");
    setEditBio(profile.bio || "");
    setIsEditing(true);
  };

  // Submit edit form parameters
  const handleFormSubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    if (!editName.trim()) {
      toast.error("Profile name is required");
      return;
    }

    setSaving(true);
    try {
      await updateProfileDetails(
        editName.trim(), 
        editPhoto.trim(), 
        editBio.trim()
      );
      setIsEditing(false);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleLikeToggle = async (postId: string) => {
    const liked = await likePost(postId);
    setLikedPostIds(prev => ({ ...prev, [postId]: liked }));
  };

  const handleCopyEmail = () => {
    if (!user?.email) return;
    navigator.clipboard.writeText(user.email);
    setCopiedEmail(true);
    toast.success("Email address copied onto clipboard!");
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const handleLogoutFlow = async () => {
    try {
      await logout();
      navigate("/");
    } catch (err) {
      console.error("Logout error", err);
    }
  };

  if (!user || !profile) {
    return (
      <div className="flex h-[70vh] flex-col items-center justify-center p-8 text-center animate-fadeIn" id="profile-loader">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-250 border-t-indigo-600 mb-4" />
        <p className="text-xs font-bold text-gray-400 dark:text-gray-500 tracking-wide uppercase">Syncing account profiles...</p>
      </div>
    );
  }

  // Calculate stats from dynamic database states
  const myPosts = posts.filter((post) => post.authorId === user.uid);
  const commentsReceived = myPosts.reduce((sum, post) => sum + (post.commentsCount || 0), 0);
  const totalLikesAccumulated = myPosts.reduce((sum, post) => sum + (post.likesCount || 0), 0);

  // Format creation metadata nicely
  const formatJoinedDate = (timestamp: any) => {
    if (!timestamp) return "Recently";
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric"
    });
  };

  return (
    <PageTransition className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8" id="profile-page-main">
      
      {/* Upper Profile presentation container Card */}
      <section className="rounded-3xl border border-gray-150 dark:border-gray-900 bg-white dark:bg-gray-950 p-6 shadow-sm md:p-8" id="profile-intro-header">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          
          {/* Avatar and Basic Credentials */}
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center text-left">
            <div className="relative group/avatar">
              {profile.photoURL ? (
                <img
                  src={profile.photoURL}
                  alt={profile.displayName || "User Avatar"}
                  referrerPolicy="no-referrer"
                  className="h-24 w-24 rounded-2xl border border-gray-150 dark:border-gray-800 object-cover shadow-sm transition group-hover/avatar:brightness-95"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-gray-900 border border-indigo-100 dark:border-indigo-950/40 text-indigo-650 dark:text-indigo-450 font-black text-3xl">
                  {profile.displayName?.[0] || user.displayName?.[0] || "U"}
                </div>
              )}
              {/* Overlay edit button shortcut */}
              <div 
                onClick={handleStartEditing}
                className="absolute inset-0 bg-black/45 md:opacity-0 group-hover/avatar:opacity-100 transition rounded-2xl flex items-center justify-center cursor-pointer"
                title="Edit avatar picture"
              >
                <Edit2 className="h-5 w-5 text-white" />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-sans text-2xl font-black text-gray-900 dark:text-white tracking-tight">
                  {profile.displayName || user.displayName}
                </h1>
                <span className="rounded-full bg-indigo-55 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-400 font-mono text-[9px] font-bold uppercase tracking-wider px-2.5 py-0.5 border border-indigo-100/60 dark:border-indigo-900/40">
                  Verified Creator
                </span>
              </div>

              <div className="flex flex-col gap-2 text-xs sm:flex-row sm:items-center sm:gap-4 text-gray-500 dark:text-gray-400">
                <button 
                  onClick={handleCopyEmail}
                  className="flex items-center gap-1.5 font-semibold text-gray-655 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400 group focus:outline-none"
                  title="Copy email to clipboard"
                >
                  <Mail size={13} className="text-gray-400 dark:text-gray-500 group-hover:text-indigo-500" />
                  <span>{profile.email || user.email}</span>
                  {copiedEmail ? <Check size={11} className="text-green-500" /> : <Copy size={11} className="opacity-0 group-hover:opacity-100 transition-opacity" />}
                </button>
                
                <span className="flex items-center gap-1.5 font-medium text-gray-400 dark:text-gray-550">
                  <Calendar size={13} />
                  Joined {formatJoinedDate(profile.createdAt)}
                </span>
              </div>
            </div>
          </div>

          {/* Action buttons drawer */}
          <div className="flex flex-wrap gap-2.5 sm:justify-start lg:mt-2">
            <button
              onClick={handleStartEditing}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 dark:text-gray-200 px-4 py-2.5 text-xs font-bold shadow-sm hover:bg-gray-50 dark:hover:bg-gray-900 focus:outline-none transition-all hover:border-gray-350 dark:hover:border-gray-700 active:scale-95"
              id="edit-profile-btn"
            >
              <Edit2 size={13} className="text-indigo-650 dark:text-indigo-400" />
              Edit Profile
            </button>

            <button
              onClick={() => setShowLogoutConfirm(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-red-50 hover:bg-red-100/80 dark:bg-red-950/30 dark:hover:bg-red-950/40 text-red-700 dark:text-red-450 px-4 py-2.5 text-xs font-bold transition focus:outline-none active:scale-95"
              id="logout-btn"
            >
              <LogOut size={13} />
              Logout
            </button>
          </div>

        </div>

        {/* Customizable bio block */}
        <div className="mt-6 border-t border-gray-100 dark:border-gray-900 pt-5 text-left">
          <label className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest block mb-2">Biography</label>
          <p className="text-sm font-sans text-gray-650 dark:text-gray-300 leading-relaxed max-w-4xl bg-gray-50/50 dark:bg-gray-900/40 p-4 border border-gray-100 dark:border-gray-900 rounded-2xl">
            {profile.bio || "No custom biography specified. Elaborate your storyteller persona by clicking Edit Profile above."}
          </p>
        </div>

        {/* Quantifiable interactive stats metrics */}
        <div className="mt-8 border-t border-gray-100 dark:border-gray-900 pt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-2xl border border-gray-100 dark:border-gray-900 bg-gray-50/50 dark:bg-gray-900/40 p-4 text-center">
            <span className="text-[10px] font-bold text-gray-440 dark:text-gray-500 uppercase tracking-wider flex items-center gap-1 justify-center">
              <BookOpen size={11} className="text-indigo-500" /> Blogs Authored
            </span>
            <p className="mt-1.5 text-2xl font-black text-gray-900 dark:text-white leading-none">{myPosts.length}</p>
          </div>

          <div className="rounded-2xl border border-gray-100 dark:border-gray-900 bg-gray-50/50 dark:bg-gray-900/40 p-4 text-center">
            <span className="text-[10px] font-bold text-gray-440 dark:text-gray-500 uppercase tracking-wider flex items-center gap-1 justify-center">
              <Heart size={11} className="text-red-500" /> Likes Received
            </span>
            <p className="mt-1.5 text-2xl font-black text-gray-900 dark:text-white leading-none">{totalLikesAccumulated}</p>
          </div>

          <div className="rounded-2xl border border-gray-100 dark:border-gray-900 bg-gray-50/50 dark:bg-gray-900/40 p-4 text-center">
            <span className="text-[10px] font-bold text-gray-440 dark:text-gray-500 uppercase tracking-wider flex items-center gap-1 justify-center">
              <MessageSquare size={11} className="text-emerald-500" /> Written Comments
            </span>
            <p className="mt-1.5 text-2xl font-black text-gray-900 dark:text-white leading-none">
              {loadingCommentsCount ? "..." : commentCountWritten}
            </p>
          </div>

          <div className="rounded-2xl border border-gray-100 dark:border-gray-900 bg-gray-50/50 dark:bg-gray-900/40 p-4 text-center">
            <span className="text-[10px] font-bold text-gray-440 dark:text-gray-500 uppercase tracking-wider flex items-center gap-1 justify-center">
              <MessageSquare size={11} className="text-indigo-500" /> Feedback Received
            </span>
            <p className="mt-1.5 text-2xl font-black text-gray-900 dark:text-white leading-none">{commentsReceived}</p>
          </div>
        </div>
      </section>

      {/* Navigation Tab controllers divider */}
      <div className="border-b border-gray-200 dark:border-gray-900 text-left flex items-center justify-between">
        <div className="flex gap-6">
          <button
            onClick={() => setActiveTab("publications")}
            className={`py-3.5 text-sm font-extrabold transition-all border-b-2 flex items-center gap-2 focus:outline-none ${
              activeTab === "publications"
                ? "border-indigo-600 text-indigo-650 dark:text-indigo-400"
                : "border-transparent text-gray-400 dark:text-gray-500 hover:text-gray-600"
            }`}
          >
            <BookOpen size={14} className={activeTab === "publications" ? "text-indigo-500" : ""} />
            Your Publications ({myPosts.length})
          </button>
          
          <button
            onClick={() => setActiveTab("bookmarks")}
            className={`py-3.5 text-sm font-extrabold transition-all border-b-2 flex items-center gap-2 focus:outline-none ${
              activeTab === "bookmarks"
                ? "border-indigo-600 text-indigo-650 dark:text-indigo-400"
                : "border-transparent text-gray-400 dark:text-gray-500 hover:text-gray-600"
            }`}
          >
            <Bookmark size={14} className={activeTab === "bookmarks" ? "text-indigo-500" : ""} />
            Bookmarks Board ({bookmarkedPosts.length})
          </button>
        </div>
      </div>

      {/* Dynamic Publications Grid List */}
      <div className="space-y-4">
        {activeTab === "publications" ? (
          myPosts.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {myPosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  isLikedByMe={likedPostIds[post.id] || false}
                  onLikeToggle={() => handleLikeToggle(post.id)}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-gray-200 dark:border-gray-800 p-12 text-center bg-gray-50/20 dark:bg-gray-950/10">
              <ShieldAlert className="h-9 w-9 text-gray-300 dark:text-gray-750 mb-3 animate-pulse" />
              <h4 className="font-sans text-sm font-bold text-gray-900 dark:text-white">Your catalog is empty</h4>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 max-w-sm">
                You haven&apos;t drafted or published any research or storytelling posts to your collection yet.
              </p>
              <button
                onClick={() => navigate("/create")}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-gray-900 dark:bg-gray-100 hover:bg-indigo-650 dark:hover:bg-indigo-500 dark:hover:text-white dark:text-gray-900 text-white font-bold text-xs px-4 py-2 hover:indigo-650 transition"
              >
                <Plus size={13} />
                Draft First Article
              </button>
            </div>
          )
        ) : (
          /* Bookmarked Posts Feed Grid */
          bookmarkedPosts.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {bookmarkedPosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  isLikedByMe={likedPostIds[post.id] || false}
                  onLikeToggle={() => handleLikeToggle(post.id)}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-gray-200 dark:border-gray-800 p-12 text-center bg-gray-50/20 dark:bg-gray-950/10">
              <Bookmark className="h-9 w-9 text-gray-300 dark:text-gray-750 mb-3 animate-pulse" />
              <h4 className="font-sans text-sm font-bold text-gray-900 dark:text-white">Bookmarks is empty</h4>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 max-w-sm">
                Saved articles show up here for offline studying. Explore the community boards to bookmark articles!
              </p>
              <button
                onClick={() => navigate("/")}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2 transition shadow-sm"
              >
                <Compass size={13} />
                Study Feed
              </button>
            </div>
          )
        )}
      </div>

      {/* 1. Edit Profile Popup Dialog Overlay */}
      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn" id="edit-profile-modal">
          <div className="w-full max-w-lg rounded-3xl border border-gray-150 dark:border-gray-850 bg-white dark:bg-gray-950 p-6 shadow-2xl space-y-6 text-left">
            <div className="flex items-center justify-between">
              <h3 className="font-sans text-lg font-extrabold text-gray-900 dark:text-white">Modify Profile Details</h3>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="text-gray-400 hover:text-gray-600 dark:text-gray-550 dark:hover:text-gray-300 font-bold text-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleFormSubmission} className="space-y-4">
              
              {/* Display Name Input */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest block">Display Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. John Doe"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 dark:border-gray-800 dark:bg-gray-900 p-3 text-xs focus:border-indigo-500 focus:outline-none text-gray-800 dark:text-gray-100"
                />
              </div>

              {/* Bio Text Input */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest block">Biography Biography</label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  placeholder="Share your storytelling background, research foci..."
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 dark:border-gray-800 dark:bg-gray-900 p-3 text-xs focus:border-indigo-500 focus:outline-none leading-normal text-gray-800 dark:text-gray-100"
                />
              </div>

              {/* Avatar Picture URL Input */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest block">Avatar Link URL</label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={editPhoto}
                  onChange={(e) => setEditPhoto(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 dark:border-gray-800 dark:bg-gray-900 p-3 text-xs focus:border-indigo-500 focus:outline-none text-gray-800 dark:text-gray-150"
                />
              </div>

              {/* Cool Unsplash Presets Selectors */}
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest block">Quick Asset Presets</label>
                <div className="flex flex-wrap gap-2">
                  {AVATAR_PRESETS.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setEditPhoto(preset.url)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/60 p-1.5 text-[10px] font-bold text-gray-655 dark:text-gray-300 hover:bg-indigo-50 dark:hover:bg-indigo-950 transition active:scale-95"
                    >
                      <img src={preset.url} alt={preset.name} className="h-6 w-6 rounded-md object-cover border border-white" />
                      <span>{preset.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Form buttons drawer */}
              <div className="flex justify-end gap-2 pt-4 border-t border-gray-100 dark:border-gray-900">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="rounded-xl border border-gray-200 dark:border-gray-800 px-4 py-2 text-xs font-bold text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow hover:bg-indigo-700 disabled:opacity-50 transition"
                >
                  <Save size={13} />
                  {saving ? "Saving Logs..." : "Save Profile"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* 2. Logout confirmation prompt modal */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn" id="logout-confirm-modal">
          <div className="w-full max-w-sm rounded-3xl border border-gray-150 dark:border-gray-850 bg-white dark:bg-gray-950 p-6 shadow-2xl text-center space-y-4">
            <h3 className="font-sans text-base font-extrabold text-gray-900 dark:text-white">Logout Confirmation</h3>
            <p className="text-xs text-gray-400 dark:text-gray-500">
              Are you sure you want to terminate your current session on this device?
            </p>
            <div className="flex gap-2 justify-center pt-2">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className="rounded-xl border border-gray-200 dark:border-gray-800 px-4 py-2 text-xs font-bold text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLogoutFlow}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white shadow hover:bg-red-700 transition"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

    </PageTransition>
  );
};
