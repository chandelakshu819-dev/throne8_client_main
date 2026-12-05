import { ReactNode } from "react";
import StudySidebar from "@/features/study-group/modals/StudySidebar";
import GlobalNavbar from "@/shared/uiComponents/GlobalNavbar";

export default function StudyLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    // h-dvh: matches the visible height on mobile (h-screen is taller than the visible area)
    <div className="h-dvh w-full overflow-hidden bg-[#f7f3ee] flex flex-col">
      <GlobalNavbar />
      {/* pt-[65px] = fixed GlobalNavbar height (h-16 + 1px border-b) so content and scroll start below the header */}
      <div className="flex-1 min-h-0 w-full flex relative pt-[65px]">
        <StudySidebar />
        {/*
          Removed: scroll-smooth (animates every scroll and makes touch scrolling feel laggy)
          Removed: [isolation:isolate] (extra stacking context, not needed)
          Added: overscroll-contain (no scroll chaining / rubber-band stutter at top and bottom)
        */}
        <main
          id="study-main-scroll"
          className="flex-1 min-h-0 w-full lg:w-[calc(100%-18rem)] ml-0 lg:ml-72 overflow-y-auto overflow-x-hidden overscroll-contain throne8-scrollbar relative z-0 pb-24 lg:pb-0"
        >
          {children}
        </main>
      </div>
    </div>
  );
}