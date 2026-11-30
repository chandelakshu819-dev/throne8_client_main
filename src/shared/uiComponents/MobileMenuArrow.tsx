"use client";
// src/shared/uiComponents/MobileMenuArrow.tsx
//
// Mobile pe dashboard drawer ke kinare ka arrow handle.
// Ise drawer wrapper (fixed, translate-x) ke ANDAR rakho: drawer band ho to ye screen ke
// left edge par chipka dikhta hai (">"), khula ho to drawer ke right edge par ("<").
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function MobileMenuArrow({
  isOpen,
  onToggle,
}: {
  isOpen: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      aria-label={isOpen ? "Close dashboard menu" : "Open dashboard menu"}
      aria-expanded={isOpen}
      className="md:hidden absolute top-1/2 -right-7 -translate-y-1/2 z-10 w-7 h-14 flex items-center justify-center rounded-r-xl border border-l-0 shadow-md active:scale-95 transition-transform"
      style={{ backgroundColor: "#fff", borderColor: "#ece4db", color: "#4a3728" }}
    >
      {isOpen ? <ChevronLeft className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
    </button>
  );
}
