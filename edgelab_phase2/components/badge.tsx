import React from "react";

type Tone = "green" | "lime" | "yellow" | "red" | "zinc" | "blue" | "purple";

const toneClass: Record<Tone, string> = {
  green: "bg-emerald-500/15 text-emerald-200 ring-emerald-400/30",
  lime: "bg-lime-500/15 text-lime-200 ring-lime-400/30",
  yellow: "bg-yellow-500/15 text-yellow-200 ring-yellow-400/30",
  red: "bg-rose-500/15 text-rose-200 ring-rose-400/30",
  zinc: "bg-zinc-500/15 text-zinc-200 ring-zinc-400/30",
  blue: "bg-sky-500/15 text-sky-200 ring-sky-400/30",
  purple: "bg-fuchsia-500/15 text-fuchsia-200 ring-fuchsia-400/30"
};

export function Badge({ tone = "zinc", children }: { tone?: Tone; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${toneClass[tone]}`}>
      {children}
    </span>
  );
}
