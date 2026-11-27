import React from "react";

export default function LoadingSpinner({ size = "lg", className = "" }) {
  const sz = size === "sm" ? "w-5 h-5" : size === "md" ? "w-8 h-8" : "w-12 h-12";
  return (
    <div className={`flex items-center justify-center ${size === "lg" ? "min-h-screen" : "py-8"} ${className}`}>
      <div className={`${sz} border-4 border-brand-border border-t-brand-green rounded-full animate-spin`} />
    </div>
  );
}
