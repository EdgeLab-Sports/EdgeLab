"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/badge";

export default function AdminPage() {
  const [token, setToken] = useState("");
  const [msg, setMsg] = useState<string>("");

  async function call(path: string) {
    setMsg("Running...");
    try {
      const res = await fetch(path, { method: "POST", headers: { "x-edgelab-token": token } });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed");
      setMsg(`✅ ${JSON.stringify(data)}`);
    } catch (e: any) {
      setMsg(`❌ ${e?.message ?? "Failed"}`);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link className="text-sm text-sky-300 underline" href="/">← Round Hub</Link>
        <div className="flex gap-2">
          <Badge tone="purple">Admin</Badge>
          <Badge tone="yellow">Protected</Badge>
        </div>
      </div>

      <div className="rounded-2xl bg-zinc-900/40 ring-1 ring-white/5 p-6 shadow-glow">
        <div className="text-xl font-semibold tracking-tight">Admin Tools</div>
        <p className="mt-2 text-sm text-zinc-300">
          Refresh fixtures and import historical results (2020 → current). Keep your token private.
        </p>

        <div className="mt-4 space-y-2">
          <label className="block text-xs text-zinc-400">Admin token</label>
          <input
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Paste EDGELAB_ADMIN_TOKEN here"
            className="w-full rounded-xl bg-zinc-950/60 ring-1 ring-white/10 px-4 py-3 text-sm outline-none focus:ring-sky-400/40"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            onClick={() => call("/api/admin/import-fixtures")}
            className="rounded-xl bg-gradient-to-r from-emerald-500/30 via-sky-500/30 to-fuchsia-500/30 ring-1 ring-white/10 px-4 py-2 text-sm font-semibold hover:brightness-110"
          >
            Refresh upcoming fixtures
          </button>

          <button
            onClick={() => call("/api/admin/import-history")}
            className="rounded-xl bg-gradient-to-r from-orange-500/30 via-amber-500/30 to-lime-500/30 ring-1 ring-white/10 px-4 py-2 text-sm font-semibold hover:brightness-110"
          >
            Import historical results (2020 → now)
          </button>

          <span className="text-xs text-zinc-400 break-all">{msg}</span>
        </div>
      </div>
    </div>
  );
}
