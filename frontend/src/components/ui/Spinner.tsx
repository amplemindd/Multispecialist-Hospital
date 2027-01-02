import { Loader2 } from "lucide-react";

export function FullScreenLoader({ label = "Verifying session..." }: { label?: string }) {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#F7F7F5] px-4">
      <div className="flex flex-col items-center gap-3 text-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#0F5E5B]" aria-hidden="true" />
        <p className="text-[13px] font-medium text-[#5B6670]">{label}</p>
      </div>
    </div>
  );
}
