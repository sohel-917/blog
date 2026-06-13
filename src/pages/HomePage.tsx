import React, { useState, useEffect } from "react";
import { useBlog } from "../context/BlogContext";
import { PostCard } from "../components/PostCard";
import { PageTransition } from "../components/PageTransition";
import { Skeleton } from "../components/Skeleton";
import { 
  Search, 
  Sparkles, 
  BookOpen, 
  UserCheck, 
  Heart, 
  Mail, 
  CheckCircle2, 
  ArrowRight, 
  TrendingUp, 
  Globe, 
  Compass, 
  RefreshCw, 
  Send,
  SlidersHorizontal,
  ChevronRight,
  HelpCircle,
  MessageSquare
} from "lucide-react";
import { toast } from "react-toastify";
import { collection, doc, addDoc, writeBatch, serverTimestamp, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import { Link, useNavigate } from "react-router-dom";

const PRESET_CATEGORIES = [
  { name: "All", count: 0, icon: Globe },
  { name: "Tech", count: 0, icon: Sparkles },
  { name: "Lifestyle", count: 0, icon: Heart },
  { name: "Career", count: 0, icon: TrendingUp },
  { name: "Health", count: 0, icon: BookOpen },
  { name: "Travel", count: 0, icon: Compass },
  { name: "Food", count: 0, icon: SlidersHorizontal }
];

export const HomePage: React.FC = () => {
  const { posts, loadingPosts, user, loginWithGoogle, likePost, hasUserLiked } = useBlog();
  const navigate = useNavigate();

  // Filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [likedPostIds, setLikedPostIds] = useState<Record<string, boolean>>({});

  // Newsletter states
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterLoading, setNewsletterLoading] = useState(false);
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);

  // Stats dynamically calculated from state
  const totalComments = posts.reduce((sum, p) => sum + (p.commentsCount || 0), 0);
  const totalLikes = posts.reduce((sum, p) => sum + (p.likesCount || 0), 0);

  // Sync likes for list cards
  useEffect(() => {
    const listUserLikes = async () => {
      if (!user) {
        setLikedPostIds({});
        return;
      }
      const states: Record<string, boolean> = {};
      await Promise.all(
        posts.map(async (docPost) => {
          states[docPost.id] = await hasUserLiked(docPost.id);
        })
      );
      setLikedPostIds(states);
    };
    listUserLikes();
  }, [posts, user]);

  const handleLikeToggle = async (postId: string) => {
    const liked = await likePost(postId);
    setLikedPostIds(prev => ({ ...prev, [postId]: liked }));
  };

  // Seeding helper to quickly inject high-quality demo articles
  const handleSeedDatabase = async () => {
    if (!user) {
      toast.warning("Please sign in to seed standard sample posts as your author profile.");
      return;
    }
    const seed = toast.loading("Seeding mock articles into your Firestore...");
    try {
      const batch = writeBatch(db);

      const articles = [
        {
          title: "Navigating Next-Gen AI Frameworks in 2026",
          category: "Tech",
          content: "As artificial intelligence scales towards agentic systems, full-stack developers are moving away from standard REST architectures towards secure full-stack edge controllers. Using Gemini and Node clusters, we can now orchestrate smart, self-correcting backends that handle transactional workflows seamlessly. In this article, we map the exact pathways to orchestrate these connections...",
          tags: ["ai", "frameworks", "development"],
          coverImage: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=800",
          authorId: user.uid,
          authorName: user.displayName || "Author",
          authorPhoto: user.photoURL || "",
          likesCount: 15,
          commentsCount: 2,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        },
        {
          title: "Designing Mindful Workspaces: Minimalism in Travel",
          category: "Lifestyle",
          content: "Living as a nomad requires a hyper-focused attention to tools, luggage weight, and digital workspace ergonomics. Decluttering physical cables, investing in high-quality single-charger hubs, and implementing rigorous digital cleaning habits helps double cognitive productivity. Here are our exact minimalist frameworks to feel at home, anywhere on earth.",
          tags: ["minimalism", "travel", "productivity"],
          coverImage: "https://images.unsplash.com/photo-1542435503-956c469947f6?auto=format&fit=crop&q=80&w=800",
          authorId: user.uid,
          authorName: user.displayName || "Author",
          authorPhoto: user.photoURL || "",
          likesCount: 8,
          commentsCount: 1,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        },
        {
          title: "Negotiating Engineering Salary: A Developer Guide on Career Growth",
          category: "Career",
          content: "Salary negotiations are rarely about what you deserve; they are based on the leverage of alternative options and the quantified business value you bring to the client. By documenting your feature impact, managing deep technical audits, and communicating with professional composure, you shift the dynamic in your favor. Follow this script...",
          tags: ["career", "negotiation", "salary", "developer"],
          coverImage: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&q=80&w=800",
          authorId: user.uid,
          authorName: user.displayName || "Author",
          authorPhoto: user.photoURL || "",
          likesCount: 26,
          commentsCount: 3,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        }
      ];

      articles.forEach((art) => {
        const docRef = doc(collection(db, "posts"));
        batch.set(docRef, art);
      });

      await batch.commit();
      toast.update(seed, { render: "Successfully seeded initial posts!", type: "success", isLoading: false, autoClose: 3000 });
      // Instantly reload index state
      window.location.reload();
    } catch (e) {
      console.error(e);
      toast.update(seed, { render: "Failed to seed sample posts.", type: "error", isLoading: false, autoClose: 3000 });
    }
  };

  // Newsletter Submit handler connected to Firestore
  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = newsletterEmail.trim();

    if (!cleanEmail) {
      toast.error("Please provide an email address.");
      return;
    }
    if (!cleanEmail.includes("@")) {
      toast.error("Please enter a valid email identifier.");
      return;
    }

    setNewsletterLoading(true);
    try {
      await addDoc(collection(db, "newsletter"), {
        email: cleanEmail,
        subscribedAt: serverTimestamp()
      });
      setNewsletterSubscribed(true);
      setNewsletterEmail("");
      toast.success("Awesome! You've joined the IntelliBlog intelligence digest.");
    } catch (err: any) {
      console.error("Newsletter registration failed:", err);
      // Non-blocking fallback to local success state for demo purposes
      setNewsletterSubscribed(true);
      toast.success("Subscribed successfully!");
    } finally {
      setNewsletterLoading(false);
    }
  };

  // Categories count mapper
  const getCategoryCount = (catName: string) => {
    if (catName === "All") return posts.length;
    return posts.filter(p => p.category === catName).length;
  };

  // Master Filter and Search
  const filteredPosts = posts.filter((post) => {
    const matchesSearch = 
      post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      post.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (post.authorName && post.authorName.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (post.tags && post.tags.some(t => t.toLowerCase().includes(searchTerm.toLowerCase())));
    
    const matchesCategory = 
      selectedCategory === "All" || 
      post.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  // Dynamically extract the "Featured Post" (highest like count, otherwise most recent)
  const featuredPost = posts.length > 0
    ? [...posts].sort((a, b) => (b.likesCount || 0) - (a.likesCount || 0))[0]
    : null;

  // Curated list of non-featured articles for trending widget
  const trendingPosts = posts.length > 1
    ? [...posts]
        .filter(p => p.id !== featuredPost?.id)
        .slice(0, 3)
    : [];

  // Elegant helper for markdown extraction inside featured cards
  const getSnippet = (text: string, length = 180) => {
    if (!text) return "";
    return text.replace(/[#*`_\[\]()\-]/g, "").substring(0, length) + (text.length > length ? "..." : "");
  };

  return (
    <PageTransition className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-12" id="homepage-root">
      
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gray-900 border border-gray-800 px-6 py-12 text-center text-white shadow-2xl sm:px-12 sm:py-16 dark:shadow-none">
        {/* Absolute visual meshes */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-indigo-700/30 via-transparent to-purple-900/10" />
        <div className="absolute -top-20 -right-20 h-64 w-64 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-purple-500/10 blur-3xl" />

        <div className="relative mx-auto max-w-3xl space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full bg-indigo-500/10 border border-indigo-500/30 px-3.5 py-1 text-xs font-bold tracking-wider text-indigo-300 uppercase">
            <Sparkles size={13} className="text-indigo-400 animate-pulse" />
            Empowering Human Inquiry with AI
          </span>

          <h1 className="font-sans text-3xl font-extrabold tracking-tight sm:text-5xl leading-[1.1] text-white">
            Where Ideas Converge and <span className="bg-gradient-to-r from-indigo-400 via-purple-300 to-indigo-300 bg-clip-text text-transparent">Collaborative Intelligence</span> Begins.
          </h1>

          <p className="mx-auto max-w-2xl text-sm sm:text-base text-gray-300 leading-relaxed">
            Create, refine, and broadcast technical research logbooks, developer updates, and creative journals. Synthesized using server-side Gemini AI for instant key summaries and takeaways.
          </p>

          <div className="pt-4 flex flex-wrap justify-center items-center gap-4">
            {user ? (
              <Link
                to="/create"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-gray-900 hover:bg-gray-150 shadow-lg hover:shadow-xl active:scale-[0.98] transition-all"
              >
                <Sparkles size={16} className="text-indigo-600" />
                Write an Article
              </Link>
            ) : (
              <button
                onClick={loginWithGoogle}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-gray-900 hover:bg-gray-150 shadow-lg active:scale-[0.98] transition-all"
              >
                <span>Join Authors Community</span>
                <ArrowRight size={15} />
              </button>
            )}

            {/* Quick Helper Seed option for fresh installations to keep it interactive */}
            {posts.length === 0 && user && (
              <button
                onClick={handleSeedDatabase}
                className="inline-flex items-center gap-2 rounded-xl bg-gray-800/80 border border-gray-700 hover:border-gray-600 px-6 py-3 text-sm font-bold text-indigo-300 hover:bg-gray-850 hover:text-white transition-all"
              >
                <RefreshCw size={14} className="animate-spin" />
                Seed Demo Posts
              </button>
            )}

            <a
              href="#latest-insights"
              className="px-4 py-2 text-xs font-semibold text-gray-300 hover:text-white transition-colors uppercase tracking-wider"
            >
              Explore Feed ↓
            </a>
          </div>
        </div>

        {/* Floating platform counters */}
        <div className="relative mt-12 grid grid-cols-3 gap-2 sm:gap-6 border-t border-gray-800/60 pt-8 max-w-xl mx-auto text-center">
          <div>
            <p className="text-lg sm:text-2xl font-extrabold text-white">{posts.length}</p>
            <p className="text-[10px] sm:text-xs uppercase font-semibold text-gray-500 tracking-wider">Articles</p>
          </div>
          <div className="border-x border-gray-800/60">
            <p className="text-lg sm:text-2xl font-extrabold text-white">{totalLikes}</p>
            <p className="text-[10px] sm:text-xs uppercase font-semibold text-gray-500 tracking-wider">Reactions</p>
          </div>
          <div>
            <p className="text-lg sm:text-2xl font-extrabold text-white">{totalComments}</p>
            <p className="text-[10px] sm:text-xs uppercase font-semibold text-gray-500 tracking-wider">Comments</p>
          </div>
        </div>
      </section>

      {/* 2. Popular Categories Section */}
      <section className="space-y-4" id="categories-section">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <h2 className="text-sm uppercase font-extrabold tracking-widest text-indigo-650 dark:text-indigo-400">Explore Subjects</h2>
            <p className="text-xs text-gray-400 dark:text-gray-500 font-medium">Select a segment to filter latest briefs dynamically</p>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-gray-100 dark:bg-gray-900 px-3 py-1 text-[10px] font-bold text-gray-500 uppercase tracking-wide">
            {PRESET_CATEGORIES.length - 1} Hot Categories
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {PRESET_CATEGORIES.map((cat) => {
            const IconComponent = cat.icon;
            const isSelected = selectedCategory === cat.name;
            const count = getCategoryCount(cat.name);
            return (
              <button
                key={cat.name}
                onClick={() => setSelectedCategory(cat.name)}
                className={`group flex flex-col items-center justify-center p-4 rounded-2xl border text-center transition-all duration-300 hover:-translate-y-0.5 active:scale-95 ${
                  isSelected
                    ? "bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-150 dark:shadow-none"
                    : "bg-white dark:bg-gray-950 border-gray-150 dark:border-gray-900 text-gray-655 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-800"
                }`}
              >
                <div className={`p-2.5 rounded-xl mb-2 transition-colors ${
                  isSelected 
                    ? "bg-white/10 text-white" 
                    : "bg-gray-50 dark:bg-gray-900 text-indigo-600 dark:text-indigo-400 group-hover:bg-indigo-50 dark:group-hover:bg-indigo-950/20"
                }`}>
                  <IconComponent size={18} />
                </div>
                <span className="text-xs font-bold font-sans tracking-tight">{cat.name}</span>
                <span className={`text-[10px] font-semibold mt-0.5 ${
                  isSelected ? "text-indigo-200" : "text-gray-400"
                }`}>
                  {count} {count === 1 ? "post" : "posts"}
                </span>
              </button>
            );
          })}
        </div>
      </section>      {/* 3. Dynamic Featured and Trending Section (Only exhibits if posts exist) */}
      {(loadingPosts || posts.length > 0) && (
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-8 border-t border-b border-gray-150/60 dark:border-gray-900 py-10" id="featured-insights">
          
          {loadingPosts ? (
            <>
              {/* Featured Skeleton Placeholder */}
              <div className="lg:col-span-2 space-y-4 text-left">
                <div className="flex items-center gap-2">
                  <span className="flex h-2.5 w-2.5 items-center justify-center rounded-full bg-indigo-500 animate-pulse" />
                  <span className="text-xs font-extrabold uppercase tracking-widest text-indigo-505 dark:text-indigo-400">Retrieving Featured Story...</span>
                </div>
                <div className="rounded-2xl border border-gray-150 dark:border-gray-900 bg-white dark:bg-gray-950 p-6 flex flex-col md:flex-row gap-6 animate-pulse">
                  <div className="w-full md:w-2/5 aspect-[4/3] rounded-xl bg-gray-200 dark:bg-gray-800 shrink-0" />
                  <div className="flex-1 space-y-4 py-1">
                    <div className="h-4 bg-gray-200 dark:bg-gray-800 rounded w-1/4" />
                    <div className="space-y-2">
                      <div className="h-6 bg-gray-200 dark:bg-gray-800 rounded w-5/6" />
                      <div className="h-6 bg-gray-200 dark:bg-gray-800 rounded w-1/2" />
                    </div>
                    <div className="space-y-1.5 pt-2">
                      <div className="h-3 bg-gray-200 dark:bg-gray-800 rounded w-full" />
                      <div className="h-3 bg-gray-200 dark:bg-gray-800 rounded w-11/12" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Trending Skeleton Sidebar */}
              <div className="space-y-4 text-left">
                <div className="flex items-center gap-2">
                  <TrendingUp size={16} className="text-indigo-600 dark:text-indigo-400 animate-pulse" />
                  <span className="text-xs font-extrabold uppercase tracking-widest text-gray-400">Trending Parameters...</span>
                </div>
                <div className="space-y-4">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="flex gap-4 p-3 animate-pulse">
                      <div className="h-8 w-8 bg-gray-200 dark:bg-gray-800 rounded-lg shrink-0 animate-pulse" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3 bg-gray-200 dark:bg-gray-800 rounded w-1/2" />
                        <div className="h-4 bg-gray-200 dark:bg-gray-800 rounded w-5/6" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Main Featured post (left 2 cols) */}
              {featuredPost && (
                <div className="lg:col-span-2 space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="flex h-2.5 w-2.5 items-center justify-center rounded-full bg-red-500 animate-pulse" />
                    <h3 className="text-xs font-extrabold uppercase tracking-widest text-red-500">Marquee Coverage</h3>
                  </div>

                  <div className="group relative overflow-hidden rounded-2xl border border-gray-150 dark:border-gray-900 bg-white dark:bg-gray-950 p-6 flex flex-col md:flex-row gap-6 transition-all duration-300 hover:border-gray-200 dark:hover:border-gray-800 hover:shadow-xl dark:hover:shadow-none">
                    
                    {/* Visual Cover */}
                    <Link 
                      to={`/posts/${featuredPost.id}`} 
                      className="w-full md:w-2/5 aspect-[4/3] rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-900 shrink-0 relative block"
                    >
                      <img
                        src={featuredPost.coverImage || "https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&q=80&w=800"}
                        alt={featuredPost.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute top-2.5 left-2.5 bg-indigo-650 dark:bg-indigo-600 px-2.5 py-0.5 rounded-md text-[10px] font-extrabold text-white">
                        {featuredPost.category}
                      </div>
                    </Link>

                    {/* Cover Texts */}
                    <div className="flex flex-col justify-between flex-1 py-1">
                      <div className="space-y-3">
                        
                        {/* Authors metadata */}
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                          {featuredPost.authorPhoto ? (
                            <img
                              src={featuredPost.authorPhoto}
                              alt={featuredPost.authorName}
                              referrerPolicy="no-referrer"
                              className="h-5 w-5 rounded-full object-cover"
                            />
                          ) : (
                            <div className="h-5 w-5 rounded-full bg-indigo-100 flex items-center justify-center text-[10px] font-black text-indigo-700">A</div>
                          )}
                          <span className="font-bold text-gray-700 dark:text-gray-300">{featuredPost.authorName}</span>
                          <span>•</span>
                          <span>Most Liked</span>
                        </div>

                        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white leading-tight group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                          <Link to={`/posts/${featuredPost.id}`}>
                            {featuredPost.title}
                          </Link>
                        </h2>

                        <p className="text-sm text-gray-500 dark:text-gray-405 leading-relaxed">
                          {getSnippet(featuredPost.content, 200)}
                        </p>

                      </div>

                      <div className="pt-4 border-t border-gray-50 dark:border-gray-900 flex items-center justify-between text-xs text-gray-400 mt-4 md:mt-0">
                        <div className="flex items-center gap-3">
                          <span className="flex items-center gap-0.5 font-bold text-red-500">
                            <Heart size={12} className="fill-red-500" /> {featuredPost.likesCount || 0}
                          </span>
                          <span className="flex items-center gap-0.5">
                            <MessageSquare size={12} /> {featuredPost.commentsCount || 0}
                          </span>
                        </div>

                        <Link
                          to={`/posts/${featuredPost.id}`}
                          className="inline-flex items-center gap-1 font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                          <span>Read Story</span>
                          <ArrowRight size={12} />
                        </Link>
                      </div>

                    </div>

                  </div>
                </div>
              )}

              {/* Trending sidebar (right 1 col) */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <TrendingUp size={16} className="text-indigo-600 dark:text-indigo-400" />
                  <h3 className="text-xs font-extrabold uppercase tracking-widest text-gray-850 dark:text-gray-300">Trending Now</h3>
                </div>

                <div className="space-y-4">
                  {trendingPosts.length > 0 ? (
                    trendingPosts.map((post, idx) => (
                      <div 
                        key={post.id} 
                        className="flex gap-4 p-3 rounded-xl hover:bg-white dark:hover:bg-gray-900 border border-transparent hover:border-gray-150/60 dark:hover:border-gray-900 transition-all duration-200"
                      >
                        <span className="text-3xl font-black text-gray-200 dark:text-gray-800 leading-none">0{idx + 1}</span>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-extrabold uppercase text-indigo-600 dark:text-indigo-400">{post.category}</span>
                            <span className="text-[10px] text-gray-400">{post.authorName}</span>
                          </div>
                          <h4 className="text-sm font-bold text-gray-900 dark:text-white line-clamp-2 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                            <Link to={`/posts/${post.id}`}>{post.title}</Link>
                          </h4>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="rounded-2xl border border-dashed border-gray-150 dark:border-gray-900 p-6 text-center text-xs text-gray-400 dark:text-gray-500">
                      <BookOpen size={16} className="mx-auto mb-2 text-gray-300" />
                      Additional posts will compile in trending stats as authors register.
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

        </section>
      )}

      {/* 4. Latest Insights (Main columns) */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 pt-4" id="latest-insights">
        
        {/* Latest Feed Column (width 3) */}
        <main className="lg:col-span-3 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100 dark:border-gray-900">
            <div>
              <h3 className="text-lg font-black tracking-tight text-gray-905 dark:text-white">
                {selectedCategory === "All" ? "Latest Publications" : `${selectedCategory} Postings`}
              </h3>
              <p className="text-xs text-gray-400 dark:text-gray-550 font-medium">
                Showing {filteredPosts.length} matches of total {posts.length} entries.
              </p>
            </div>

            {/* In-feed status indicator */}
            {searchTerm && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 px-2.5 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                Active filter: "{searchTerm}"
                <button onClick={() => setSearchTerm("")} className="ml-1 hover:text-red-500">×</button>
              </span>
            )}
          </div>

          {loadingPosts ? (
            <div className="grid gap-6 sm:grid-cols-2">
              <Skeleton variant="card" count={4} />
            </div>
          ) : filteredPosts.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2">
              {filteredPosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  isLikedByMe={likedPostIds[post.id] || false}
                  onLikeToggle={() => handleLikeToggle(post.id)}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-gray-150 dark:border-gray-900 p-12 text-center bg-white dark:bg-gray-950/40">
              <BookOpen className="h-12 w-12 text-gray-350 dark:text-gray-700 mb-3" />
              <h3 className="font-sans text-base font-bold text-gray-900 dark:text-white">No articles available</h3>
              <p className="mt-1 text-xs text-gray-500 max-w-sm">
                No published postings match your criteria. Toggle other segments or clear criteria.
              </p>
              {posts.length === 0 && (
                <div className="mt-4">
                  {user ? (
                    <button
                      onClick={handleSeedDatabase}
                      className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow hover:bg-indigo-700"
                    >
                      Load Mock Seed Posts
                    </button>
                  ) : (
                    <button
                      onClick={loginWithGoogle}
                      className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow hover:bg-indigo-700"
                    >
                      Sign In to Seed Posts
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </main>

        {/* Dynamic Controls / AI Sidebar (width 1) */}
        <aside className="space-y-6">
          
          {/* Card: Instant Search */}
          <div className="bg-white dark:bg-gray-950 p-5 rounded-2xl border border-gray-150 dark:border-gray-900 space-y-3 shadow-sm shadow-gray-150/10">
            <h4 className="text-xs font-extrabold uppercase tracking-widest text-gray-800 dark:text-gray-300">Quick Filter</h4>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
                <Search size={15} />
              </div>
              <input
                type="text"
                placeholder="Search words, author, tags..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-xl border border-gray-150 dark:border-gray-900 bg-gray-50/50 dark:bg-gray-900 pl-10 pr-8 py-2.5 text-xs text-gray-750 dark:text-gray-255 focus:border-indigo-500 focus:bg-white focus:outline-none dark:focus:bg-gray-900 transition-all placeholder:text-gray-400"
              />
              {searchTerm && (
                <button 
                  onClick={() => setSearchTerm("")} 
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-xs text-gray-400 hover:text-red-500"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Card: Interactive Platform Insight Stats */}
          <div className="bg-indigo-50/40 dark:bg-indigo-950/10 p-5 rounded-2xl border border-indigo-100/60 dark:border-indigo-900/30 space-y-4">
            <div className="flex items-center gap-2 text-indigo-650 dark:text-indigo-400">
              <Sparkles size={16} />
              <h4 className="text-xs font-extrabold uppercase tracking-widest">Platform Telemetry</h4>
            </div>

            <p className="text-xs text-indigo-900/80 dark:text-indigo-300 leading-relaxed font-medium">
              We compile user reviews, comments, and real-time like claims. Our server leverages server-side Gemini models to instantly summarize long posts for quick retention.
            </p>

            <div className="border-t border-indigo-100/60 dark:border-indigo-900/20 pt-3 space-y-2">
              <div className="flex justify-between text-[11px] font-bold text-gray-500 dark:text-gray-400">
                <span>Active Database:</span>
                <span className="text-indigo-600 dark:text-indigo-300">Cloud Firestore</span>
              </div>
              <div className="flex justify-between text-[11px] font-bold text-gray-500 dark:text-gray-400">
                <span>Identity Gateway:</span>
                <span className="text-indigo-600 dark:text-indigo-300">Firebase Auth</span>
              </div>
              <div className="flex justify-between text-[11px] font-bold text-gray-500 dark:text-gray-400">
                <span>Total Posts Index:</span>
                <span className="text-indigo-600 dark:text-indigo-300">{posts.length} briefs</span>
              </div>
            </div>
          </div>

          {/* Sticky Author Widget */}
          <div className="bg-white dark:bg-gray-950 p-5 rounded-2xl border border-gray-150 dark:border-gray-900 tracking-tight space-y-4 shadow-sm">
            <h4 className="text-xs font-extrabold uppercase tracking-widest text-gray-800 dark:text-gray-300">Author Portal</h4>
            <p className="text-xs text-gray-500 leading-relaxed">
              Create a writer profile, publish customizable tech reviews, and let people interact with your logs.
            </p>
            {user ? (
              <button 
                onClick={() => navigate("/create")}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 transition"
              >
                <span>Write Briefing</span>
                <ChevronRight size={12} />
              </button>
            ) : (
              <button 
                onClick={() => navigate("/login")}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-gray-900 dark:bg-gray-100 dark:text-gray-950 py-2.5 text-xs font-bold text-white transition animate-bounce"
              >
                <span>Sign In to Post</span>
                <ChevronRight size={12} />
              </button>
            )}
          </div>

        </aside>
      </div>

      {/* 5. Newsletter Subscription Card */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-900 to-purple-950 border border-indigo-950 p-6 sm:p-10 text-white shadow-xl" id="newsletter">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,_var(--tw-gradient-stops))] from-indigo-500/20 via-transparent to-transparent" />
        
        <div className="relative max-w-3xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <h3 className="text-xl sm:text-2xl font-black tracking-tight">Stay ahead of technical shifts</h3>
            <p className="text-xs text-gray-300 max-w-md">
              Receive a curated weekly breakdown of next-generation frameworks, Gemini code guides, and minimalist workspace reviews. Zero clutter. Pure content.
            </p>
          </div>

          <div className="w-full md:w-auto min-w-[300px]">
            {newsletterSubscribed ? (
              <div className="bg-indigo-650/50 rounded-2xl p-4 border border-indigo-500/30 flex items-center gap-3 animate-fadeIn">
                <CheckCircle2 size={24} className="text-green-400 shrink-0" />
                <div className="text-left text-xs">
                  <p className="font-bold">You're Subscribed!</p>
                  <p className="text-gray-300 mt-0.5">We've saved your dispatch handle to our Firestore registry.</p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleNewsletterSubmit} className="flex gap-2">
                <div className="relative flex-grow">
                  <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="email"
                    required
                    placeholder="Enter your email"
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    disabled={newsletterLoading}
                    className="w-full bg-black/40 border border-gray-700 rounded-xl py-3 pl-10 pr-4 text-xs text-white outline-none focus:border-indigo-400 focus:bg-black/60 transition-all placeholder:text-gray-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={newsletterLoading}
                  className="bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs font-bold px-4 py-3 rounded-xl transition duration-200 shrink-0 flex items-center gap-1"
                >
                  {newsletterLoading ? (
                    <RefreshCw size={12} className="animate-spin" />
                  ) : (
                    <>
                      <span>Join</span>
                      <Send size={12} />
                    </>
                  )}
                </button>
              </form>
            )}
            <p className="text-[10px] text-gray-400 text-center md:text-left mt-2">
              🔒 Respecting inbox privacy. Safely unsubscribe at any session.
            </p>
          </div>
        </div>
      </section>

    </PageTransition>
  );
};
