"use client";

import { useEffect, useState } from "react";

interface VideoItem {
  id: string;
  title: string;
  views: number;
  likes: number;
  comments: number;
  publishedAt: string;
  url?: string;
}

interface AnalyticsData {
  updatedAt: string;
  youtube: {
    mode: "live" | "demo" | "error";
    error?: string;
    channelTitle: string;
    subscribers: number;
    totalViews: number;
    videoCount: number;
    recentVideos: VideoItem[];
  };
  instagram: {
    mode: "live" | "demo" | "error";
    error?: string;
    username: string;
    followers: number;
    mediaCount: number;
    recentReels: VideoItem[];
  };
  stories: {
    file: string;
    title: string;
    subtitle: string;
    durationSec?: number;
    linesCount: number;
  }[];
}

function StatusBadge({ mode, label }: { mode: "live" | "demo" | "error"; label: string }) {
  const styles =
    mode === "live"
      ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
      : mode === "error"
      ? "bg-rose-500/20 text-rose-300 border-rose-500/40"
      : "bg-amber-500/20 text-amber-300 border-amber-500/40";
  const tag = mode === "live" ? "LIVE" : mode === "error" ? "ERROR" : "DEMO";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${styles}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}: {tag}
    </span>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [triggerMsg, setTriggerMsg] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/analytics", { cache: "no-store" });
      setData(await res.json());
    } finally {
      setLoading(false);
    }
  };

  const triggerCloudPublish = async (storyFile: string) => {
    setTriggerMsg(`Triggering cloud publish for ${storyFile}...`);
    try {
      const res = await fetch("/api/trigger-publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ story: `stories/${storyFile}`, target: "youtube" }),
      });
      const json = await res.json();
      if (res.ok) {
        setTriggerMsg(`✅ GitHub Actions triggered for ${storyFile}!`);
      } else {
        setTriggerMsg(`⚠️ ${json.error || "Trigger failed"}`);
      }
    } catch {
      setTriggerMsg("⚠️ Network error while triggering GitHub Actions.");
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <header className="mb-8 flex flex-col justify-between gap-4 rounded-2xl border border-amber-400/20 bg-gradient-to-r from-[#1d103a] via-[#2b1248] to-[#3f1433] p-6 shadow-xl sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <img
            src="/logo.png"
            alt="Gujju Toons"
            className="h-16 w-16 rounded-2xl bg-black/25 p-1 shadow-lg"
          />
          <div>
            <h1 className="text-2xl font-bold text-amber-300 sm:text-3xl">Gujju Toons Studio</h1>
            <p className="text-sm text-purple-200/80">@GujjuToons • YouTube Shorts &amp; Instagram Reels Dashboard</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {data && (
            <>
              <StatusBadge mode={data.youtube.mode} label="YouTube" />
              <StatusBadge mode={data.instagram.mode} label="Instagram" />
            </>
          )}
          <button
            onClick={load}
            disabled={loading}
            className="rounded-xl border border-amber-400/40 bg-amber-400/15 px-4 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-400/25 disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </header>

      {/* KPI Grid */}
      <section className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
          <p className="text-xs font-medium text-purple-200/70">YouTube Subscribers</p>
          <p className="mt-2 text-3xl font-bold text-white">
            {data ? data.youtube.subscribers.toLocaleString() : "—"}
          </p>
          <p className="mt-1 text-xs text-rose-300/80">{data?.youtube.videoCount ?? 0} Shorts / Videos</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
          <p className="text-xs font-medium text-purple-200/70">YouTube Total Views</p>
          <p className="mt-2 text-3xl font-bold text-white">
            {data ? data.youtube.totalViews.toLocaleString() : "—"}
          </p>
          <p className="mt-1 text-xs text-amber-300/80">YouTube Data API v3</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
          <p className="text-xs font-medium text-purple-200/70">Instagram Followers</p>
          <p className="mt-2 text-3xl font-bold text-white">
            {data ? data.instagram.followers.toLocaleString() : "—"}
          </p>
          <p className="mt-1 text-xs text-pink-300/80">{data?.instagram.mediaCount ?? 0} Reels / Posts</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
          <p className="text-xs font-medium text-purple-200/70">Stories in Pipeline</p>
          <p className="mt-2 text-3xl font-bold text-amber-300">{data?.stories.length ?? 0}</p>
          <p className="mt-1 text-xs text-emerald-300/80">Gujju Toons Outro Ready</p>
        </div>
      </section>

      {/* Recent Videos Grid */}
      <section className="mb-8 grid gap-6 lg:grid-cols-2">
        {/* YouTube */}
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Recent YouTube Shorts</h2>
            <span className="text-xs text-purple-200/60">{data?.youtube.mode === "demo" ? "Sample Preview" : data?.youtube.mode === "error" ? "Error" : "Live Data"}</span>
          </div>
          {data?.youtube.error && (
            <p className="mb-3 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
              {data.youtube.error}
            </p>
          )}
          <div className="space-y-3">
            {(data?.youtube.recentVideos || []).map((v) => (
              <div key={v.id} className="rounded-xl border border-white/10 bg-black/25 p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold text-amber-100">{v.title}</p>
                  <span className="shrink-0 text-xs text-purple-200/60">{v.publishedAt}</span>
                </div>
                <div className="mt-2 flex gap-4 text-xs text-purple-200/80">
                  <span>👁 {v.views.toLocaleString()}</span>
                  <span>❤️ {v.likes.toLocaleString()}</span>
                  <span>💬 {v.comments.toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Instagram */}
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Recent Instagram Reels</h2>
            <span className="text-xs text-purple-200/60">{data?.instagram.mode === "demo" ? "Sample Preview" : "Live Data"}</span>
          </div>
          <div className="space-y-3">
            {(data?.instagram.recentReels || []).map((v) => (
              <div key={v.id} className="rounded-xl border border-white/10 bg-black/25 p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold text-pink-100">{v.title}</p>
                  <span className="shrink-0 text-xs text-purple-200/60">{v.publishedAt}</span>
                </div>
                <div className="mt-2 flex gap-4 text-xs text-purple-200/80">
                  {v.views > 0 && <span>▶ {v.views.toLocaleString()}</span>}
                  <span>❤️ {v.likes.toLocaleString()}</span>
                  <span>💬 {v.comments.toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Story Catalog + Vercel Env Info */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <h2 className="mb-4 text-lg font-bold text-white">Story Catalog (`stories/*.json`)</h2>
          {triggerMsg && (
            <p className="mb-3 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              {triggerMsg}
            </p>
          )}
          <div className="space-y-3">
            {(data?.stories || []).map((s) => (
              <div key={s.file} className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/25 px-4 py-3">
                <div>
                  <p className="font-semibold text-white">{s.title}</p>
                  <p className="text-xs text-purple-200/70">{s.file} • {s.linesCount} scenes/lines</p>
                </div>
                <button
                  onClick={() => triggerCloudPublish(s.file)}
                  className="shrink-0 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/30"
                >
                  Cloud Publish
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-amber-400/20 bg-amber-500/5 p-6">
          <h2 className="mb-2 text-lg font-bold text-amber-300">Vercel Live API Setup</h2>
          <p className="mb-4 text-xs text-purple-100/80">
            Live data માટે તમારા Vercel Project → Settings → Environment Variables માં આ 4 keys ઉમેરો:
          </p>
          <ul className="space-y-1.5 font-mono text-xs text-amber-100">
            <li>• YOUTUBE_API_KEY</li>
            <li>• YOUTUBE_CHANNEL_ID</li>
            <li>• IG_USER_ID</li>
            <li>• IG_ACCESS_TOKEN</li>
          </ul>
        </div>
      </section>
    </main>
  );
}
