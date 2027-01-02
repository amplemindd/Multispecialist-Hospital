import type { ReactNode } from "react";
import { Plus } from "lucide-react";
import { BrandPanel } from "@/features/auth/components/BrandPanel";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F7F7F5] lg:flex-row">
      <BrandPanel />

      <main className="flex min-h-screen flex-1 flex-col items-center justify-center px-5 py-10 sm:px-8">
        {/* Compact brand mark shown on tablet / mobile only */}
        <div className="mb-7 flex items-center gap-[10px] lg:hidden">
          <div className="flex h-[34px] w-[34px] items-center justify-center rounded-[9px] bg-[#0F5E5B]">
            <Plus className="h-[17px] w-[17px] stroke-[3] text-white" aria-hidden="true" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="font-heading text-[16px] font-bold text-[#111827]">MHMS</span>
            <span className="mt-[2px] text-[9px] font-semibold tracking-[0.06em] text-[#5B6670]">
              HOSPITAL SYSTEM
            </span>
          </div>
        </div>

        {children}
      </main>
    </div>
  );
}
