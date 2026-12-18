import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

// The soft purple wave along the bottom of a card (as on the dashboard).
// The card needs `relative overflow-hidden`; put its content in a
// `relative z-10` wrapper so it sits above the wave.
export function CardWave({ className = "h-11" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 400 80"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 bottom-0 w-full text-purple-100 ${className}`}
    >
      <path fill="currentColor" d="M0,45 C110,75 260,10 400,40 L400,80 L0,80 Z" />
    </svg>
  );
}

type WaveStatCardProps = {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
};

// A stat tile with an icon, a big number and a wave, shared by the dashboard,
// Attendees and Concert History pages so they all look the same.
export default function WaveStatCard({ icon: Icon, label, value }: WaveStatCardProps) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-purple-100 bg-white px-4 py-4 sm:px-5 sm:py-5">
      <div className="relative z-10 flex items-center gap-3 sm:gap-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-100/80 text-purple-600 sm:h-12 sm:w-12">
          <Icon size={22} aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="text-2xl font-bold leading-tight text-gray-900 sm:text-3xl">{value}</p>
          <p className="mt-0.5 text-xs text-gray-500">{label}</p>
        </div>
      </div>
      <CardWave />
    </div>
  );
}
