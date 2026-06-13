import React, { useState } from "react";
import axios from "axios";
import { Sparkles, BrainCircuit, Loader2, ArrowRight, BookOpen, AlertCircle } from "lucide-react";
import { toast } from "react-toastify";

interface AIEssistantProps {
  title: string;
  content: string;
  onApplyTagsAndCategory: (category: string, tags: string[]) => void;
  onApplyDraft: (draft: string) => void;
}

export const AIEssistant: React.FC<AIEssistantProps> = ({ 
  title, 
  content, 
  onApplyTagsAndCategory, 
  onApplyDraft 
}) => {
  const [loadingTags, setLoadingTags] = useState(false);
  const [loadingCompose, setLoadingCompose] = useState(false);
  
  // Tag recommendations state
  const [recommendedCategory, setRecommendedCategory] = useState<string | null>(null);
  const [recommendedTags, setRecommendedTags] = useState<string[]>([]);
  
  // Compose co-writer state
  const [prompt, setPrompt] = useState("");
  const [keywords, setKeywords] = useState("");
  const [draftResult, setDraftResult] = useState<string | null>(null);

  const handleRecommendTags = async () => {
    if (!content || content.length < 50) {
      toast.warning("Please type at least 50 characters in the text editor first so Gemini has enough context.");
      return;
    }

    setLoadingTags(true);
    try {
      const response = await axios.post("/api/ai/tags", { title, content });
      const { category, tags } = response.data;
      setRecommendedCategory(category || "General");
      setRecommendedTags(tags || []);
      toast.success("AI Tag & Category options generated!");
    } catch (error: any) {
      console.error("AI recommendation failed:", error);
      const msg = error.response?.data?.error || error.message || "Failed to process tag analytics.";
      toast.error(`Tagging assistant: ${msg}`);
    } finally {
      setLoadingTags(false);
    }
  };

  const handleComposeDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) {
      toast.warning("Please enter a high-level concept or sentence.");
      return;
    }

    setLoadingCompose(true);
    try {
      const response = await axios.post("/api/ai/compose", { prompt, keywords });
      if (response.data && response.data.draft) {
        setDraftResult(response.data.draft);
        toast.success("Co-writer draft created!");
      }
    } catch (error: any) {
      console.error("AI Compose failed:", error);
      const msg = error.response?.data?.error || error.message || "Compose assistance failed.";
      toast.error(`Co-writer assistant: ${msg}`);
    } finally {
      setLoadingCompose(false);
    }
  };

  const applySuggestions = () => {
    if (recommendedCategory) {
      onApplyTagsAndCategory(recommendedCategory, recommendedTags);
      setRecommendedCategory(null);
      setRecommendedTags([]);
      toast.info("Applied category and tags into the editor form!");
    }
  };

  const applyDraft = () => {
    if (draftResult) {
      onApplyDraft(draftResult);
      setDraftResult(null);
      setPrompt("");
      setKeywords("");
      toast.info("Injected AI outline and draft intro into the content text area!");
    }
  };

  return (
    <div className="space-y-6">
      
      {/* 1. Categorization & Tagging panel */}
      <div className="rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <BrainCircuit size={18} className="text-indigo-600" />
          <h3 className="font-sans text-sm font-bold text-gray-900">Auto Tag & Categorize</h3>
        </div>

        <p className="text-xs text-gray-500 mb-4 leading-normal">
          Let Gemini read your current draft context and suggest optimal tags and categories dynamically.
        </p>

        {recommendedCategory ? (
          <div className="rounded-xl bg-indigo-50/50 border border-indigo-100 p-4 space-y-3">
            <div>
              <span className="text-[10px] uppercase font-bold text-gray-400">Recommended Category</span>
              <p className="text-sm font-semibold text-gray-800">{recommendedCategory}</p>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-gray-400">Recommended Tags</span>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {recommendedTags.map((tag, i) => (
                  <span key={i} className="rounded-md bg-white border border-gray-100 px-2 py-0.5 text-xs text-gray-600">
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
            
            <button
              onClick={applySuggestions}
              className="w-full rounded-xl bg-indigo-600 py-2 px-4 text-center text-xs font-bold text-white shadow-sm hover:bg-indigo-700 transition"
            >
              Apply Suggestions to Post
            </button>
          </div>
        ) : (
          <button
            onClick={handleRecommendTags}
            disabled={loadingTags}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-indigo-200 text-indigo-700 py-2.5 px-4 text-xs font-bold hover:bg-indigo-50 disabled:opacity-50 transition"
          >
            {loadingTags ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                Reading current text...
              </>
            ) : (
              <>
                <Sparkles size={14} />
                Analyze Draft Elements
              </>
            )}
          </button>
        )}
      </div>

      {/* 2. Co-Writing assistant */}
      <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <BookOpen size={18} className="text-indigo-600" />
          <h3 className="font-sans text-sm font-bold text-gray-900">Co-Writer / Topic Helper</h3>
        </div>

        <p className="text-xs text-gray-500 mb-4 leading-normal">
          Facing writer&apos;s block? Enter your high-level concept to get a clean structured outline and inspiring introductory thoughts.
        </p>

        <form onSubmit={handleComposeDraft} className="space-y-3">
          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Concept or Prompt</label>
            <input
              type="text"
              placeholder="e.g., A review of next-gen smart glasses in 2026"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Keywords (optional)</label>
            <input
              type="text"
              placeholder="e.g., gadgets, computing, smart tech, reviews"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loadingCompose}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-gray-950 py-2 px-4 text-xs font-bold text-white hover:bg-indigo-600 disabled:opacity-50 transition"
          >
            {loadingCompose ? (
              <>
                <Loader2 size={13} className="animate-spin" />
                Composing outline...
              </>
            ) : (
              <>
                <Sparkles size={13} />
                Help Me Write
              </>
            )}
          </button>
        </form>

        {draftResult && (
          <div className="mt-4 rounded-xl border border-gray-100 bg-gray-50 p-4 space-y-3">
            <span className="text-[9px] uppercase font-bold text-gray-400 flex items-center gap-1">
              <AlertCircle size={10} /> Copilot suggestion
            </span>
            <div className="max-h-[160px] overflow-y-auto text-xs text-gray-600 border border-gray-200 rounded-lg p-2.5 bg-white whitespace-pre-wrap font-mono leading-relaxed">
              {draftResult}
            </div>
            
            <button
              onClick={applyDraft}
              className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-1.5 px-3 text-center text-xs font-bold text-white shadow-sm hover:bg-indigo-700 transition"
            >
              Inject Outline to Content Editor
              <ArrowRight size={13} />
            </button>
          </div>
        )}
      </div>

    </div>
  );
};
