import React from "react";

export function Card({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-zinc-900/40 ring-1 ring-white/5 shadow-glow">
      {children}
    </div>
  );
}

export function CardHeader({ children }: { children: React.ReactNode }) {
  return <div className="px-5 pt-5">{children}</div>;
}

export function CardBody({ children }: { children: React.ReactNode }) {
  return <div className="px-5 pb-5 pt-3">{children}</div>;
}
