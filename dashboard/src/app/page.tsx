"use client";

import { useEffect, useState } from "react";

interface VideoItem {
  id: string;
  title: string;
  views: number;
  likes: number;
  comments: number;
  reach?: number;
  saves?: number;
  shares?: number;
  thumbnail?: string;
  publishedAt: string;
  url?: string;
}

interface StoryItem {
  file: string;
  title: string;
  youtubeTitle?: string;
  subtitle: string;
  durationSec?: number;
  linesCount: number;
}

import {
  compareQueueItemsChronologically,
  getMissingPlatforms,
  type ScheduledQueueItem,
} from "@/lib/queue";

interface WorkflowRun {
  id: number;
  name: string;
  status: string;
  conclusion: string | null;
  createdAt: string;
  url: string;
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
    totalViews?: number;
    recentReels: VideoItem[];
  };
  facebook?: {
    mode: "live" | "demo" | "error";
    error?: string;
    pageName: string;
    followers: number;
    videoCount: number;
    totalViews?: number;
    recentVideos: VideoItem[];
  };
  stories: StoryItem[];
}

type PlatformTab = "youtube" | "instagram" | "facebook";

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
  const [runs, setRuns] = useState<WorkflowRun[]>([]);
  const [wfConfigured, setWfConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [perfTab, setPerfTab] = useState<PlatformTab>("instagram");
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);
  const [previewMp4, setPreviewMp4] = useState<ScheduledQueueItem | null>(null);
  const [queueItems, setQueueItems] = useState<ScheduledQueueItem[]>([]);
  const [queueMsg, setQueueMsg] = useState<string | null>(null);
  const [queueBusy, setQueueBusy] = useState<string | null>(null);
  const [compHandle, setCompHandle] = useState("");
  const [compLoading, setCompLoading] = useState(false);
  const [compError, setCompError] = useState<string | null>(null);
  const [compData, setCompData] = useState<{
    channel: { title: string; subscribers: number; totalViews: number; videoCount: number };
    videos: Array<{ id: string; title: string; views: number; likes: number; publishedAt: string; tags: string[] }>;
  } | null>(null);

  const analyzeCompetitor = async () => {
    if (!compHandle.trim()) return;
    setCompLoading(true);
    setCompError(null);
    try {
      const res = await fetch(`/api/competitors?handle=${encodeURIComponent(compHandle.trim())}`);
      const json = await res.json();
      if (!json.ok) throw new Error(json.error);
      setCompData(json);
    } catch (e: unknown) {
      setCompError(e instanceof Error ? e.message : String(e));
      setCompData(null);
    } finally {
      setCompLoading(false);
    }
  };

  const load = async () => {
    setLoading(true);
    try {
      const [aRes, wRes, qRes] = await Promise.all([
        fetch("/api/analytics", { cache: "no-store" }),
        fetch("/api/workflows", { cache: "no-store" }),
        fetch("/api/studio/cloud-queue", { cache: "no-store" }),
      ]);
      if (aRes.status === 401) {
        window.location.href = "/login";
        return;
      }
      setData(await aRes.json());
      const wf = await wRes.json();
      setWfConfigured(Boolean(wf.configured));
      setRuns(wf.runs || []);
      const qJson = await qRes.json();
      if (qJson.ok && qJson.items) {
        const list = Object.values(qJson.items as Record<string, ScheduledQueueItem>).sort(
          compareQueueItemsChronologically
        );
        setQueueItems(list);
      }
    } finally {
      setLoading(false);
    }
  };

  const publishScheduledNow = async (item: ScheduledQueueItem, platforms?: string[]) => {
    setQueueBusy(item.videoName);
    const label = platforms && platforms.length > 0 ? platforms.join(", ") : "YouTube Shorts, Instagram Reels & Facebook Page";
    setQueueMsg(`Publishing "${item.title}" to ${label}...`);
    try {
      const res = await fetch("/api/studio/cloud-publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoName: item.videoName,
          title: item.title,
          platforms: platforms && platforms.length > 0 ? platforms.join(",") : "all",
        }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || "Publish failed");
      setQueueMsg(`Publish workflow started for "${item.title}". It will go live in ~1 minute.`);
      setTimeout(load, 2500);
    } catch (e: unknown) {
      setQueueMsg(`Error: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setQueueBusy(null);
    }
  };

  const removeScheduled = async (item: ScheduledQueueItem) => {
    setQueueBusy(item.videoName);
    setQueueMsg(null);
    try {
      const res = await fetch("/api/studio/cloud-queue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "remove", videoName: item.videoName }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || "Remove failed");
      setQueueItems((prev) => prev.filter((x) => x.videoName !== item.videoName));
      setQueueMsg(`Removed "${item.title}" from the scheduled queue.`);
    } catch (e: unknown) {
      setQueueMsg(`Error: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setQueueBusy(null);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const ytVideos = data?.youtube.recentVideos || [];
  const igReels = data?.instagram.recentReels || [];
  const fbVideos = data?.facebook?.recentVideos || [];

  const ytViewsTotal = data?.youtube.totalViews || 0;
  const igViewsTotal = data?.instagram.totalViews ?? igReels.reduce((s, v) => s + v.views, 0);
  const fbViewsTotal = data?.facebook?.totalViews ?? fbVideos.reduce((s, v) => s + v.views, 0);
  const combinedViews = ytViewsTotal + igViewsTotal + fbViewsTotal;

  const totalInteractions = [...ytVideos, ...igReels, ...fbVideos].reduce(
    (sum, v) => sum + v.likes + v.comments + (v.saves || 0) + (v.shares || 0),
    0
  );
  const totalAudience =
    (data?.youtube.subscribers || 0) + (data?.instagram.followers || 0) + (data?.facebook?.followers || 0);

  const activeChartList =
    perfTab === "youtube"
      ? ytVideos
      : perfTab === "instagram"
      ? igReels
      : fbVideos;
  const maxChartMetric = Math.max(
    1,
    ...activeChartList.map((v) => (v.views > 0 ? v.views : v.likes + v.comments))
  );

  const scheduledVideos = queueItems.filter(
    (item) => item.status === "approved" || item.status === "partial" || item.status === "failed"
  );
  const publishedQueueCount = queueItems.filter((item) => item.status === "published").length;

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Studio Header */}
      <header className="mb-8 flex flex-col justify-between gap-4 rounded-3xl border border-white/10 bg-gradient-to-br from-[#141126] via-[#1c1338] to-[#2e1233] p-6 shadow-2xl backdrop-blur-xl sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <img
            src="/logo.png"
            alt="Gujju Toons"
            className="h-14 w-14 rounded-2xl bg-black/40 p-1 shadow-lg ring-2 ring-amber-400/50"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                Gujju Toons <span className="text-amber-400">Creator Studio</span>
              </h1>
              <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300 ring-1 ring-emerald-500/40">
                Multi-Platform Live
              </span>
            </div>
            <p className="mt-0.5 text-xs text-purple-200/75 sm:text-sm">
              Cross-Platform Analytics &amp; Auto-Publish • YouTube Shorts • Instagram Reels • Facebook Page
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {data && (
            <>
              <StatusBadge mode={data.youtube.mode} label="YT" />
              <StatusBadge mode={data.instagram.mode} label="IG" />
              {data.facebook && <StatusBadge mode={data.facebook.mode} label="FB" />}
            </>
          )}
          <button
            onClick={load}
            disabled={loading}
            className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10 disabled:opacity-50"
          >
            {loading ? "Syncing..." : "Sync All"}
          </button>
        </div>
      </header>

      {/* Executive KPI Row */}
      <section className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-6">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
          <p className="text-xs font-medium text-purple-200/70">Total Views (All)</p>
          <p className="mt-2 text-3xl font-extrabold text-amber-300">
            {data ? combinedViews.toLocaleString() : "—"}
          </p>
          <p className="mt-1 text-xs text-slate-300/80">{totalAudience.toLocaleString()} Total Audience</p>
        </div>

        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-5">
          <p className="text-xs font-medium text-rose-200/80">YouTube Shorts</p>
          <p className="mt-2 text-3xl font-extrabold text-white">
            {data ? ytViewsTotal.toLocaleString() : "—"}
          </p>
          <p className="mt-1 text-xs text-rose-300/80">
            {data ? `${data.youtube.subscribers.toLocaleString()} Subs • ${data.youtube.videoCount} Videos` : "—"}
          </p>
        </div>

        <div className="rounded-2xl border border-pink-500/20 bg-pink-500/5 p-5">
          <p className="text-xs font-medium text-pink-200/80">Instagram Reels</p>
          <p className="mt-2 text-3xl font-extrabold text-white">
            {data ? igViewsTotal.toLocaleString() : "—"}
          </p>
          <p className="mt-1 text-xs text-pink-300/80">
            {data ? `${data.instagram.followers.toLocaleString()} Followers • ${data.instagram.mediaCount} Reels` : "—"}
          </p>
        </div>

        <div className="rounded-2xl border border-sky-500/20 bg-sky-500/5 p-5">
          <p className="text-xs font-medium text-sky-200/80">Facebook Page</p>
          <p className="mt-2 text-3xl font-extrabold text-white">
            {data?.facebook ? fbViewsTotal.toLocaleString() : "—"}
          </p>
          <p className="mt-1 text-xs text-sky-300/80">
            {data?.facebook ? `${data.facebook.followers.toLocaleString()} Followers • ${data.facebook.videoCount} Reels` : "—"}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-5">
          <p className="text-xs font-medium text-emerald-200/80">Total Engagement</p>
          <p className="mt-2 text-3xl font-extrabold text-emerald-300">
            {data ? totalInteractions.toLocaleString() : "—"}
          </p>
          <p className="mt-1 text-xs text-emerald-200/70">Likes • Comments • Saves • Shares</p>
        </div>

        <div className="rounded-2xl border border-amber-400/25 bg-gradient-to-br from-amber-500/15 to-orange-500/5 p-5">
          <p className="text-xs font-medium text-amber-200/80">Daily Schedule (IST)</p>
          <p className="mt-2 text-lg font-bold text-amber-300">7:30 AM • 6:30 PM</p>
          <p className="mt-1 text-xs text-amber-100/70">
            {scheduledVideos.length} Queued • {publishedQueueCount} Published
          </p>
        </div>
      </section>

      {/* Per-Video Performance Breakdown (Switchable Platform Tabs) */}
      <section className="mb-8 rounded-3xl border border-white/10 bg-[#12101f]/90 p-6 shadow-xl">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white sm:text-lg">
              Video Performance Breakdown
            </h2>
            <p className="text-xs text-slate-400">
              Exact views, reach, likes, and comments per video across each platform
            </p>
          </div>
          <div className="flex rounded-xl border border-white/10 bg-black/40 p-1 text-xs font-semibold">
            {(
              [
                { id: "youtube", label: `YouTube (${ytVideos.length})` },
                { id: "instagram", label: `Instagram (${igReels.length})` },
                { id: "facebook", label: `Facebook (${fbVideos.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setPerfTab(t.id)}
                className={`rounded-lg px-3 py-1.5 transition ${
                  perfTab === t.id
                    ? "bg-amber-400 text-black shadow"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {activeChartList.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 bg-black/25 p-6 text-center text-xs text-slate-400">
            No video metrics available for this platform yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {activeChartList.map((v) => {
              const primaryVal = v.views > 0 ? v.views : v.likes + v.comments;
              const pct = Math.max(8, Math.round((primaryVal / maxChartMetric) * 100));
              const eng = v.views > 0 ? (((v.likes + v.comments) / v.views) * 100).toFixed(1) : "0.0";
              return (
                <div
                  key={v.id}
                  onClick={() => {
                    if (perfTab === "youtube" && !v.id.startsWith("demo-")) setActiveVideo(v);
                    else if (v.url) window.open(v.url, "_blank", "noreferrer");
                  }}
                  className="group cursor-pointer rounded-2xl border border-white/10 bg-black/35 p-4 transition hover:border-amber-400/40"
                >
                  <div className="mb-2 flex items-baseline justify-between">
                    <div>
                      <span className="text-xl font-extrabold text-amber-300">
                        {v.views.toLocaleString()}
                      </span>
                      <span className="ml-1 text-[11px] text-slate-400">views</span>
                    </div>
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                      {eng}% ER
                    </span>
                  </div>
                  <div className="mb-2.5 h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      style={{ width: `${pct}%` }}
                      className={`h-full rounded-full transition-all ${
                        perfTab === "youtube"
                          ? "bg-gradient-to-r from-rose-500 to-amber-400"
                          : perfTab === "instagram"
                          ? "bg-gradient-to-r from-pink-500 to-purple-400"
                          : "bg-gradient-to-r from-sky-500 to-indigo-400"
                      }`}
                    />
                  </div>
                  <p className="truncate text-xs font-semibold text-white group-hover:text-amber-200">
                    {v.title}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2.5 text-[11px] text-slate-300">
                    <span>❤️ {v.likes.toLocaleString()}</span>
                    <span>💬 {v.comments.toLocaleString()}</span>
                    {typeof v.reach === "number" && v.reach > 0 && (
                      <span>📣 {v.reach.toLocaleString()} reach</span>
                    )}
                    {typeof v.saves === "number" && v.saves > 0 && (
                      <span>🔖 {v.saves}</span>
                    )}
                  </div>
                  <p className="mt-1 text-[10px] text-slate-500">{v.publishedAt}</p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Scheduled Videos Queue */}
      <section className="mb-8 rounded-3xl border border-amber-400/30 bg-gradient-to-br from-[#19132e] via-[#141024] to-[#1d1228] p-6 shadow-xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white sm:text-lg">
              Scheduled Videos Queue ({scheduledVideos.length})
            </h2>
            <p className="text-xs text-amber-100/75">
              Approved videos auto-publish daily at 7:30 AM &amp; 6:30 PM IST to YouTube Shorts, Instagram Reels &amp; Facebook Page.
            </p>
          </div>
          <button
            onClick={load}
            className="rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
          >
            Refresh Queue
          </button>
        </div>

        {queueMsg && (
          <p className="mb-3 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
            {queueMsg}
          </p>
        )}

        {scheduledVideos.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 bg-black/25 p-5 text-center text-xs text-slate-300/80">
            No videos currently in the scheduled queue. Render and schedule a new video from your local Mac to preview and auto-publish it here.
          </div>
        ) : (
          <div className="space-y-3">
            {scheduledVideos.map((item, idx) => (
              <div
                key={item.videoName}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-400/20 bg-black/35 p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        item.status === "partial"
                          ? "bg-orange-400/20 text-orange-300"
                          : item.status === "failed"
                          ? "bg-rose-500/20 text-rose-300"
                          : "bg-amber-400/20 text-amber-300"
                      }`}
                    >
                      {item.status === "partial"
                        ? "Partial Publish"
                        : item.status === "failed"
                        ? "Publish Failed"
                        : `#${idx + 1} Scheduled`}
                    </span>
                    <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                      {item.scheduledFor || "Next 7:30 AM / 6:30 PM IST"}
                    </span>
                    {item.platforms && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {(["youtube", "instagram", "facebook"] as const).map((p) => {
                          const st = item.platforms?.[p]?.status || "pending";
                          const short = p === "youtube" ? "YT" : p === "instagram" ? "IG" : "FB";
                          const cls =
                            st === "published"
                              ? "border-emerald-400/40 bg-emerald-500/20 text-emerald-300"
                              : st === "failed"
                              ? "border-rose-400/40 bg-rose-500/20 text-rose-300"
                              : "border-white/15 bg-white/5 text-slate-300";
                          const mark = st === "published" ? "✓" : st === "failed" ? "✗" : "•";
                          return (
                            <span
                              key={p}
                              title={item.platforms?.[p]?.error || st}
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${cls}`}
                            >
                              {short} {mark}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  <p className="mt-1.5 truncate text-sm font-bold text-white">{item.title}</p>
                  <p className="text-[11px] text-slate-400">
                    {item.videoName}
                    {item.category ? ` • ${item.category}` : ""}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {item.downloadUrl && (
                    <button
                      onClick={() => setPreviewMp4(item)}
                      className="rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
                    >
                      Watch
                    </button>
                  )}
                  <button
                    disabled={queueBusy === item.videoName}
                    onClick={() => {
                      const missing = getMissingPlatforms(item);
                      publishScheduledNow(item, item.status === "partial" || item.status === "failed" ? missing : undefined);
                    }}
                    className="rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-black transition hover:bg-amber-300 disabled:opacity-50"
                  >
                    {item.status === "partial" || item.status === "failed" ? "Retry Missing" : "Publish Now"}
                  </button>
                  <button
                    disabled={queueBusy === item.videoName}
                    onClick={() => removeScheduled(item)}
                    className="rounded-xl border border-rose-500/30 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25 disabled:opacity-50"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3-Platform Video Galleries */}
      <section className="mb-8 grid gap-6 lg:grid-cols-3">
        {/* YouTube Shorts Gallery */}
        <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-white">YouTube Shorts</h2>
            <span className="text-xs text-rose-300">
              {data?.youtube.mode === "demo" ? "Sample" : data?.youtube.mode === "error" ? "Error" : "Live"}
            </span>
          </div>
          {data?.youtube.error && (
            <p className="mb-3 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
              {data.youtube.error}
            </p>
          )}
          <div className="space-y-2.5">
            {ytVideos.slice(0, 6).map((v) => {
              const isReal = !v.id.startsWith("demo-");
              return (
                <div
                  key={v.id}
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/30 p-3 transition hover:border-rose-400/40"
                >
                  {isReal ? (
                    <img
                      src={`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`}
                      alt={v.title}
                      className="h-16 w-12 shrink-0 rounded-lg object-cover ring-1 ring-white/15"
                    />
                  ) : (
                    <div className="flex h-16 w-12 shrink-0 items-center justify-center rounded-lg bg-purple-900/50 text-xs font-bold">
                      YT
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-amber-100">{v.title}</p>
                    <div className="mt-1 flex flex-wrap gap-2.5 text-[11px] text-purple-200/80">
                      <span>👁 {v.views.toLocaleString()}</span>
                      <span>❤️ {v.likes.toLocaleString()}</span>
                      <span>💬 {v.comments.toLocaleString()}</span>
                    </div>
                    <p className="mt-0.5 text-[10px] text-slate-500">{v.publishedAt}</p>
                  </div>
                  {isReal && (
                    <button
                      onClick={() => setActiveVideo(v)}
                      className="shrink-0 rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-rose-500"
                    >
                      Watch
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Instagram Reels Gallery */}
        <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-white">
              Instagram Reels (@{data?.instagram.username || "gujju.toons"})
            </h2>
            <span className="text-xs text-pink-300">
              {data?.instagram.mode === "demo" ? "Sample" : data?.instagram.mode === "error" ? "Error" : "Live"}
            </span>
          </div>
          {data?.instagram.error && (
            <p className="mb-3 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
              {data.instagram.error}
            </p>
          )}
          <div className="space-y-2.5">
            {igReels.length === 0 ? (
              <p className="text-xs text-slate-400">No Instagram Reels found yet.</p>
            ) : (
              igReels.slice(0, 6).map((v) => (
                <div
                  key={v.id}
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/30 p-3 transition hover:border-pink-400/40"
                >
                  {v.thumbnail ? (
                    <img
                      src={v.thumbnail}
                      alt={v.title}
                      className="h-16 w-12 shrink-0 rounded-lg object-cover ring-1 ring-white/15"
                    />
                  ) : (
                    <div className="flex h-16 w-12 shrink-0 items-center justify-center rounded-lg bg-pink-950/60 text-xs font-bold text-pink-300">
                      IG
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-pink-100">{v.title}</p>
                    <div className="mt-1 flex flex-wrap gap-2.5 text-[11px] text-purple-200/80">
                      <span>👁 {v.views.toLocaleString()}</span>
                      <span>❤️ {v.likes.toLocaleString()}</span>
                      <span>💬 {v.comments.toLocaleString()}</span>
                    </div>
                    <p className="mt-0.5 text-[10px] text-slate-500">
                      {v.publishedAt}
                      {typeof v.reach === "number" && v.reach > 0 ? ` • ${v.reach.toLocaleString()} reach` : ""}
                    </p>
                  </div>
                  {v.url && (
                    <a
                      href={v.url}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 rounded-lg bg-pink-600 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-pink-500"
                    >
                      Open
                    </a>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Facebook Page Videos/Reels Gallery */}
        <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-white">
              Facebook Page ({data?.facebook?.pageName || "Gujju Toons"})
            </h2>
            <span className="text-xs text-sky-300">
              {data?.facebook?.mode === "live" ? "Live" : data?.facebook?.mode === "error" ? "Error" : "Ready"}
            </span>
          </div>
          {data?.facebook?.error && (
            <p className="mb-3 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
              {data.facebook.error}
            </p>
          )}
          <div className="space-y-2.5">
            {fbVideos.length === 0 ? (
              <p className="text-xs text-slate-400">No Facebook Page Reels or Videos found yet.</p>
            ) : (
              fbVideos.slice(0, 6).map((v) => (
                <div
                  key={v.id}
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/30 p-3 transition hover:border-sky-400/40"
                >
                  {v.thumbnail ? (
                    <img
                      src={v.thumbnail}
                      alt={v.title}
                      className="h-16 w-12 shrink-0 rounded-lg object-cover ring-1 ring-white/15"
                    />
                  ) : (
                    <div className="flex h-16 w-12 shrink-0 items-center justify-center rounded-lg bg-sky-950/60 text-xs font-bold text-sky-300">
                      FB
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-sky-100">{v.title}</p>
                    <div className="mt-1 flex flex-wrap gap-2.5 text-[11px] text-purple-200/80">
                      <span>👁 {v.views.toLocaleString()}</span>
                      <span>❤️ {v.likes.toLocaleString()}</span>
                      <span>💬 {v.comments.toLocaleString()}</span>
                    </div>
                    <p className="mt-0.5 text-[10px] text-slate-500">{v.publishedAt}</p>
                  </div>
                  {v.url && (
                    <a
                      href={v.url}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 rounded-lg bg-sky-600 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-sky-500"
                    >
                      Open
                    </a>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Workflow Guide + Competitor Channel Analyzer */}
      <section className="mb-8 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <h2 className="mb-3 text-base font-bold text-amber-200">
            Studio Workflow (4-Step Automation)
          </h2>
          <ol className="space-y-2 text-xs text-slate-300">
            <li>
              <span className="font-bold text-white">1. Local Mac Studio:</span> Render 1080x1920 2D animated stories with Remotion &amp; Python.
            </li>
            <li>
              <span className="font-bold text-white">2. Auto-Schedule:</span> Queue rendered MP4s using <code>schedule_local_video.py</code>.
            </li>
            <li>
              <span className="font-bold text-white">3. Preview &amp; Review:</span> Watch queued videos directly in the dashboard or remove if needed.
            </li>
            <li>
              <span className="font-bold text-white">4. Multi-Platform Publish:</span> Scheduled videos auto-publish at <b>7:30 AM &amp; 6:30 PM IST</b> to YouTube, Instagram &amp; Facebook.
            </li>
          </ol>
        </div>

        <div className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-6">
          <h2 className="text-base font-bold text-amber-200">
            Competitor Channel Analyzer (YouTube)
          </h2>
          <div className="flex gap-2">
            <input
              value={compHandle}
              onChange={(e) => setCompHandle(e.target.value)}
              placeholder="Enter @ChannelHandle or YouTube Channel URL..."
              className="flex-1 rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-xs text-white"
            />
            <button
              onClick={analyzeCompetitor}
              disabled={compLoading}
              className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-black hover:bg-amber-300 disabled:opacity-50"
            >
              {compLoading ? "Checking..." : "Analyze"}
            </button>
          </div>
          {compError && <p className="text-xs text-rose-300">{compError}</p>}
          {compData && (
            <div className="space-y-2 pt-1 text-xs">
              <div className="flex flex-wrap gap-3 rounded-xl bg-black/30 p-3 text-amber-200">
                <span className="font-bold">{compData.channel.title}</span>
                <span>{compData.channel.subscribers.toLocaleString()} subs</span>
                <span>{compData.channel.totalViews.toLocaleString()} views</span>
                <span>{compData.channel.videoCount} videos</span>
              </div>
              <div className="max-h-40 space-y-1.5 overflow-y-auto">
                {compData.videos.slice(0, 5).map((cv) => (
                  <div key={cv.id} className="rounded-lg bg-black/25 p-2">
                    <p className="truncate font-semibold text-white">{cv.title}</p>
                    <p className="text-[11px] text-slate-400">
                      {cv.views.toLocaleString()} views • {cv.likes.toLocaleString()} likes • {cv.publishedAt}
                    </p>
                    {cv.tags.length > 0 && (
                      <p className="truncate text-[10px] text-emerald-300/80">
                        Tags: {cv.tags.join(", ")}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Story Catalog + Cloud Actions Status */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <h2 className="mb-4 text-lg font-bold text-white">Story Catalog (`stories/*.json`)</h2>
          <div className="space-y-3">
            {(data?.stories || []).map((s) => {
              const titlePrefix = s.title.slice(0, 14);
              const ytPrefix = (s.youtubeTitle || s.title).slice(0, 16);
              const isPublished = ytVideos.some(
                (v) => v.title.includes(titlePrefix) || v.title.includes(ytPrefix)
              );
              return (
                <div
                  key={s.file}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-black/25 px-4 py-3 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="font-semibold text-white">{s.title}</p>
                    <p className="text-xs text-purple-200/70">
                      {s.file} • {s.linesCount} scenes
                    </p>
                  </div>
                  {isPublished ? (
                    <span className="shrink-0 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-1.5 text-xs font-semibold text-emerald-300">
                      Published
                    </span>
                  ) : (
                    <span className="shrink-0 rounded-xl border border-slate-500/40 bg-slate-500/15 px-3.5 py-1.5 text-xs font-semibold text-slate-300">
                      Local Render
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Live GitHub Actions Publish Runs */}
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Scheduled Publish Runs (GitHub Actions)</h2>
            <span className="text-xs text-purple-200/60">
              {wfConfigured ? "Connected" : "Add GITHUB_PAT"}
            </span>
          </div>
          {!wfConfigured ? (
            <div className="rounded-xl border border-amber-400/25 bg-amber-500/5 p-4 text-xs text-amber-100/90">
              Add <code>GITHUB_PAT</code> in your environment variables to view live scheduled publish runs here.
            </div>
          ) : runs.length === 0 ? (
            <p className="text-xs text-purple-200/60">No publish runs triggered yet.</p>
          ) : (
            <div className="space-y-2.5">
              {runs.map((r) => (
                <a
                  key={r.id}
                  href={r.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-black/25 px-4 py-3 text-xs transition hover:border-amber-400/40"
                >
                  <div>
                    <p className="font-semibold text-white">{r.name}</p>
                    <p className="text-purple-200/60">{new Date(r.createdAt).toLocaleString()}</p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 font-bold uppercase ${
                      r.conclusion === "success"
                        ? "bg-emerald-500/20 text-emerald-300"
                        : r.status === "in_progress" || r.status === "queued"
                        ? "bg-amber-500/20 text-amber-300"
                        : "bg-rose-500/20 text-rose-300"
                    }`}
                  >
                    {r.conclusion || r.status}
                  </span>
                </a>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 9:16 Inline Scheduled MP4 Player Modal */}
      {previewMp4 && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setPreviewMp4(null)}
        >
          <div
            className="relative w-full max-w-sm rounded-3xl border border-amber-400/30 bg-[#140a28] p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="truncate text-sm font-bold text-amber-200">{previewMp4.title}</p>
              <button
                onClick={() => setPreviewMp4(null)}
                className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold text-white hover:bg-white/20"
              >
                ✕
              </button>
            </div>
            <div className="aspect-[9/16] w-full overflow-hidden rounded-2xl bg-black">
              <video
                src={previewMp4.downloadUrl}
                controls
                autoPlay
                playsInline
                className="h-full w-full object-contain"
              />
            </div>
            <p className="mt-3 text-center text-xs text-emerald-300">
              Scheduled: {previewMp4.scheduledFor || "Next 7:30 AM / 6:30 PM IST"}
            </p>
          </div>
        </div>
      )}

      {/* 9:16 Inline Video Player Modal */}
      {activeVideo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setActiveVideo(null)}
        >
          <div
            className="relative w-full max-w-sm rounded-3xl border border-amber-400/30 bg-[#140a28] p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="truncate text-sm font-bold text-amber-200">{activeVideo.title}</p>
              <button
                onClick={() => setActiveVideo(null)}
                className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold text-white hover:bg-white/20"
              >
                ✕
              </button>
            </div>
            <div className="aspect-[9/16] w-full overflow-hidden rounded-2xl bg-black">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${activeVideo.id}?autoplay=1&rel=0&playsinline=1`}
                title={activeVideo.title}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>
            <div className="mt-3 flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs text-purple-200/80">
                <span>
                  👁 {activeVideo.views.toLocaleString()} • ❤️ {activeVideo.likes.toLocaleString()} • 💬{" "}
                  {activeVideo.comments.toLocaleString()}
                </span>
              </div>
              {activeVideo.url && (
                <a
                  href={activeVideo.url}
                  target="_blank"
                  rel="noreferrer"
                  className="block w-full rounded-xl bg-rose-600 py-2.5 text-center text-xs font-bold text-white transition hover:bg-rose-500"
                >
                  Watch on YouTube
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
