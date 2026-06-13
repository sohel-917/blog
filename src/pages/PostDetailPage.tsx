import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useBlog } from "../context/BlogContext";
import { PageTransition } from "../components/PageTransition";
import { doc, onSnapshot, collection, query, orderBy } from "firebase/firestore";
import { db } from "../firebase";
import { BlogPost, PostComment } from "../types";
import { AISummaryCard } from "../components/AISummaryCard";
import { 
  ArrowLeft, 
  Trash2, 
  Edit3, 
  Heart, 
  MessageSquare, 
  Calendar, 
  User, 
  Send,
  Sparkles,
  BookmarkCheck,
  Bookmark
} from "lucide-react";
import { toast } from "react-toastify";

export const PostDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const { 
    user, 
    deletePost, 
    likePost, 
    hasUserLiked, 
    addComment, 
    getComments, 
    deleteComment,
    loginWithGoogle
  } = useBlog();

  const [post, setPost] = useState<BlogPost | null>(null);
  const [comments, setComments] = useState<PostComment[]>([]);
  const [commentInput, setCommentInput] = useState("");
  const [isLiked, setIsLiked] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [loadingComments, setLoadingComments] = useState(true);

  // Load post details and comments list in real-time
  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setLoadingComments(true);

    // 1. Real-time post document status subscription
    const postRef = doc(db, "posts", id);
    const unsubscribePost = onSnapshot(
      postRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const postData = { id: docSnap.id, ...docSnap.data() } as BlogPost;
          setPost(postData);

          // Retrieve dynamic user-like status
          if (user) {
            hasUserLiked(docSnap.id)
              .then((liked) => setIsLiked(liked))
              .catch((err) => console.error("Error evaluating reaction state:", err));
          }
        } else {
          toast.error("The post you are trying to view was not found.");
          navigate("/");
        }
        setLoading(false);
      },
      (error) => {
        console.error("Error in post subscription snapshot:", error);
        toast.error("Lost live connection to blog. Please reload.");
        setLoading(false);
      }
    );

    // 2. Real-time comments collection subscription (Newest First)
    const commentsCollRef = collection(db, "posts", id, "comments");
    const commentsQuery = query(commentsCollRef, orderBy("createdAt", "desc"));
    const unsubscribeComments = onSnapshot(
      commentsQuery,
      (snapshot) => {
        const commentsData = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
        })) as PostComment[];
        setComments(commentsData);
        setLoadingComments(false);
      },
      (error) => {
        console.error("Error in real-time comments stream:", error);
        setLoadingComments(false);
      }
    );

    return () => {
      unsubscribePost();
      unsubscribeComments();
    };
  }, [id, user, navigate]);

  // Load and check bookmark status
  useEffect(() => {
    if (user && id) {
      const bookmarksKey = `user_bookmarks_${user.uid}`;
      const bookmarks = JSON.parse(localStorage.getItem(bookmarksKey) || "[]");
      setIsBookmarked(bookmarks.includes(id));
    }
  }, [user, id]);

  const toggleBookmark = () => {
    if (!user) {
      toast.warning("Please sign in to bookmark articles.");
      return;
    }
    if (!id) return;
    const bookmarksKey = `user_bookmarks_${user.uid}`;
    let bookmarks = JSON.parse(localStorage.getItem(bookmarksKey) || "[]");
    if (bookmarks.includes(id)) {
      bookmarks = bookmarks.filter((bid: string) => bid !== id);
      setIsBookmarked(false);
      toast.info("Removed from your bookmarks.");
    } else {
      bookmarks.push(id);
      setIsBookmarked(true);
      toast.success("Added to your bookmarks!");
    }
    localStorage.setItem(bookmarksKey, JSON.stringify(bookmarks));
  };

  // Handle post reaction
  const handleLikeClick = async () => {
    if (!post) return;
    try {
      const likedStatus = await likePost(post.id);
      setIsLiked(likedStatus);
      
      // Update local count immediately for responsive UI
      setPost((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          likesCount: likedStatus ? prev.likesCount + 1 : prev.likesCount - 1
        };
      });
    } catch (error) {
      console.error("Like toggle failed:", error);
    }
  };

  // Create commentary
  const handleCreateComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim() || !post) return;

    setActionLoading(true);
    try {
      await addComment(post.id, commentInput.trim());
      setCommentInput("");
    } catch (error) {
      console.error("Failed to post comment:", error);
    } finally {
      setActionLoading(false);
    }
  };

  // Delete commentary
  const handleDeleteComment = async (commentId: string) => {
    if (!post) return;
    if (!window.confirm("Are you sure you want to delete this comment?")) return;

    try {
      await deleteComment(post.id, commentId);
    } catch (error) {
      console.error("Failed to remove comment:", error);
    }
  };

  // Delete entire post publication
  const handleDeletePost = async () => {
    if (!post) return;
    if (!window.confirm("CRITICAL: Are you absolutely sure you want to permanently delete this publication? This action is irreversible.")) {
      return;
    }

    try {
      await deletePost(post.id);
      navigate("/");
    } catch (error) {
      console.error("Failed to delete post:", error);
    }
  };

  // Nice date formatter
  const formatDate = (timestamp: any) => {
    if (!timestamp) return "Just now";
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric"
    });
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center text-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600 mb-4" />
        <p className="text-xs font-bold text-gray-400">Loading blog post details...</p>
      </div>
    );
  }

  if (!post) return null;

  const isMyPost = user && post.authorId === user.uid;
  const coverUrl = post.coverImage || `https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&q=80&w=1200`;
  const readingTime = Math.ceil((post.content?.length || 0) / 900) || 1;

  return (
    <PageTransition className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-6" id="post-detail-container">
      
      {/* Back button and Control Actions row */}
      <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-900 pb-4">
        <button
          onClick={() => navigate("/")}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-gray-900 dark:hover:text-white uppercase tracking-wider transition-colors"
          id="btn-detail-back"
        >
          <ArrowLeft size={15} />
          Back to Feed
        </button>

        {isMyPost && (
          <div className="flex gap-2">
            <Link
              to={`/edit/${post.id}`}
              className="inline-flex items-center gap-1 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 px-3.5 py-1.5 text-xs font-bold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors"
              title="Edit Post"
            >
              <Edit3 size={13} />
              Edit
            </Link>
            <button
              onClick={handleDeletePost}
              className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 dark:bg-red-950/20 px-3.5 py-1.5 text-xs font-bold text-red-650 hover:bg-red-100 dark:hover:bg-red-950/40 transition-colors focus:outline-none"
              title="Delete Article"
            >
              <Trash2 size={13} />
              Delete
            </button>
          </div>
        )}
      </div>

      <article className="overflow-hidden rounded-3xl border border-gray-150 dark:border-gray-900 bg-white dark:bg-gray-950 shadow-sm">
        
        {/* Cover image banner */}
        <div className="relative aspect-[21/9] w-full bg-gray-100 dark:bg-gray-900 overflow-hidden">
          <img
            src={coverUrl}
            alt={post.title}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&q=80&w=1200";
            }}
          />
          <div className="absolute top-4 left-4 bg-indigo-600 text-white font-extrabold uppercase tracking-wide text-[10px] px-3 py-1 rounded-lg">
            {post.category || "General"}
          </div>
        </div>

        {/* Inner Context Area */}
        <div className="p-6 sm:p-10 space-y-6">
          
          {/* Main Title heading */}
          <h1 className="font-sans text-2xl font-extrabold leading-tight text-gray-900 dark:text-white tracking-tight sm:text-4xl text-left">
            {post.title}
          </h1>

          {/* Description Excerpt Teaser (explicit user required!) */}
          {post.description && (
            <p className="text-base text-gray-500 dark:text-gray-400 border-l-2 border-indigo-505 dark:border-indigo-500 pl-4 italic text-left leading-relaxed">
              {post.description}
            </p>
          )}

          {/* Author info & timestamp widgets */}
          <div className="border-y border-gray-100 dark:border-gray-900 py-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              {post.authorPhoto ? (
                <img
                  src={post.authorPhoto}
                  alt={post.authorName}
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 rounded-full object-cover border border-gray-200 dark:border-gray-800"
                />
              ) : (
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 font-bold text-sm dark:bg-gray-900">
                  {post.authorName?.[0] || <User size={16} />}
                </div>
              )}
              <div className="text-left">
                <p className="text-xs font-bold text-gray-800 dark:text-gray-200">{post.authorName}</p>
                <p className="text-[10px] text-gray-400 dark:text-gray-500">Author & Content Creator</p>
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
              <div className="flex items-center gap-1">
                <Calendar size={13} />
                <span>{formatDate(post.createdAt)}</span>
              </div>
              <div className="h-1 w-1 bg-gray-300 dark:bg-gray-800 rounded-full" />
              <span>{readingTime} min read</span>
            </div>
          </div>

          {/* Core Post Body material */}
          <div className="prose prose-indigo max-w-none text-left text-sm text-gray-700 dark:text-gray-300 leading-relaxed font-sans whitespace-pre-wrap">
            {post.content}
          </div>

          {/* Tags cloud */}
          {post.tags && post.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-4">
              {post.tags.map((tag, i) => (
                <span
                  key={i}
                  className="rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-150 dark:border-gray-800 px-2.5 py-1 text-xs text-gray-600 dark:text-gray-400 font-medium font-mono"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* Core reactions panel bar */}
          <div className="border-t border-gray-100 dark:border-gray-900 pt-6 flex items-center justify-between">
            <button
              onClick={handleLikeClick}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition focus:outline-none ${
                isLiked 
                  ? "bg-red-50 dark:bg-red-950/20 border-red-200 text-red-650 scale-105" 
                  : "bg-white dark:bg-gray-950 border-gray-200 dark:border-gray-800 text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-900"
              }`}
            >
              <Heart size={15} className={isLiked ? "fill-red-500 text-red-500" : ""} />
              <span>{post.likesCount || 0} Likes</span>
            </button>

            <button
              onClick={toggleBookmark}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition focus:outline-none ${
                isBookmarked 
                  ? "bg-indigo-50 dark:bg-indigo-950/20 border-indigo-200 text-indigo-650 dark:text-indigo-450 scale-105" 
                  : "bg-white dark:bg-gray-950 border-gray-200 dark:border-gray-800 text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-900"
              }`}
            >
              <Bookmark size={15} className={isBookmarked ? "fill-indigo-500 text-indigo-500" : ""} />
              <span>{isBookmarked ? "Bookmarked" : "Bookmark"}</span>
            </button>
          </div>

          {/* Embedded Gemini Summary Helper */}
          <div className="pt-4">
            <AISummaryCard content={post.content} />
          </div>

        </div>
      </article>

      {/* Structured Comments Sections */}
      <section id="comments" className="rounded-3xl border border-gray-150 dark:border-gray-900 bg-white dark:bg-gray-950 p-6 shadow-sm sm:p-10 text-left">
        <h3 className="font-sans text-base sm:text-lg font-extrabold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
          <MessageSquare size={18} className="text-indigo-650 dark:text-indigo-400" />
          Comments Dialogue ({post.commentsCount || 0})
        </h3>

        {/* Comment Insertion form */}
        {user ? (
          <form onSubmit={handleCreateComment} className="mb-8 flex gap-3">
            <div className="flex-grow">
              <input
                type="text"
                required
                disabled={actionLoading}
                placeholder="Share your perspectives or post a supportive input..."
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                className="w-full rounded-2xl border border-gray-200 dark:border-gray-800 px-4 py-3 text-xs focus:border-indigo-500 focus:outline-none bg-gray-50/50 dark:bg-gray-900 transition-colors"
              />
            </div>
            <button
              type="submit"
              disabled={actionLoading || !commentInput.trim()}
              className="rounded-2xl bg-indigo-600 px-5 text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50 transition active:scale-95 flex items-center justify-center font-bold text-xs"
              title="Post Comment"
            >
              <Send size={14} />
            </button>
          </form>
        ) : (
          <div className="mb-8 rounded-2xl bg-indigo-50/20 dark:bg-indigo-950/10 border border-indigo-100 dark:border-indigo-900/40 p-4 text-center">
            <p className="text-xs font-semibold text-gray-750 dark:text-gray-300">Would you like to share your perspective on this essay?</p>
            <button
              onClick={loginWithGoogle}
              className="mt-2 text-xs font-extrabold text-indigo-655 dark:text-indigo-400 hover:underline flex items-center gap-1 mx-auto"
            >
              <Sparkles size={11} /> Connect Google Identity to Comment
            </button>
          </div>
        )}

        {/* Comments Feed list */}
        <div className="space-y-4">
          {loadingComments ? (
            <div className="flex flex-col items-center justify-center py-8 text-center space-y-2" id="comments-loader">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" />
              <p className="text-[11px] font-bold text-gray-400">Syncing live commentary list...</p>
            </div>
          ) : comments.length > 0 ? (
            comments.map((comment) => {
              const isMyComment = user && comment.authorId === user.uid;
              const canDelete = isMyComment || isMyPost;

              return (
                <div 
                  key={comment.id} 
                  className="flex gap-3 rounded-2xl border border-gray-100 dark:border-gray-900 bg-white dark:bg-gray-950 p-4 transition-colors hover:bg-gray-50/35 dark:hover:bg-gray-900/40 relative"
                >
                  {comment.authorPhoto ? (
                    <img
                      src={comment.authorPhoto}
                      alt={comment.authorName}
                      referrerPolicy="no-referrer"
                      className="h-8 w-8 rounded-full border border-gray-100 dark:border-gray-800 object-cover"
                    />
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-55 text-indigo-600 font-bold dark:bg-gray-900 text-xs">
                      {comment.authorName?.[0] || "U"}
                    </div>
                  )}

                  <div className="flex-1 text-left">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-gray-800 dark:text-gray-200">{comment.authorName}</span>
                      <span className="text-[10px] text-gray-400 dark:text-gray-500">{formatDate(comment.createdAt)}</span>
                    </div>
                    <p className="mt-1 text-xs text-gray-600 dark:text-gray-300 leading-normal">{comment.content}</p>
                  </div>

                  {canDelete && (
                    <button
                      onClick={() => handleDeleteComment(comment.id)}
                      className="absolute top-4 right-4 text-gray-400 hover:text-red-650 transition duration-150 p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-950/20 focus:outline-none"
                      title="Remove comment"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              );
            })
          ) : (
            <p className="text-xs text-gray-400 py-6 text-center">No comments written yet. Be the first to join the conversation!</p>
          )}
        </div>
      </section>

    </PageTransition>
  );
};
