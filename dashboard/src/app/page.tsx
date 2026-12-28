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

interface StoryItem {
  file: string;
  title: string;
  youtubeTitle?: string;
  subtitle: string;
  durationSec?: number;
  linesCount: number;
}

interface WorkflowRun {
  id: number;
  name: string;
  status: string;
  conclusion: string | null;
  createdAt: string;
  url: string;
}

interface ScheduledQueueItem {
  videoName: string;
  title: string;
  status: "pending" | "approved" | "rejected" | "published";
  updatedAt: string;
  scheduledFor?: string;
  category?: string;
  topic?: string;
  downloadUrl?: string;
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
  facebook?: {
    mode: "live" | "demo" | "error";
    error?: string;
    pageName: string;
    followers: number;
    videoCount: number;
    recentVideos: VideoItem[];
  };
  stories: StoryItem[];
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
  const [runs, setRuns] = useState<WorkflowRun[]>([]);
  const [wfConfigured, setWfConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [triggerMsg, setTriggerMsg] = useState<string | null>(null);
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
      setData(await aRes.json());
      const wf = await wRes.json();
      setWfConfigured(Boolean(wf.configured));
      setRuns(wf.runs || []);
      const qJson = await qRes.json();
      if (qJson.ok && qJson.items) {
        const list = Object.values(qJson.items as Record<string, ScheduledQueueItem>).sort((a, b) =>
          (a.scheduledFor || a.updatedAt).localeCompare(b.scheduledFor || b.updatedAt)
        );
        setQueueItems(list);
      }
    } finally {
      setLoading(false);
    }
  };

  const publishScheduledNow = async (item: ScheduledQueueItem) => {
    setQueueBusy(item.videoName);
    setQueueMsg(`🚀 "${item.title}" YouTube Shorts પર upload થઈ રહ્યું છે...`);
    try {
      const res = await fetch("/api/studio/cloud-publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoName: item.videoName, title: item.title }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || "Publish failed");
      setQueueMsg(`✅ "${item.title}" નો YouTube Upload શરૂ થઈ ગયો છે (~1 min માં Live થશે).`);
      setTimeout(load, 2500);
    } catch (e: unknown) {
      setQueueMsg(`⚠️ ${e instanceof Error ? e.message : String(e)}`);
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
      setQueueMsg(`🗑 "${item.title}" Schedule માંથી દૂર કર્યું છે.`);
    } catch (e: unknown) {
      setQueueMsg(`⚠️ ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setQueueBusy(null);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const triggerCloudPublish = async (storyFile: string, target: "youtube" | "instagram" | "both" = "youtube") => {
    setTriggerMsg(`Starting Cloud Render & Publish for ${storyFile}...`);
    try {
      const res = await fetch("/api/trigger-publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ story: `stories/${storyFile}`, target }),
      });
      const json = await res.json();
      if (res.ok) {
        setTriggerMsg(`✅ Cloud workflow started for ${storyFile}! Refresh in ~30s to see live run.`);
        setTimeout(load, 2500);
      } else {
        setTriggerMsg(`⚠️ ${json.error || "Trigger failed"}`);
      }
    } catch {
      setTriggerMsg("⚠️ Network error while triggering GitHub Actions.");
    }
  };

  const ytLikesTotal = (data?.youtube.recentVideos || []).reduce((s, v) => s + v.likes, 0);
  const ytViewsTotal = data?.youtube.totalViews || 0;
  const engRate = ytViewsTotal > 0 ? ((ytLikesTotal / ytViewsTotal) * 100).toFixed(1) : "0.0";
  const chartVideos = (data?.youtube.recentVideos || []).slice(0, 6).reverse();
  const maxChartViews = Math.max(10, ...chartVideos.map((v) => v.views));
  const scheduledVideos = queueItems.filter((item) => item.status === "approved");
  const publishedQueueCount = queueItems.filter((item) => item.status === "published").length;

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Pro Studio Header */}
      <header className="mb-8 flex flex-col justify-between gap-4 rounded-3xl border border-white/10 bg-gradient-to-br from-[#141126] via-[#1c1338] to-[#2e1233] p-6 shadow-2xl backdrop-blur-xl sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <img
            src="/logo.png"
            alt="Gujju Toons"
            className="h-14 w-14 rounded-2xl bg-black/40 p-1 shadow-lg ring-2 ring-amber-400/50"
          />
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                Gujju Toons <span className="text-amber-400">Pro Studio</span>
              </h1>
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300 ring-1 ring-emerald-500/30">
                Live
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-300/80 sm:text-sm">
              @GujjuToons • Creator Analytics &amp; Auto-Schedule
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
            {loading ? "Syncing..." : "↻ Sync"}
          </button>
        </div>
      </header>

      {/* KPI Row */}
      <section className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-6">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
          <p className="text-xs font-medium text-purple-200/70">YouTube Subscribers</p>
          <p className="mt-2 text-3xl font-extrabold text-white">
            {data ? data.youtube.subscribers.toLocaleString() : "—"}
          </p>
          <p className="mt-1 text-xs text-rose-300/80">{data?.youtube.videoCount ?? 0} Public Shorts</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
          <p className="text-xs font-medium text-purple-200/70">YouTube Views</p>
          <p className="mt-2 text-3xl font-extrabold text-white">
            {data ? data.youtube.totalViews.toLocaleString() : "—"}
          </p>
          <p className="mt-1 text-xs text-amber-300/80">Live Channel + Shorts</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
          <p className="text-xs font-medium text-purple-200/70">Engagement Rate</p>
          <p className="mt-2 text-3xl font-extrabold text-emerald-300">{engRate}%</p>
          <p className="mt-1 text-xs text-emerald-200/70">{ytLikesTotal} Total Likes</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
          <p className="text-xs font-medium text-purple-200/70">Instagram Followers</p>
          <p className="mt-2 text-3xl font-extrabold text-white">
            {data ? data.instagram.followers.toLocaleString() : "—"}
          </p>
          <p className="mt-1 text-xs text-pink-300/80">{data?.instagram.mediaCount ?? 0} Reels</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
          <p className="text-xs font-medium text-purple-200/70">Facebook Followers</p>
          <p className="mt-2 text-3xl font-extrabold text-white">
            {data?.facebook ? data.facebook.followers.toLocaleString() : "—"}
          </p>
          <p className="mt-1 text-xs text-sky-300/80">{data?.facebook?.pageName ?? "Gujju Toons"}</p>
        </div>
        <div className="col-span-2 rounded-2xl border border-amber-400/25 bg-gradient-to-br from-amber-500/15 to-orange-500/5 p-5 lg:col-span-1">
          <p className="text-xs font-medium text-amber-200/80">Daily Schedule (IST)</p>
          <p className="mt-2 text-lg font-bold text-amber-300">7:30 AM • 6:30 PM</p>
          <p className="mt-1 text-xs text-amber-100/70">
            {scheduledVideos.length} Scheduled • {publishedQueueCount} Published
          </p>
        </div>
      </section>

      {/* 📅 Scheduled Videos Queue (Local Render -> Auto-Publish) */}
      <section className="mb-8 rounded-3xl border border-amber-400/30 bg-gradient-to-br from-[#19132e] via-[#141024] to-[#1d1228] p-6 shadow-xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white sm:text-lg">
              📅 Scheduled Videos Queue ({scheduledVideos.length})
            </h2>
            <p className="text-xs text-amber-100/75">
              અહીં દેખાતા બધા વિડિઓ Daily Schedule (7:30 AM &amp; 6:30 PM IST) પર આપમેળે YouTube Shorts પર Publish થશે.
            </p>
          </div>
          <button
            onClick={load}
            className="rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
          >
            🔄 Refresh Queue
          </button>
        </div>

        {queueMsg && (
          <p className="mb-3 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
            {queueMsg}
          </p>
        )}

        {scheduledVideos.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 bg-black/25 p-5 text-center text-xs text-slate-300/80">
            હમણાં કોઈ વિડિઓ Schedule માં નથી. Local Mac પરથી નવો 2D વિડિઓ બનાવીને Schedule કરો એટલે અહીં Preview &amp; Auto-Publish માટે આવી જશે.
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
                    <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                      #{idx + 1} Scheduled
                    </span>
                    <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                      🕒 {item.scheduledFor || "Next 7:30 AM / 6:30 PM IST"}
                    </span>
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
                      ▶ Watch
                    </button>
                  )}
                  <button
                    disabled={queueBusy === item.videoName}
                    onClick={() => publishScheduledNow(item)}
                    className="rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-black transition hover:bg-amber-300 disabled:opacity-50"
                  >
                    🚀 Publish Now
                  </button>
                  <button
                    disabled={queueBusy === item.videoName}
                    onClick={() => removeScheduled(item)}
                    className="rounded-xl border border-rose-500/30 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25 disabled:opacity-50"
                  >
                    🗑 Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Pro Performance Bar Chart */}
      {chartVideos.length > 0 && (
        <section className="mb-8 rounded-3xl border border-white/10 bg-[#12101f]/90 p-6 shadow-xl">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-white sm:text-lg">
                Shorts Performance Overview (Views)
              </h2>
              <p className="text-xs text-slate-400">
                Real-time views across your latest {chartVideos.length} YouTube Shorts
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {chartVideos.map((v) => {
              const pct = Math.max(8, Math.round((v.views / maxChartViews) * 100));
              return (
                <button
                  key={v.id}
                  onClick={() => !v.id.startsWith("demo-") && setActiveVideo(v)}
                  className="group flex flex-col justify-end rounded-2xl border border-white/10 bg-black/30 p-3 text-left transition hover:border-amber-400/40"
                >
                  <div className="mb-2 flex items-baseline justify-between">
                    <span className="text-lg font-extrabold text-amber-300">
                      {v.views.toLocaleString()}
                    </span>
                    <span className="text-[11px] text-rose-300">❤️ {v.likes}</span>
                  </div>
                  <div className="h-20 w-full flex items-end rounded-lg bg-white/5 p-1">
                    <div
                      style={{ height: `${pct}%` }}
                      className="w-full rounded-md bg-gradient-to-t from-amber-500 to-rose-400 transition-all group-hover:brightness-110"
                    />
                  </div>
                  <p className="mt-2 truncate text-[11px] font-medium text-slate-300">
                    {v.title}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Simple 4-Step Guide + Competitor Channel Analyzer */}
      <section className="mb-8 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <h2 className="mb-3 text-base font-bold text-amber-200">
            📌 કેવી રીતે વાપરવું (Simple 4-Step Flow)
          </h2>
          <ol className="space-y-2 text-xs text-slate-300">
            <li><span className="font-bold text-white">1. 🎬 Local Mac Studio:</span> Mac પર Remotion + Python વડે 1080×1920 2D કાર્ટૂન વીડિયો બને છે.</li>
            <li><span className="font-bold text-white">2. 📅 Auto-Schedule:</span> <code>schedule_local_video.py</code> વડે વીડિયો અહીં <b>Scheduled Queue</b> માં ઉમેરાય છે.</li>
            <li><span className="font-bold text-white">3. ▶ Watch &amp; Check:</span> ઉપર Queue માં વીડિયો ચલાવીને જોઈ લો અથવા જરૂર હોય તો <b>Remove</b> કરો.</li>
            <li><span className="font-bold text-white">4. 🚀 Auto-Publish:</span> Scheduled વીડિયો <b>7:30 AM / 6:30 PM IST</b> પર આપમેળે YouTube Shorts પર upload થશે.</li>
          </ol>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/5 p-6 space-y-3">
          <h2 className="text-base font-bold text-amber-200">
            🔍 Competitor Channel Analyzer (YouTube)
          </h2>
          <div className="flex gap-2">
            <input
              value={compHandle}
              onChange={(e) => setCompHandle(e.target.value)}
              placeholder="@ChannelHandle અથવા Channel URL નાખો..."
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
                <span>👥 {compData.channel.subscribers.toLocaleString()}</span>
                <span>👁 {compData.channel.totalViews.toLocaleString()}</span>
                <span>🎬 {compData.channel.videoCount} videos</span>
              </div>
              <div className="max-h-40 space-y-1.5 overflow-y-auto">
                {compData.videos.slice(0, 5).map((cv) => (
                  <div key={cv.id} className="rounded-lg bg-black/25 p-2">
                    <p className="truncate font-semibold text-white">{cv.title}</p>
                    <p className="text-[11px] text-slate-400">
                      👁 {cv.views.toLocaleString()} • ❤️ {cv.likes.toLocaleString()} • {cv.publishedAt}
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

      {/* Video Gallery (Watch Directly Inside Dashboard!) */}
      <section className="mb-8 grid gap-6 lg:grid-cols-2">
        {/* YouTube Shorts Gallery */}
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">YouTube Shorts (Click to Watch)</h2>
            <span className="text-xs text-purple-200/60">
              {data?.youtube.mode === "demo" ? "Sample Preview" : data?.youtube.mode === "error" ? "Error" : "Live"}
            </span>
          </div>
          {data?.youtube.error && (
            <p className="mb-3 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
              {data.youtube.error}
            </p>
          )}
          <div className="space-y-3">
            {(data?.youtube.recentVideos || []).map((v) => {
              const isReal = !v.id.startsWith("demo-");
              return (
                <div
                  key={v.id}
                  className="flex items-center gap-4 rounded-xl border border-white/10 bg-black/30 p-3 transition hover:border-amber-400/40"
                >
                  {isReal ? (
                    <img
                      src={`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`}
                      alt={v.title}
                      className="h-20 w-14 shrink-0 rounded-lg object-cover ring-1 ring-white/15"
                    />
                  ) : (
                    <div className="flex h-20 w-14 shrink-0 items-center justify-center rounded-lg bg-purple-900/50 text-xl">
                      🎬
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-amber-100">{v.title}</p>
                    <div className="mt-1.5 flex flex-wrap gap-3 text-xs text-purple-200/80">
                      <span>👁 {v.views.toLocaleString()}</span>
                      <span>❤️ {v.likes.toLocaleString()}</span>
                      <span>💬 {v.comments.toLocaleString()}</span>
                      <span className="text-purple-300/50">{v.publishedAt}</span>
                    </div>
                  </div>
                  {isReal && (
                    <button
                      onClick={() => setActiveVideo(v)}
                      className="shrink-0 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white shadow transition hover:bg-rose-500"
                    >
                      ▶ Watch
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Instagram Reels Gallery */}
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Instagram Reels (@GujjuToons)</h2>
            <span className="text-xs text-purple-200/60">
              {data?.instagram.mode === "demo" ? "Sample Preview" : "Live"}
            </span>
          </div>
          <div className="space-y-3">
            {(data?.instagram.recentReels || []).map((v) => (
              <div
                key={v.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/30 p-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-pink-100">{v.title}</p>
                  <div className="mt-1.5 flex gap-4 text-xs text-purple-200/80">
                    {v.views > 0 && <span>▶ {v.views.toLocaleString()}</span>}
                    <span>❤️ {v.likes.toLocaleString()}</span>
                    <span>💬 {v.comments.toLocaleString()}</span>
                    <span className="text-purple-300/50">{v.publishedAt}</span>
                  </div>
                </div>
                {v.url && (
                  <a
                    href={v.url}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 rounded-xl bg-pink-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-pink-500"
                  >
                    ↗ Open
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Facebook Page Videos/Reels Gallery */}
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Facebook Page ({data?.facebook?.pageName || "Gujju Toons"})</h2>
            <span className="text-xs text-purple-200/60">
              {data?.facebook?.mode === "live" ? "Live" : data?.facebook?.mode === "error" ? "Error" : "Ready"}
            </span>
          </div>
          {(data?.facebook?.recentVideos || []).length === 0 ? (
            <p className="text-xs text-purple-200/60">
              {data?.facebook?.error ? `Facebook API: ${data.facebook.error}` : "હજી સુધી Facebook Page પર કોઈ Reels/Videos નથી."}
            </p>
          ) : (
            <div className="space-y-3">
              {(data?.facebook?.recentVideos || []).map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/30 p-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-sky-100">{v.title}</p>
                    <div className="mt-1.5 flex gap-4 text-xs text-purple-200/80">
                      {v.views > 0 && <span>▶ {v.views.toLocaleString()}</span>}
                      <span className="text-purple-300/50">{v.publishedAt}</span>
                    </div>
                  </div>
                  {v.url && (
                    <a
                      href={v.url}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-sky-500"
                    >
                      ↗ Open
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Story Catalog + Cloud Actions Status */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <h2 className="mb-4 text-lg font-bold text-white">Story Pipeline (`stories/*.json`)</h2>
          {triggerMsg && (
            <p className="mb-3 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              {triggerMsg}
            </p>
          )}
          <div className="space-y-3">
            {(data?.stories || []).map((s) => {
              const titlePrefix = s.title.slice(0, 14);
              const ytPrefix = (s.youtubeTitle || s.title).slice(0, 16);
              const isPublished = (data?.youtube.recentVideos || []).some(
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
                      ✅ Published
                    </span>
                  ) : (
                    <span className="shrink-0 rounded-xl border border-slate-500/40 bg-slate-500/15 px-3.5 py-1.5 text-xs font-semibold text-slate-300">
                      🖥 Local Render Only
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
              Vercel → Settings → Environment Variables માં <code>GITHUB_PAT</code> ઉમેરો એટલે અહીં Scheduled Publish નો live status દેખાશે.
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
              🕒 Scheduled: {previewMp4.scheduledFor || "Next 7:30 AM / 6:30 PM IST"}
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
                  ▶ Watch Directly in YouTube App ↗
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
