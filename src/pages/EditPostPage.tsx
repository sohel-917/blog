import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useBlog } from "../context/BlogContext";
import { AIEssistant } from "../components/AIEssistant";
import { db, storage } from "../firebase";
import { doc, getDoc } from "firebase/firestore";
import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { 
  ArrowLeft, 
  Save, 
  Sparkles, 
  Image as ImageIcon, 
  Check, 
  Eye, 
  Edit3, 
  UploadCloud, 
  Trash2, 
  AlertCircle, 
  Calendar, 
  User, 
  Clock 
} from "lucide-react";
import { toast } from "react-toastify";

export const EditPostPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, createPost, updatePost } = useBlog();

  const isEditMode = !!id;

  // View mode tab control ("write" vs "preview")
  const [activeTab, setActiveTab] = useState<"write" | "preview">("write");

  // Form states
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("Tech");
  const [coverImage, setCoverImage] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  
  const [loading, setLoading] = useState(false);

  // Uploading states
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Field Validation errors state
  const [validationErrors, setValidationErrors] = useState<{
    title?: string;
    description?: string;
    content?: string;
  }>({});

  // Load article if in edit mode
  useEffect(() => {
    if (!user) {
      toast.warning("You must be logged in to access the writing dashboard.");
      navigate("/");
      return;
    }

    const loadPost = async () => {
      if (!isEditMode) return;
      setLoading(true);
      try {
        const docRef = doc(db, "posts", id);
        const snapshot = await getDoc(docRef);
        if (snapshot.exists()) {
          const postData = snapshot.data();
          
          // Verify ownership
          if (postData.authorId !== user.uid) {
            toast.error("You are not authorized to edit this article.");
            navigate("/");
            return;
          }

          setTitle(postData.title || "");
          setDescription(postData.description || "");
          setContent(postData.content || "");
          setCategory(postData.category || "Tech");
          setCoverImage(postData.coverImage || "");
          setTagsInput((postData.tags || []).join(", "));
        } else {
          toast.error("Blog post not found.");
          navigate("/");
        }
      } catch (error) {
        console.error("Error loading post to edit:", error);
        toast.error("Failed to load post data.");
      } finally {
        setLoading(false);
      }
    };

    loadPost();
  }, [id, user, isEditMode, navigate]);

  // Handler for AI assistant suggestions
  const handleApplyTagsAndCategory = (newCategory: string, tagsList: string[]) => {
    setCategory(newCategory);
    setTagsInput((prev) => {
      const existing = prev ? prev.split(",").map(t => t.trim()).filter(Boolean) : [];
      const combined = Array.from(new Set([...existing, ...tagsList]));
      return combined.join(", ");
    });
    toast.success(`Applied AI recommendation: Category "${newCategory}"`);
  };

  const handleApplyDraft = (draftText: string) => {
    setContent((prev) => {
      if (prev.trim()) {
        return `${prev}\n\n---\n\n## Generated Draft Outline\n\n${draftText}`;
      }
      return draftText;
    });
    toast.success("Injected AI generated outline draft!");
  };

  // Perform form level validation
  const validateForm = (): boolean => {
    const errors: typeof validationErrors = {};
    let isValid = true;

    if (!title.trim()) {
      errors.title = "Article Title is strictly required.";
      isValid = false;
    } else if (title.trim().length < 5) {
      errors.title = "Title must be at least 5 characters long.";
      isValid = false;
    }

    if (!description.trim()) {
      errors.description = "Brief narrative description is required for feeds.";
      isValid = false;
    } else if (description.trim().length < 10) {
      errors.description = "Description must carry at least 10 characters.";
      isValid = false;
    }

    if (!content.trim()) {
      errors.content = "Article content is required.";
      isValid = false;
    } else if (content.trim().length < 20) {
      errors.content = "Content must contain at least 20 character elements.";
      isValid = false;
    }

    setValidationErrors(errors);
    return isValid;
  };

  // Image upload logic
  const handleFileUpload = (file: File) => {
    if (!user) {
      toast.error("Please sign in to upload files.");
      return;
    }

    if (!file.type.startsWith("image/")) {
      toast.error("Only image format files are accepted.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("File size exceeds 10MB limit.");
      return;
    }

    const fileRef = ref(storage, `blogs/${user.uid}/covers/${Date.now()}_${file.name}`);
    const uploadTask = uploadBytesResumable(fileRef, file);

    setUploadProgress(0);

    uploadTask.on(
      "state_changed",
      (snapshot) => {
        const progress = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
        setUploadProgress(progress);
      },
      (error) => {
        console.error("Firebase Storage Upload Error:", error);
        setUploadProgress(null);
        toast.error(`File upload failed: Ensure credentials are correct.`);
      },
      async () => {
        try {
          const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
          setCoverImage(downloadUrl);
          setUploadProgress(null);
          toast.success("Cover image uploaded securely to cloud storage!");
        } catch (downloadErr) {
          console.error("Retrieving download url failed:", downloadErr);
          setUploadProgress(null);
        }
      }
    );
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileUpload(e.target.files[0]);
    }
  };

  const handleRemoveCover = () => {
    setCoverImage("");
    toast.info("Removed cover image association.");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast.error("Please review validation errors in red before publishing.");
      return;
    }

    const tagsArray = tagsInput
      .split(",")
      .map((tag) => tag.trim().toLowerCase())
      .filter((tag) => tag.length > 0);

    setLoading(true);
    try {
      if (isEditMode && id) {
        await updatePost(id, {
          title,
          description,
          content,
          category,
          coverImage,
          tags: tagsArray
        });
        navigate(`/posts/${id}`);
      } else {
        const newPostId = await createPost(title, content, category, tagsArray, coverImage, description);
        if (newPostId) {
          navigate(`/posts/${newPostId}`);
        } else {
          navigate("/");
        }
      }
    } catch (err) {
      console.error("Failed to submit blog post:", err);
    } finally {
      setLoading(false);
    }
  };

  // Safe estimate for read minutes
  const readingTime = Math.ceil((content?.length || 0) / 900) || 1;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6" id="edit-post-container">
      
      {/* Dynamic Navigation & Tabs Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-gray-100 dark:border-gray-900 pb-5">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors uppercase tracking-wider"
            id="btn-edit-back"
          >
            <ArrowLeft size={15} />
            Go Back
          </button>
          
          <h1 className="font-sans text-xl font-bold text-gray-900 dark:text-white tracking-tight">
            {isEditMode ? "Modify Publication" : "New Core Briefing"}
          </h1>
        </div>

        {/* View Mode Tabs Controls */}
        <div className="inline-flex rounded-xl bg-gray-100 dark:bg-gray-900 p-1 self-start" id="edit-post-tabs">
          <button
            onClick={() => setActiveTab("write")}
            className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-all ${
              activeTab === "write"
                ? "bg-white dark:bg-gray-850 text-indigo-600 dark:text-indigo-400 shadow-sm"
                : "text-gray-500 hover:text-gray-900 dark:hover:text-gray-300"
            }`}
          >
            <Edit3 size={14} />
            Write & Edit
          </button>
          <button
            onClick={() => setActiveTab("preview")}
            className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-all ${
              activeTab === "preview"
                ? "bg-white dark:bg-gray-850 text-indigo-600 dark:text-indigo-400 shadow-sm"
                : "text-gray-500 hover:text-gray-900 dark:hover:text-gray-300"
            }`}
          >
            <Eye size={14} />
            Live Preview
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex h-[40vh] flex-col items-center justify-center text-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600 mb-4" />
          <p className="text-xs font-bold text-gray-400">Loading publication details...</p>
        </div>
      ) : activeTab === "write" ? (
        
        /* ---------------- WRITE / EDIT TAB VIEW ---------------- */
        <div className="grid gap-8 lg:grid-cols-3">
          
          {/* Main Writing Board Form */}
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-2xl border border-gray-150 dark:border-gray-900 bg-white dark:bg-gray-950 p-6 shadow-sm">
              <form onSubmit={handleSubmit} className="space-y-6">
                
                {/* Title Segment */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest">
                      Article Title *
                    </label>
                    <span className="text-[10px] text-gray-400">{title.length} chars</span>
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Designing Secure Cloud Systems with Zero-Trust Parameters"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (validationErrors.title) {
                        setValidationErrors(prev => ({ ...prev, title: undefined }));
                      }
                    }}
                    className={`w-full rounded-xl border px-4 py-3 text-sm focus:border-indigo-500 focus:outline-none dark:bg-gray-900 dark:border-gray-800 transition-colors ${
                      validationErrors.title ? "border-red-500 bg-red-50/10" : "border-gray-200"
                    }`}
                  />
                  {validationErrors.title && (
                    <p className="mt-1 text-xs text-red-500 font-medium flex items-center gap-1">
                      <AlertCircle size={12} /> {validationErrors.title}
                    </p>
                  )}
                </div>

                {/* Description Segment (User requested field!) */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest">
                      Teaser / Excerpt Description *
                    </label>
                    <span className="text-[10px] text-gray-400">{description.length} chars</span>
                  </div>
                  <textarea
                    rows={2}
                    required
                    placeholder="Provide a concise 1-2 sentence preview description that appears on feeds..."
                    value={description}
                    onChange={(e) => {
                      setDescription(e.target.value);
                      if (validationErrors.description) {
                        setValidationErrors(prev => ({ ...prev, description: undefined }));
                      }
                    }}
                    className={`w-full rounded-xl border px-4 py-3 text-sm focus:border-indigo-500 focus:outline-none dark:bg-gray-900 dark:border-gray-800 transition-colors leading-relaxed ${
                      validationErrors.description ? "border-red-500 bg-red-50/10" : "border-gray-200"
                    }`}
                  />
                  {validationErrors.description && (
                    <p className="mt-1 text-xs text-red-500 font-medium flex items-center gap-1">
                      <AlertCircle size={12} /> {validationErrors.description}
                    </p>
                  )}
                </div>

                {/* Sub Metadata Row */}
                <div className="grid gap-6 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-1.5">
                      Subject Category *
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-4 py-3 text-sm focus:border-indigo-500 focus:outline-none transition-colors"
                    >
                      <option value="Tech">Tech</option>
                      <option value="Lifestyle">Lifestyle</option>
                      <option value="Career">Career</option>
                      <option value="Health">Health</option>
                      <option value="Travel">Travel</option>
                      <option value="Food">Food</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-1.5">
                      Tags (Comma Separated)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. cloud, database, webdev"
                      value={tagsInput}
                      onChange={(e) => setTagsInput(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 dark:border-gray-800 dark:bg-gray-900 px-4 py-3 text-sm focus:border-indigo-500 focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                {/* Firebase Storage Image Upload Zone & Manual URL Input */}
                <div className="space-y-4">
                  <span className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest">
                    Post Cover Image
                  </span>

                  <div className="grid gap-6 md:grid-cols-2">
                    
                    {/* File Upload Zone */}
                    <div
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      className={`relative flex flex-col items-center justify-center rounded-xl p-6 border-2 border-dashed transition-all cursor-pointer ${
                        isDragging
                          ? "border-indigo-600 bg-indigo-50/20"
                          : "border-gray-300 dark:border-gray-800 hover:border-indigo-400 bg-gray-50/50 dark:bg-gray-900/40"
                      }`}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        accept="image/*"
                        className="hidden"
                      />
                      <UploadCloud size={28} className="text-indigo-500 dark:text-indigo-400 mb-2" />
                      <p className="text-xs font-bold text-gray-700 dark:text-gray-300">Drag & Drop Image Here</p>
                      <p className="text-[10px] text-gray-400 mt-1">or click to browse local computer (Max 10MB)</p>
                      
                      {uploadProgress !== null && (
                        <div className="absolute inset-0 bg-white/90 dark:bg-gray-950/90 flex flex-col items-center justify-center p-4 rounded-xl animate-fadeIn">
                          <Clock size={18} className="animate-pulse text-indigo-600" />
                          <p className="text-xs font-bold mt-1 text-gray-800 dark:text-gray-100">Uploading Cover...</p>
                          <div className="w-full bg-gray-200 dark:bg-gray-800 rounded-full h-1.5 mt-2 max-w-[150px]">
                            <div 
                              className="bg-indigo-600 h-1.5 rounded-full transition-all duration-300" 
                              style={{ width: `${uploadProgress}%` }}
                            />
                          </div>
                          <span className="text-[10px] font-bold text-indigo-600 mt-1">{uploadProgress}%</span>
                        </div>
                      )}
                    </div>

                    {/* Image Preview & URL Control */}
                    <div className="flex flex-col justify-between">
                      <div className="space-y-3">
                        <label className="block text-[11px] font-semibold text-gray-400">
                          Alternatively, enter custom image URL
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
                            <ImageIcon size={14} />
                          </div>
                          <input
                            type="url"
                            placeholder="https://images.unsplash.com/photo-..."
                            value={coverImage}
                            onChange={(e) => setCoverImage(e.target.value)}
                            className="w-full rounded-xl border border-gray-200 dark:border-gray-800 dark:bg-gray-900 pl-9 pr-4 py-2.5 text-xs focus:border-indigo-500 focus:outline-none transition-colors"
                          />
                        </div>

                        {coverImage && (
                          <div className="relative group aspect-[16/9] w-full rounded-xl overflow-hidden bg-gray-100 border border-gray-150 dark:border-gray-900 animate-fadeIn">
                            <img
                              src={coverImage}
                              alt="Cover Preview"
                              className="h-full w-full object-cover"
                            />
                            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all duration-200">
                              <button
                                type="button"
                                onClick={handleRemoveCover}
                                className="bg-red-650 hover:bg-red-700 text-white rounded-lg p-2 flex items-center gap-1 text-[10px] font-bold shadow-md transform scale-90 group-hover:scale-100 transition-all"
                              >
                                <Trash2 size={13} />
                                Remove cover
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                  </div>
                </div>

                {/* Article Content Area */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest">
                      Article Body *
                    </label>
                    <span className="text-[10px] text-gray-400">{content.length} characters</span>
                  </div>
                  <textarea
                    required
                    rows={12}
                    placeholder="Articulate your knowledge, experiences, or stories here. Rich formatting can be outline structured..."
                    value={content}
                    onChange={(e) => {
                      setContent(e.target.value);
                      if (validationErrors.content) {
                        setValidationErrors(prev => ({ ...prev, content: undefined }));
                      }
                    }}
                    className={`w-full rounded-xl border p-4 text-sm font-sans focus:border-indigo-500 focus:outline-none dark:bg-gray-900 dark:border-gray-800 transition-colors leading-relaxed ${
                      validationErrors.content ? "border-red-500 bg-red-50/10" : "border-gray-200"
                    }`}
                  />
                  {validationErrors.content && (
                    <p className="mt-1 text-xs text-red-500 font-medium flex items-center gap-1">
                      <AlertCircle size={12} /> {validationErrors.content}
                    </p>
                  )}
                </div>

                {/* Form Buttons footer */}
                <div className="flex gap-3 justify-end border-t border-gray-55 dark:border-gray-900 pt-5">
                  <button
                    type="button"
                    onClick={() => navigate("/")}
                    className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 px-5 py-2.5 text-xs font-bold text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:hover:text-white transition-colors"
                  >
                    Cancel Draft
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow hover:bg-indigo-700 disabled:opacity-50 transition-all active:scale-95"
                  >
                    <Save size={14} />
                    {isEditMode ? "Save Updates" : "Publish Article"}
                  </button>
                </div>

              </form>
            </div>
          </div>

          {/* Gemini AI Side Widget */}
          <div className="lg:col-span-1">
            <div className="sticky top-24 space-y-6">
              
              {/* Validation Status Card */}
              <div className="bg-white dark:bg-gray-950 p-5 rounded-2xl border border-gray-150 dark:border-gray-900 space-y-3 shadow-sm text-left">
                <span className="text-[10px] uppercase font-bold tracking-widest text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                  <Check size={12} /> Checklist Quality Meter
                </span>
                <div className="space-y-2 pt-1 text-xs text-gray-500">
                  <p className="flex items-center gap-1.5">
                    {title.trim().length >= 5 ? (
                      <Check size={14} className="text-green-500 shrink-0" />
                    ) : (
                      <span className="h-1.5 w-1.5 bg-gray-300 rounded-full ml-1.5 mr-2 shrink-0" />
                    )}
                    <span>Title length: {title.trim().length}/5 chars</span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    {description.trim().length >= 10 ? (
                      <Check size={14} className="text-green-500 shrink-0" />
                    ) : (
                      <span className="h-1.5 w-1.5 bg-gray-300 rounded-full ml-1.5 mr-2 shrink-0" />
                    )}
                    <span>Description length: {description.trim().length}/10 chars</span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    {content.trim().length >= 20 ? (
                      <Check size={14} className="text-green-500 shrink-0" />
                    ) : (
                      <span className="h-1.5 w-1.5 bg-gray-300 rounded-full ml-1.5 mr-2 shrink-0" />
                    )}
                    <span>Content length: {content.trim().length}/20 chars</span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    {coverImage ? (
                      <Check size={14} className="text-green-500 shrink-0" />
                    ) : (
                      <span className="h-1.5 w-1.5 bg-yellow-500 rounded-full ml-1.5 mr-2 shrink-0" />
                    )}
                    <span>{coverImage ? "Cover Image loaded" : "No cover image loaded (optional)"}</span>
                  </p>
                </div>
              </div>

              <AIEssistant
                title={title}
                content={content}
                onApplyTagsAndCategory={handleApplyTagsAndCategory}
                onApplyDraft={handleApplyDraft}
              />
            </div>
          </div>

        </div>
      ) : (
        
        /* ---------------- DYNAMIC RICH LIVE PREVIEW TAB VIEW ---------------- */
        <div className="mx-auto max-w-4xl space-y-6 text-left animate-fadeIn" id="blog-live-preview">
          
          {/* Advice alert banner */}
          <div className="bg-yellow-50/50 dark:bg-yellow-950/20 border border-yellow-100 dark:border-yellow-900/40 p-4 rounded-xl text-yellow-800 dark:text-yellow-300 text-xs flex gap-2">
            <AlertCircle size={15} className="shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Rich Layout Live Preview</p>
              <p className="mt-0.5 text-gray-500 dark:text-gray-400">
                This shows exactly how the publication compiles for platform audiences before saving. Likes, shares, and commentary widgets are inactive in preview mode.
              </p>
            </div>
          </div>

          <article className="overflow-hidden rounded-3xl border border-gray-150 dark:border-gray-900 bg-white dark:bg-gray-950 shadow-sm">
            
            {/* Cover photo preview */}
            <div className="relative aspect-[21/9] w-full bg-gray-100 dark:bg-gray-900 overflow-hidden">
              <img
                src={coverImage || "https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&q=80&w=1200"}
                alt={title || "Blog Preview"}
                className="h-full w-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&q=80&w=1200";
                }}
              />
              <div className="absolute top-4 left-4 bg-indigo-600 text-white font-extrabold uppercase tracking-wide text-[10px] px-3 py-1 rounded-lg">
                {category}
              </div>
            </div>

            {/* Core Matter Area */}
            <div className="p-6 sm:p-10 space-y-6">
              
              {/* Main Title heading preview */}
              <h1 className="font-sans text-2xl font-extrabold leading-tight text-gray-900 dark:text-white tracking-tight sm:text-4xl">
                {title || "Untitled Article Title Placeholder"}
              </h1>

              {/* Description preview */}
              <p className="text-base text-gray-500 dark:text-gray-400 border-l-2 border-indigo-500 pl-4 italic leading-relaxed">
                {description || "No excerpt or narrative teaser description provided yet."}
              </p>

              {/* Author & platform tags preview panel */}
              <div className="border-y border-gray-50 dark:border-gray-900 py-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || "User Avatar"}
                      className="h-9 w-9 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 font-extrabold text-sm">
                      {user.displayName?.[0] || "U"}
                    </div>
                  )}
                  <div>
                    <h5 className="text-xs font-bold text-gray-800 dark:text-gray-200">{user.displayName}</h5>
                    <p className="text-[10px] text-gray-450 dark:text-gray-500">Author profile preview</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-xs text-gray-400">
                  <div className="flex items-center gap-1">
                    <Calendar size={13} />
                    <span>Just now</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock size={13} />
                    <span>{readingTime} min read</span>
                  </div>
                </div>
              </div>

              {/* Body narrative content preview */}
              <div className="prose prose-indigo max-w-none text-sm text-gray-700 dark:text-gray-300 leading-relaxed font-sans whitespace-pre-wrap">
                {content || "Use the editor tab to fill this briefing with your deep narrative or findings."}
              </div>

              {/* Tags panel preview */}
              {tagsInput.trim() && (
                <div className="flex flex-wrap gap-1.5 pt-4">
                  {tagsInput
                    .split(",")
                    .map((t) => t.trim().toLowerCase())
                    .filter(Boolean)
                    .map((tag, i) => (
                      <span
                        key={i}
                        className="rounded-lg bg-gray-55 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 px-2.5 py-1 text-xs text-gray-600 dark:text-gray-400 font-medium"
                      >
                        #{tag}
                      </span>
                    ))
                  }
                </div>
              )}

            </div>
          </article>

          {/* Quick Submit back controls inside preview */}
          <div className="flex justify-between items-center bg-gray-50 dark:bg-gray-900/50 p-4 rounded-xl border border-gray-150 dark:border-gray-900">
            <button
              onClick={() => setActiveTab("write")}
              className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 px-4 py-2 text-xs font-bold text-gray-600 dark:text-gray-400 hover:text-indigo-650"
            >
              ← Back to Editor
            </button>
            
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow hover:bg-indigo-700 disabled:opacity-50 transition-all active:scale-95"
            >
              <Save size={14} />
              {isEditMode ? "Publish updates" : "Commit & Publish Post"}
            </button>
          </div>

        </div>
      )}

    </div>
  );
};
