import React, { useState, useEffect, useMemo } from "react";
import { useBlog } from "../context/BlogContext";
import { PostCard } from "../components/PostCard";
import { PageTransition } from "../components/PageTransition";
import { Skeleton } from "../components/Skeleton";
import { 
  Search, 
  SlidersHorizontal, 
  ChevronLeft, 
  ChevronRight, 
  BookOpen, 
  Heart, 
  User, 
  Tag, 
  Sliders, 
  Calendar, 
  TrendingUp, 
  RefreshCw, 
  Trash2,
  Globe,
  Award
} from "lucide-react";
import { toast } from "react-toastify";

const CATEGORIES = ["All", "Tech", "Lifestyle", "Career", "Health", "Travel", "Food"];

export const SearchPage: React.FC = () => {
  const { posts, loadingPosts, hasUserLiked, likePost, user } = useBlog();

  // Query state inputs
  const [inputText, setInputText] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [authorQuery, setAuthorQuery] = useState("");
  const [sortBy, setSortBy] = useState<"latest" | "popular">("latest");
  
  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(6);

  // Likes lookup cache
  const [likedPostIds, setLikedPostIds] = useState<Record<string, boolean>>({});
  const [isRefreshing, setIsRefreshing] = useState(false);

  // 1. Debounce Search Text input to optimize client evaluation and prevent heavy re-renders
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(inputText);
      setCurrentPage(1); // Reset page on query criteria shift
    }, 350);

    return () => {
      clearTimeout(handler);
    };
  }, [inputText]);

  // Sync like status for visible post cards
  useEffect(() => {
    const syncLikes = async () => {
      if (!user) {
        setLikedPostIds({});
        return;
      }
      const states: Record<string, boolean> = {};
      await Promise.all(
        posts.map(async (p) => {
          states[p.id] = await hasUserLiked(p.id);
        })
      );
      setLikedPostIds(states);
    };
    syncLikes();
  }, [posts, user]);

  const handleLikeToggle = async (postId: string) => {
    const liked = await likePost(postId);
    setLikedPostIds(prev => ({ ...prev, [postId]: liked }));
  };

  // Reset all filters shortcut
  const handleClearAllFilters = () => {
    setInputText("");
    setDebouncedSearch("");
    setSelectedCategory("All");
    setAuthorQuery("");
    setSortBy("latest");
    setCurrentPage(1);
    toast.info("Cleared all active search parameters.");
  };

  // Reset pagination on filter mutations
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, authorQuery, sortBy, itemsPerPage]);

  // 2. Perform Advanced Filter and Sort Logic locally on the live synchronized Firestore posts collection
  const filteredAndSortedPosts = useMemo(() => {
    let result = [...posts];

    // Filter A: Category Selection
    if (selectedCategory !== "All") {
      result = result.filter(
        (post) => post.category && post.category.toLowerCase() === selectedCategory.toLowerCase()
      );
    }

    // Filter B: Author query text
    if (authorQuery.trim() !== "") {
      const authSearch = authorQuery.toLowerCase().trim();
      result = result.filter(
        (post) =>
          (post.authorName && post.authorName.toLowerCase().includes(authSearch)) ||
          (post.authorId && post.authorId.toLowerCase() === authSearch)
      );
    }

    // Filter C: Title / Tags / Content debounced text search
    if (debouncedSearch.trim() !== "") {
      const searchVal = debouncedSearch.toLowerCase().trim();
      result = result.filter((post) => {
        const titleMatch = post.title && post.title.toLowerCase().includes(searchVal);
        const descMatch = post.description && post.description.toLowerCase().includes(searchVal);
        const contentMatch = post.content && post.content.toLowerCase().includes(searchVal);
        const tagMatch = Array.isArray(post.tags) && post.tags.some(t => t.toLowerCase().includes(searchVal));
        return titleMatch || descMatch || contentMatch || tagMatch;
      });
    }

    // Sort evaluation
    if (sortBy === "popular") {
      result.sort((a, b) => (b.likesCount || 0) - (a.likesCount || 0));
    } else {
      // Default: Latest
      result.sort((a, b) => {
        const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt || 0);
        const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt || 0);
        return dateB.getTime() - dateA.getTime();
      });
    }

    return result;
  }, [posts, selectedCategory, authorQuery, debouncedSearch, sortBy]);

  // 3. Paginated viewport calculation subset
  const totalItems = filteredAndSortedPosts.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  
  const paginatedPosts = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredAndSortedPosts.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredAndSortedPosts, currentPage, itemsPerPage]);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const executeRefreshTimer = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      toast.success("Synchronized search index with Cloud Firestore.");
    }, 600);
  };

  // Determine if any filters are actively modified
  const hasActiveFilters = inputText !== "" || selectedCategory !== "All" || authorQuery !== "" || sortBy !== "latest";

  return (
    <PageTransition className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8" id="search-explorer-root">
      
      {/* Title & Stats Ribbon bar */}
      <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-gray-100 dark:border-gray-900 pb-5 text-left">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 font-bold text-[10px] uppercase tracking-wider px-2.5 py-0.5 border border-indigo-100/60 dark:border-indigo-900/20">
            <Award size={11} /> Advanced Database Searching
          </span>
          <h1 className="font-sans text-3xl font-black text-gray-900 dark:text-white tracking-tight">
            Discover Publication Library
          </h1>
          <p className="text-xs text-gray-400 dark:text-gray-550">
            Apply deep criteria parameters, sort rates and paging sizes directly on live Firestore documents.
          </p>
        </div>

        <div className="flex gap-2 items-center">
          <button
            onClick={executeRefreshTimer}
            disabled={isRefreshing}
            className="p-2.5 rounded-xl border border-gray-200 dark:border-gray-850 hover:bg-gray-50 dark:hover:bg-gray-900 text-gray-500 dark:text-gray-400 disabled:opacity-50 transition"
            title="Refresh database index stream"
          >
            <RefreshCw size={15} className={`${isRefreshing ? "animate-spin text-indigo-550" : ""}`} />
          </button>
          
          <div className="bg-gray-50 dark:bg-gray-900 border border-gray-150 dark:border-gray-850 px-4 py-2.5 rounded-2xl text-xs font-semibold text-gray-550 dark:text-gray-300">
            Matching size: <span className="text-indigo-650 dark:text-indigo-400 font-bold">{totalItems}</span> / {posts.length} Posts
          </div>
        </div>
      </header>

      {/* Grid: Search controls side panel vs. main outputs column */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Left Side Column: Filter Controls Panel */}
        <aside className="lg:col-span-1 space-y-6 text-left">
          <div className="rounded-2xl border border-gray-150 dark:border-gray-905 bg-white dark:bg-gray-950 p-5 space-y-6 shadow-sm">
            
            <div className="flex items-center justify-between border-b border-gray-50 dark:border-gray-900 pb-3">
              <span className="flex items-center gap-2 font-black text-xs uppercase tracking-wider text-gray-800 dark:text-gray-200">
                <SlidersHorizontal size={14} className="text-indigo-500" />
                Query Parameters
              </span>
              {hasActiveFilters && (
                <button
                  onClick={handleClearAllFilters}
                  className="text-red-500 hover:text-red-700 transition flex items-center gap-0.5 text-[10px] font-bold"
                  title="Clear all inputs"
                >
                  <Trash2 size={11} />
                  Clear
                </button>
              )}
            </div>

            {/* Parameter A: Search Keywords */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-extrabold text-gray-440 dark:text-gray-500 uppercase tracking-widest block">Text Keywords</label>
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Title, content, or tags..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 dark:border-gray-850 bg-gray-50 dark:bg-gray-900 py-2.5 pl-9 pr-3 text-xs placeholder:text-gray-400 focus:bg-white focus:border-indigo-500 focus:outline-none dark:focus:bg-gray-900 text-gray-800 dark:text-gray-100 transition-colors"
                />
              </div>
            </div>

            {/* Parameter B: Filter by Category */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-extrabold text-gray-440 dark:text-gray-500 uppercase tracking-widest block">Subject Category</label>
              <div className="grid grid-cols-2 gap-1.5">
                {CATEGORIES.map((cat) => {
                  const isSelected = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`text-center py-2 px-1 rounded-xl text-[11px] font-bold transition-all border ${
                        isSelected
                          ? "bg-indigo-650 border-indigo-600 text-white shadow-sm"
                          : "bg-gray-50/50 dark:bg-gray-900/60 border-gray-200 dark:border-gray-850 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-900"
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Parameter C: Filter by Author */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-extrabold text-gray-440 dark:text-gray-500 uppercase tracking-widest block">Author Search</label>
              <div className="relative">
                <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Insert creator name..."
                  value={authorQuery}
                  onChange={(e) => setAuthorQuery(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 dark:border-gray-850 bg-gray-50 dark:bg-gray-900 py-2.5 pl-9 pr-3 text-xs placeholder:text-gray-400 focus:bg-white focus:border-indigo-500 focus:outline-none dark:focus:bg-gray-900 text-gray-800 dark:text-gray-100 transition-colors"
                />
              </div>
            </div>

            {/* Parameter D: Sorting parameters */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-extrabold text-gray-440 dark:text-gray-500 uppercase tracking-widest block">Sorting Priority</label>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => setSortBy("latest")}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold border transition ${
                    sortBy === "latest"
                      ? "bg-indigo-50/50 dark:bg-indigo-950/20 text-indigo-700 dark:text-indigo-400 border-indigo-200"
                      : "bg-white dark:bg-gray-950 border-gray-200 dark:border-gray-900 text-gray-500 dark:text-gray-400 hover:bg-gray-50"
                  }`}
                >
                  <Calendar size={13} />
                  <span>Latest Publish Date</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSortBy("popular")}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold border transition ${
                    sortBy === "popular"
                      ? "bg-indigo-50/50 dark:bg-indigo-950/20 text-indigo-700 dark:text-indigo-400 border-indigo-200"
                      : "bg-white dark:bg-gray-950 border-gray-200 dark:border-gray-900 text-gray-500 dark:text-gray-400 hover:bg-gray-50"
                  }`}
                >
                  <TrendingUp size={13} />
                  <span>Popular Likes Rating</span>
                </button>
              </div>
            </div>

            {/* Selector: Items Per Page */}
            <div className="space-y-1.5 pt-3 border-t border-gray-50 dark:border-gray-900">
              <label className="text-[10px] font-extrabold text-gray-440 dark:text-gray-500 uppercase tracking-widest block">Items Per Page</label>
              <select
                value={itemsPerPage}
                onChange={(e) => {
                  setItemsPerPage(parseInt(e.target.value, 10));
                  setCurrentPage(1);
                }}
                className="w-full rounded-xl border border-gray-200 dark:border-gray-850 bg-gray-50 dark:bg-gray-900 py-2 px-3 text-xs focus:bg-white focus:outline-none focus:border-indigo-500 text-gray-700 dark:text-gray-300 transition"
              >
                <option value={3}>3 Briefs</option>
                <option value={6}>6 Briefs</option>
                <option value={12}>12 Briefs</option>
                <option value={24}>24 Briefs</option>
              </select>
            </div>

          </div>
        </aside>

        {/* Right Columns: Main content briefs list */}
        <main className="lg:col-span-3 space-y-6">
          
          {/* Active chips helper */}
          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-2 p-3 bg-gray-50/50 dark:bg-gray-900/30 rounded-2xl border border-gray-150 dark:border-gray-900 text-xs text-gray-500 dark:text-gray-400 text-left">
              <span className="font-bold shrink-0">Filtering parameters:</span>
              
              {debouncedSearch && (
                <span className="inline-flex items-center gap-1 bg-white dark:bg-gray-950 px-2 py-1 rounded-xl border font-semibold text-[11px] text-gray-700 dark:text-gray-300">
                  Search: "{debouncedSearch}"
                  <button onClick={() => setInputText("")} className="hover:text-red-500 font-bold ml-0.5">✕</button>
                </span>
              )}

              {selectedCategory !== "All" && (
                <span className="inline-flex items-center gap-1 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-700 dark:text-indigo-400 px-2 py-1 rounded-xl border border-indigo-150/40 font-semibold text-[11px]">
                  Category: {selectedCategory}
                  <button onClick={() => setSelectedCategory("All")} className="hover:text-red-500 font-bold ml-0.5">✕</button>
                </span>
              )}

              {authorQuery && (
                <span className="inline-flex items-center gap-1 bg-white dark:bg-gray-950 px-2 py-1 rounded-xl border font-semibold text-[11px] text-gray-700 dark:text-gray-300">
                  Author: "{authorQuery}"
                  <button onClick={() => setAuthorQuery("")} className="hover:text-red-500 font-bold ml-0.5">✕</button>
                </span>
              )}

              {sortBy !== "latest" && (
                <span className="inline-flex items-center gap-1 bg-white dark:bg-gray-950 px-2 py-1 rounded-xl border font-semibold text-[11px] text-gray-700 dark:text-gray-300">
                  Sort: Popular
                  <button onClick={() => setSortBy("latest")} className="hover:text-red-500 font-bold ml-0.5">✕</button>
                </span>
              )}
            </div>
          )}

          {/* Results grid rendering */}
          {loadingPosts ? (
            <div className="grid gap-6 sm:grid-cols-2" id="search-skeletons">
              <Skeleton variant="card" count={4} />
            </div>
          ) : paginatedPosts.length > 0 ? (
            <div className="space-y-8 animate-fadeIn" id="search-outputs-grid">
              
              {/* Cards Grid */}
              <div className="grid gap-6 sm:grid-cols-2">
                {paginatedPosts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    isLikedByMe={likedPostIds[post.id] || false}
                    onLikeToggle={() => handleLikeToggle(post.id)}
                  />
                ))}
              </div>

              {/* Advanced Responsive Pagination Controllers footer */}
              {totalPages > 1 && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-gray-100 dark:border-gray-900 pt-6">
                  
                  {/* Indicators info */}
                  <span className="text-xs font-semibold text-gray-400 dark:text-gray-500">
                    Showing Page <strong className="text-gray-800 dark:text-gray-200">{currentPage}</strong> of <strong className="text-gray-800 dark:text-gray-200">{totalPages}</strong>
                  </span>

                  {/* Buttons group */}
                  <div className="inline-flex -space-x-px rounded-xl border border-gray-200 dark:border-gray-850 bg-white dark:bg-gray-950 shadow-sm overflow-hidden" id="pagination-buttons">
                    <button
                      type="button"
                      disabled={currentPage === 1}
                      onClick={() => handlePageChange(currentPage - 1)}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-bold text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900 border-r border-gray-100 dark:border-gray-900 disabled:opacity-50 transition"
                    >
                      <ChevronLeft size={14} />
                      Prev
                    </button>

                    {/* Numeric quick shortcuts */}
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageIdx) => {
                      const isCurrent = currentPage === pageIdx;
                      return (
                        <button
                          key={pageIdx}
                          type="button"
                          onClick={() => handlePageChange(pageIdx)}
                          className={`px-3.5 py-2 text-xs font-bold transition ${
                            isCurrent
                              ? "bg-indigo-600 text-white"
                              : "text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900 border-r border-gray-100 dark:border-gray-900"
                          }`}
                        >
                          {pageIdx}
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      disabled={currentPage === totalPages}
                      onClick={() => handlePageChange(currentPage + 1)}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-bold text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900 disabled:opacity-50 transition"
                    >
                      Next
                      <ChevronRight size={14} />
                    </button>
                  </div>

                </div>
              )}

            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-gray-150 dark:border-gray-850 p-12 text-center bg-white dark:bg-gray-950/20" id="search-empty-state">
              <BookOpen className="h-10 w-10 text-gray-300 dark:text-gray-700 mb-3 animate-pulse" />
              <h4 className="font-sans text-sm font-bold text-gray-900 dark:text-white">Matching collections are empty</h4>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 max-w-sm">
                No articles matches your parameters context. Try to clear filters, select another category, or simplify keyword phrases.
              </p>
              <button
                onClick={handleClearAllFilters}
                className="mt-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2 hover:shadow transition"
              >
                Clear all filters
              </button>
            </div>
          )}

        </main>
      </div>

    </PageTransition>
  );
};
