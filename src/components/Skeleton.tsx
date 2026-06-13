import React from "react";

interface SkeletonProps {
  className?: string;
  variant?: "text" | "circular" | "rectangular" | "card" | "detail" | "profile";
  lines?: number;
  count?: number;
}

export const Skeleton: React.FC<SkeletonProps> = ({ 
  className = "", 
  variant = "rectangular", 
  lines = 3,
  count = 1
}) => {
  const baseClass = "animate-pulse bg-gray-200 dark:bg-gray-800 rounded-xl";

  const renderSingle = (index: number) => {
    switch (variant) {
      case "text":
        return (
          <div key={index} className="space-y-2 w-full">
            {Array.from({ length: lines }).map((_, i) => {
              // Vary the line widths for a highly realistic paragraph look
              const widths = ["w-full", "w-11/12", "w-10/12", "w-5/6", "w-4/5", "w-2/3"];
              const randomWidth = widths[(i + index) % widths.length];
              return (
                <div 
                  key={i} 
                  className={`${baseClass} h-3.5 ${randomWidth} ${i === lines - 1 ? "w-1/2" : ""}`} 
                />
              );
            })}
          </div>
        );
      case "circular":
        return (
          <div 
            key={index} 
            className={`${baseClass} rounded-full aspect-square ${className || "h-12 w-12"}`} 
          />
        );
      case "card":
        return (
          <div 
            key={index} 
            className="rounded-2xl border border-gray-150 dark:border-gray-900 bg-white dark:bg-gray-950 p-5 space-y-4 overflow-hidden shadow-sm"
          >
            {/* Image Cover Shimmer */}
            <div className={`${baseClass} aspect-[16/9] w-full`} />
            
            {/* Metadata row */}
            <div className="flex justify-between items-center pt-2">
              <div className="flex items-center gap-2">
                <div className={`${baseClass} rounded-full h-5 w-5`} />
                <div className={`${baseClass} h-3 w-16`} />
              </div>
              <div className={`${baseClass} h-3 w-12`} />
            </div>

            {/* Title Shimmer */}
            <div className="space-y-2 pt-1">
              <div className={`${baseClass} h-5 w-5/6`} />
              <div className={`${baseClass} h-5 w-1/2`} />
            </div>

            {/* Paragraph Snippet */}
            <div className="space-y-2 pt-2 pb-3">
              <div className={`${baseClass} h-3 w-full`} />
              <div className={`${baseClass} h-3 w-11/12`} />
              <div className={`${baseClass} h-3 w-4/5`} />
            </div>

            {/* Footer row */}
            <div className="border-t border-gray-50 dark:border-gray-900 pt-4 flex justify-between items-center">
              <div className="flex gap-3">
                <div className={`${baseClass} h-4 w-10`} />
                <div className={`${baseClass} h-4 w-10`} />
              </div>
              <div className={`${baseClass} h-4 w-20`} />
            </div>
          </div>
        );
      case "detail":
        return (
          <div key={index} className="space-y-6 w-full text-left">
            {/* Title */}
            <div className="space-y-3">
              <div className={`${baseClass} h-8 sm:h-12 w-3/4`} />
              <div className={`${baseClass} h-8 sm:h-12 w-1/2`} />
            </div>

            {/* Author row */}
            <div className="flex items-center gap-3 py-2 border-y border-gray-100 dark:border-gray-900">
              <div className={`${baseClass} rounded-full h-10 w-10`} />
              <div className="space-y-1.5 flex-1">
                <div className={`${baseClass} h-4.5 w-24`} />
                <div className={`${baseClass} h-3 w-32`} />
              </div>
              <div className={`${baseClass} h-4 w-16`} />
            </div>

            {/* Banner Cover image */}
            <div className={`${baseClass} aspect-[21/9] w-full rounded-2xl`} />

            {/* Rich content body blocks */}
            <div className="space-y-4 pt-4">
              <div className={`${baseClass} h-4.5 w-full`} />
              <div className={`${baseClass} h-4.5 w-11/12`} />
              <div className={`${baseClass} h-4.5 w-10/12`} />
              <div className={`${baseClass} h-4.5 w-5/6`} />
              <br />
              <div className={`${baseClass} h-4.5 w-full`} />
              <div className={`${baseClass} h-4.5 w-11/12`} />
              <div className={`${baseClass} h-4.5 w-9/12`} />
            </div>
          </div>
        );
      case "profile":
        return (
          <div key={index} className="rounded-3xl border border-gray-150 dark:border-gray-900 bg-white dark:bg-gray-950 p-6 md:p-8 space-y-6 w-full text-left">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
              <div className={`${baseClass} h-24 w-24 rounded-2xl shrink-0`} />
              <div className="space-y-3 flex-1">
                <div className="flex gap-2 items-center">
                  <div className={`${baseClass} h-6.5 w-48`} />
                  <div className={`${baseClass} rounded-full h-5 w-20`} />
                </div>
                <div className="flex gap-4">
                  <div className={`${baseClass} h-4.5 w-36`} />
                  <div className={`${baseClass} h-4.5 w-28`} />
                </div>
              </div>
            </div>
            <div className="space-y-2 pt-2">
              <div className={`${baseClass} h-4 w-full`} />
              <div className={`${baseClass} h-4 w-1/2`} />
            </div>
          </div>
        );
      default:
        return (
          <div 
            key={index} 
            className={`${baseClass} ${className}`} 
          />
        );
    }
  };

  if (count > 1) {
    return (
      <>
        {Array.from({ length: count }).map((_, idx) => renderSingle(idx))}
      </>
    );
  }

  return renderSingle(0);
};
