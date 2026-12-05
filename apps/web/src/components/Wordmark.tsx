import React from "react";

interface WordmarkProps {
  tone?: "dark" | "light";
  className?: string;
}

/**
 * Brand text wordmark matching the LoginPage typography ("Next" + accent "CRM").
 */
export const Wordmark: React.FC<WordmarkProps> = ({
  tone = "dark",
  className = "text-2xl",
}) => {
  const baseColor = tone === "light" ? "text-white" : "text-crm-text";
  const accentColor = tone === "light" ? "text-crm-accentLight" : "text-crm-accent";

  return (
    <span className={`font-heading font-bold tracking-tight ${baseColor} ${className}`}>
      Next<span className={accentColor}>CRM</span>
    </span>
  );
};
