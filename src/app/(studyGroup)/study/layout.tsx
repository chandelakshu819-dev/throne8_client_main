import { ReactNode } from "react";
import StudySidebar from "@/features/study-group/modals/StudySidebar";
import GlobalNavbar from "@/shared/uiComponents/GlobalNavbar";

export default function StudyLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="h-screen w-full overflow-hidden bg-[#f7f3ee] flex flex-col">
      <GlobalNavbar />
      {/* pt-[65px] = fixed GlobalNavbar height (h-16 + 1px border-b) so content and scroll start below the header */}
      <div className="flex-1 min-h-0 w-full flex relative pt-[65px]">
        <StudySidebar />
        <main
          id="study-main-scroll"
          className="flex-1 min-h-0 w-full lg:w-[calc(100%-18rem)] ml-0 lg:ml-72 overflow-y-auto overflow-x-hidden scroll-smooth throne8-scrollbar relative z-0 [isolation:isolate]"
        >
          {children}
        </main>
      </div>
    </div>
  );
}