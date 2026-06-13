import React from "react";
import { Link } from "react-router-dom";
import { BlogPost } from "../types";
import { Heart, MessageSquare, Tag, Calendar, User, ArrowRight } from "lucide-react";
import { motion } from "motion/react";

interface PostCardProps {
  post: BlogPost;
  isLikedByMe?: boolean;
  onLikeToggle?: () => void;
}

export const PostCard: React.FC<PostCardProps> = ({ post, isLikedByMe = false, onLikeToggle }) => {
  // Gracefully calculate reading time
  const readingTime = Math.ceil((post.content?.length || 0) / 900) || 1;

  // Format date nicely
  const formatDate = (timestamp: any) => {
    if (!timestamp) return "Just now";
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  };

  // Strip Markdown / HTML tags for snippet
  const stripMarkdown = (text: string) => {
    if (!text) return "";
    return text
      .replace(/[#*`_\[\]()\-]/g, "") // simple regex removal of typical MD symbols
      .substring(0, 140) + (text.length > 140 ? "..." : "");
  };

  // High quality preset image if none provided
  const coverUrl = post.coverImage || `https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&q=80&w=800`;

  return (
    <motion.article 
      whileHover={{ 
        y: -6, 
        boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.05), 0 10px 10px -5px rgba(0, 0, 0, 0.03)"
      }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-gray-150 dark:border-gray-900 bg-white dark:bg-gray-950 text-left"
    >
      
      {/* Cover Image Wrapper */}
      <Link to={`/posts/${post.id}`} className="relative block aspect-[16/9] overflow-hidden bg-gray-100 dark:bg-gray-900">
        <img
          src={coverUrl}
          alt={post.title}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          onError={(e) => {
            // Fallback inside error condition
            (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&q=80&w=800";
          }}
        />
        <div className="absolute top-3 left-3 bg-white/95 dark:bg-gray-950/95 backdrop-blur-md px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider text-indigo-650 dark:text-indigo-400 shadow-sm border border-white dark:border-gray-900">
          {post.category || "General"}
        </div>
        <div className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-md text-[10px] font-semibold text-white">
          {readingTime} min read
        </div>
      </Link>

      {/* Main post material */}
      <div className="flex flex-1 flex-col p-5">
        
        {/* Author metadata panel */}
        <div className="mb-3 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
          <div className="flex items-center gap-1.5 font-medium text-gray-600 dark:text-gray-300">
            {post.authorPhoto ? (
              <img
                src={post.authorPhoto}
                alt={post.authorName}
                referrerPolicy="no-referrer"
                className="h-5 w-5 rounded-full object-cover border border-gray-100 dark:border-gray-800"
              />
            ) : (
              <User size={12} className="text-indigo-500 dark:text-indigo-400" />
            )}
            <span className="line-clamp-1 max-w-[120px]">{post.authorName}</span>
          </div>
          <div className="flex items-center gap-1 text-gray-400 dark:text-gray-500">
            <Calendar size={12} />
            <span>{formatDate(post.createdAt)}</span>
          </div>
        </div>

        {/* Title */}
        <h3 className="mb-2 text-lg font-bold leading-snug text-gray-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors duration-200">
          <Link to={`/posts/${post.id}`} className="line-clamp-2">
            {post.title}
          </Link>
        </h3>

        {/* Short Text Snippet */}
        <p className="mb-4 text-xs sm:text-sm leading-relaxed text-gray-500 dark:text-gray-400 flex-1 line-clamp-3">
          {post.description ? post.description : stripMarkdown(post.content)}
        </p>

        {/* Footer Actions / Bottom Stats Row */}
        <div className="flex items-center justify-between border-t border-gray-50 dark:border-gray-900 pt-4 mt-auto">
          <div className="flex items-center gap-4 text-gray-500">
            
            {/* Liking metric */}
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (onLikeToggle) onLikeToggle();
              }}
              className={`flex items-center gap-1 text-xs font-semibold transition-all hover:scale-110 focus:outline-none ${
                isLikedByMe ? "text-red-500 scale-105" : "text-gray-400 dark:text-gray-500 hover:text-red-500"
              }`}
              title={isLikedByMe ? "Unlike Post" : "Like Post"}
            >
              <Heart size={14} className={isLikedByMe ? "fill-red-500 text-red-500" : ""} />
              <span>{post.likesCount || 0}</span>
            </button>

            {/* Comments metric */}
            <Link
              to={`/posts/${post.id}#comments`}
              className="flex items-center gap-1 text-xs font-semibold text-gray-400 dark:text-gray-500 hover:text-indigo-500 dark:hover:text-indigo-400 transition-colors"
              title="Post Comments"
            >
              <MessageSquare size={14} />
              <span>{post.commentsCount || 0}</span>
            </Link>
          </div>

          {/* Read anchor link */}
          <Link
            to={`/posts/${post.id}`}
            className="inline-flex items-center gap-1 text-xs font-bold text-indigo-650 dark:text-indigo-400 hover:text-indigo-805 dark:hover:text-indigo-305 transition-colors group/link"
          >
            Read Article
            <ArrowRight size={12} className="transform transition-transform group-hover/link:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </motion.article>
  );
};
