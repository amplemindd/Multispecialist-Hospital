import { Plus } from "lucide-react";

const CAMPUS_STATS = [
  { label: "TOTAL CAPACITY", value: "420 Beds", sub: "6 Wards · 3 Blocks" },
  { label: "STAFF ACTIVE", value: "249 Staff", sub: "All departments active" },
  { label: "SECURITY", value: "2FA + Audit", sub: "Encrypted nightly" },
] as const;

export function BrandPanel() {
  return (
    <aside className="hidden min-h-screen w-full flex-col justify-between bg-[#0F4C4A] px-[56px] py-[48px] text-white lg:flex lg:w-[44.44%] lg:min-w-[480px] lg:max-w-[680px]">
      {/* MHMS Logo */}
      <div className="flex items-center gap-[12px]">
        <div className="flex h-[36px] w-[36px] items-center justify-center rounded-[9px] bg-white">
          <Plus className="h-[18px] w-[18px] stroke-[3] text-[#0F5E5B]" aria-hidden="true" />
        </div>
        <div className="flex flex-col leading-none">
          <span className="font-heading text-[17px] font-bold tracking-[-0.01em] text-white">
            MHMS
          </span>
          <span className="mt-[2px] text-[9.5px] font-semibold tracking-[0.06em] text-[#B8D9D6]">
            HOSPITAL SYSTEM
          </span>
        </div>
      </div>

      {/* Center Value Proposition */}
      <div className="flex flex-col gap-[18px]">
        <div className="inline-flex w-fit items-center rounded-full border border-[#5EEAD4]/30 bg-[#0F5E5B]/20 px-[12px] py-[5px]">
          <span className="text-[10px] font-semibold tracking-[0.06em] text-[#C7F0E8]">
            ENTERPRISE HEALTHCARE GOVERNANCE
          </span>
        </div>

        <h1 className="font-heading text-[36px] font-bold leading-[44px] tracking-[-0.02em] text-white">
          Multispeciality Hospital
          <br />
          Management System
        </h1>

        <p className="max-w-[480px] text-[13.5px] leading-[21px] text-[#C9E0DE]">
          Unified administration for floors, wards, beds, departments, staff accounts,
          lab orders, payroll, and audit logs.
        </p>

        <div className="mt-[4px] grid grid-cols-3 gap-[12px]">
          {CAMPUS_STATS.map((stat) => (
            <div
              key={stat.label}
              className="flex flex-col gap-[4px] rounded-[10px] border border-white/12 bg-white/[0.07] px-[16px] py-[14px]"
            >
              <span className="text-[9px] font-semibold tracking-[0.06em] text-[#B8DBD6]">
                {stat.label}
              </span>
              <span className="font-heading text-[18px] font-bold leading-tight text-white">
                {stat.value}
              </span>
              <span className="text-[10.5px] text-[#BDD9D6]">{stat.sub}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <p className="text-[11px] font-medium text-[#ADD1CD]">
        Role-based access portal &nbsp;·&nbsp; Central Hospital Campus &nbsp;·&nbsp; 24×7 Desk Ext. 1000
      </p>
    </aside>
  );
}
