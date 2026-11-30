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
      // Chhota handle, screen ke upar ki taraf (global navbar h-16 ke just neeche), beech me nahi
      className="md:hidden absolute top-[5.25rem] -right-5 z-10 w-5 h-9 flex items-center justify-center rounded-r-lg border border-l-0 shadow-sm active:scale-95 transition-transform"
      style={{ backgroundColor: "#fff", borderColor: "#ece4db", color: "#4a3728" }}
    >
      {isOpen ? <ChevronLeft className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
    </button>
  );
}
