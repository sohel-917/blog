import React, { useState } from "react";
import axios from "axios";
import { Sparkles, BrainCircuit, Play, Loader2, Copy, Check } from "lucide-react";
import { toast } from "react-toastify";

interface AISummaryCardProps {
  content: string;
}

export const AISummaryCard: React.FC<AISummaryCardProps> = ({ content }) => {
  const [summary, setSummary] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleGenerateSummary = async () => {
    if (!content || content.length < 50) {
      toast.warning("The article contains too little text to generate an AI summary.");
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post("/api/ai/summarize", { content });
      if (response.data && response.data.summary) {
        setSummary(response.data.summary);
        toast.success("AI smart summary generated!");
      } else {
        throw new Error("No summary text in response");
      }
    } catch (error: any) {
      console.error("AI summarization failed:", error);
      const msg = error.response?.data?.error || error.message || "An unknown error occurred.";
      toast.error(`Summarizer Error: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    if (!summary) return;
    navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.info("Summary copied to clipboard!");
  };

  return (
    <div className="rounded-2xl border border-indigo-100 bg-indigo-50/30 p-5 mt-6 shadow-sm shadow-indigo-100/20">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow">
            <BrainCircuit size={16} />
          </div>
          <div>
            <h4 className="text-sm font-bold text-gray-900">Gemini Key Takeaways</h4>
            <p className="text-[10px] text-gray-500 font-mono">POWERED BY GEMINI 3.5 FLASH</p>
          </div>
        </div>

        {!summary && (
          <button
            onClick={handleGenerateSummary}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50 transition-all duration-200"
          >
            {loading ? (
              <>
                <Loader2 size={13} className="animate-spin" />
                Synthesizing...
              </>
            ) : (
              <>
                <Sparkles size={13} />
                Summarize
              </>
            )}
          </button>
        )}
      </div>

      {summary && (
        <div className="mt-4 rounded-xl border border-indigo-50 bg-white p-4 shadow-sm relative">
          <button
            onClick={copyToClipboard}
            className="absolute top-3 right-3 text-gray-400 hover:text-indigo-600 transition-colors"
            title="Copy summary"
          >
            {copied ? <Check size={14} className="text-green-600" /> : <Copy size={14} />}
          </button>
          
          <div className="prose prose-indigo max-w-none text-xs text-gray-600 leading-relaxed whitespace-pre-line pr-6">
            {summary}
          </div>

          <div className="mt-4 flex justify-between items-center text-[10px] text-gray-400 border-t border-gray-50 pt-3">
            <span>Dynamic AI distillation</span>
            <button
              onClick={handleGenerateSummary}
              disabled={loading}
              className="font-bold text-indigo-600 hover:text-indigo-800 disabled:opacity-50 flex items-center gap-1"
            >
              {loading && <Loader2 size={10} className="animate-spin" />}
              Re-generate Summary
            </button>
          </div>
        </div>
      )}

      {!summary && !loading && (
        <p className="mt-3 text-xs text-gray-500 leading-normal">
          Running short on time? Let our Gemini co-pilot digest this article into condensed, structured takeaways instantly.
        </p>
      )}

      {loading && !summary && (
        <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-indigo-200 bg-white/50 p-6 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-indigo-600 mb-2" />
          <p className="text-xs font-medium text-gray-600">Reconstructing syntax and analyzing context...</p>
          <p className="text-[10px] text-gray-400 mt-1">Calling server-side model nodes</p>
        </div>
      )}
    </div>
  );
};
