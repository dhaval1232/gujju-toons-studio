"use client";

import { useEffect, useRef, useState } from "react";

interface CloudVideoItem {
  name: string;
  url: string;
  sizeMb: number;
  updatedAt: string;
}

interface SceneDraft {
  id: string;
  title: string;
  durationSec: number;
  environment: string;
  timeOfDay: string;
  weather: string;
  camera: string;
  emotion: string;
  narration: string;
}

interface StorySpecDraft {
  id: string;
  title: string;
  category: string;
  mood: string;
  aspectRatio: string;
  fps: number;
  scenes: SceneDraft[];
}

const CATEGORIES = [
  { id: "devotional", label: "Devotional (ભક્તિ)" },
  { id: "mythology", label: "Hindu Mythology (પૌરાણિક)" },
  { id: "historical", label: "Historical (ઐતિહાસિક)" },
  { id: "vikram_vetal", label: "Vikram Vetal (વિક્રમ-વેતાળ)" },
  { id: "moral", label: "Moral Story (બોધકથા)" },
  { id: "kids", label: "Kids Story (બાળવાર્તા)" },
  { id: "village", label: "Village Story (ગામડાની વાત)" },
  { id: "inspirational", label: "Inspirational (પ્રેરણાદાયક)" },
  { id: "real_life", label: "Real-Life (વાસ્તવિક)" },
  { id: "suspense", label: "Suspense (રહસ્યમય)" },
  { id: "comedy", label: "Comedy (હાસ્ય)" },
];

const CHARACTERS = [
  { id: "sadhu", label: "સંત મહારાજ (Sadhu)" },
  { id: "village_man", label: "ગામવાસી (Village Man)" },
  { id: "village_woman", label: "ગામવાસી બહેન (Woman)" },
  { id: "elder_woman", label: "વૃદ્ધ માજી (Elder Woman)" },
  { id: "boy", label: "નાનો બાળક (Boy)" },
  { id: "girl", label: "નાની બાળકી (Girl)" },
  { id: "farmer", label: "ખેડૂત (Farmer)" },
  { id: "king_vikram", label: "રાજા વિક્રમ (King Vikram)" },
  { id: "vetal", label: "વેતાળ (Vetal)" },
  { id: "krishna", label: "શ્રીકૃષ્ણ (Krishna)" },
  { id: "hanuman", label: "હનુમાનજી (Hanuman)" },
];

const ENVIRONMENTS = ["temple", "village", "forest", "night_jungle", "palace", "river", "farm", "market", "ashram"];
const CAMERAS = ["wide_reveal", "slow_zoom_in", "slow_zoom_out", "pan_left", "pan_right", "closeup"];
const WEATHERS = ["clear", "dust", "petals", "rain", "fireflies", "sparkles"];

export default function StoryStudioPanel() {
  const [title, setTitle] = useState("સાચી શ્રદ્ધાનો ચમત્કાર");
  const [topic, setTopic] = useState("ગામમાં દુષ્કાળ અને સંતની કૃપા");
  const [script, setScript] = useState("");
  const [category, setCategory] = useState("devotional");
  const [duration, setDuration] = useState(60);
  const [selectedChars, setSelectedChars] = useState<string[]>([]);
  const [voiceId, setVoiceId] = useState("gu-IN-NiranjanNeural");
  const [voiceSpeed, setVoiceSpeed] = useState("+22%");
  const [aspectRatio, setAspectRatio] = useState("9:16");
  const [fps, setFps] = useState(30);
  const [includeOutro, setIncludeOutro] = useState(true);
  const [showCornerLogo, setShowCornerLogo] = useState(true);
  const [subBg, setSubBg] = useState("#f6e7c8");
  const [subHighlight, setSubHighlight] = useState("#c62828");

  const [spec, setSpec] = useState<StorySpecDraft | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [publishYoutube, setPublishYoutube] = useState(false);
  const [cloudUrl, setCloudUrl] = useState<string | null>(null);
  const [cloudVideos, setCloudVideos] = useState<CloudVideoItem[]>([]);
  const [queueMap, setQueueMap] = useState<Record<string, { status: string; title?: string }>>({});
  const scenesRef = useRef<HTMLDivElement | null>(null);

  const loadCloudVideos = async () => {
    try {
      const [vRes, qRes] = await Promise.all([
        fetch("/api/studio/cloud-render?list=1"),
        fetch("/api/studio/cloud-queue"),
      ]);
      const vJson = await vRes.json();
      const qJson = await qRes.json();
      if (vJson.ok && Array.isArray(vJson.videos)) setCloudVideos(vJson.videos);
      if (qJson.ok && qJson.items) setQueueMap(qJson.items);
    } catch {
      // ignore
    }
  };

  const handleQueueAction = async (
    action: "approve" | "reject" | "regenerate",
    videoName: string
  ) => {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(
      action === "approve"
        ? `✅ Approving ${videoName} for scheduled upload...`
        : action === "reject"
        ? `❌ Rejecting ${videoName} (will not publish)...`
        : `🔄 Deleting ${videoName} and starting fresh render...`
    );
    try {
      const res = await fetch("/api/studio/cloud-queue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          videoName,
          title,
          spec: action === "regenerate" ? spec : undefined,
        }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error);
      if (json.items) setQueueMap(json.items);
      if (action === "regenerate") {
        setCloudVideos((prev) => prev.filter((v) => v.name !== videoName));
        setStatusMsg(
          json.dispatched
            ? `🔄 Deleted ${videoName} and started a new Cloud Render! Check back in ~3 min.`
            : `🗑 Deleted ${videoName}. Generate a story above & click Cloud Render to make a new one.`
        );
      } else if (action === "approve") {
        setStatusMsg(`✅ ${videoName} Approved! It will auto-upload on the next schedule (7:30 AM / 6:30 PM).`);
      } else {
        setStatusMsg(`❌ ${videoName} Rejected — it will NOT be published.`);
      }
    } catch (e: unknown) {
      setErrorMsg(e instanceof Error ? e.message : String(e));
      setStatusMsg(null);
    } finally {
      setBusy(false);
    }
  };

  const uploadNow = async (videoName: string, savedTitle?: string) => {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(`🚀 Uploading ${videoName} to YouTube Shorts right now...`);
    try {
      const res = await fetch("/api/studio/cloud-publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoName, title: savedTitle || title }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error);
      setStatusMsg(`✅ Upload started for ${videoName}! It will appear on YouTube Shorts in ~1 min.`);
    } catch (e: unknown) {
      setErrorMsg(e instanceof Error ? e.message : String(e));
      setStatusMsg(null);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    loadCloudVideos();
  }, []);

  const toggleChar = (id: string) => {
    setSelectedChars((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : prev.length < 3 ? [...prev, id] : prev
    );
  };

  const generateStory = async () => {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg("Generating structured Gujarati screenplay & scenes...");
    try {
      const res = await fetch("/api/studio/generate-story", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          topic,
          script,
          category,
          duration,
          characters: selectedChars,
          aspectRatio,
          fps,
          voiceId,
          voiceSpeed,
          includeOutro,
          showCornerLogo,
          subtitles: {
            backgroundColor: subBg,
            borderColor: "#c9a86a",
            textColor: "#24160e",
            highlightColor: subHighlight,
            fontSize: 48,
            bottomOffset: 230,
            maxLines: 2,
          },
        }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error);
      setSpec(json.spec);
      setStatusMsg(`Generated ${json.spec.scenes.length} scenes ready for audio & rendering.`);
      setTimeout(() => {
        scenesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 120);
    } catch (e: unknown) {
      setErrorMsg(e instanceof Error ? e.message : String(e));
      setStatusMsg(null);
    } finally {
      setBusy(false);
    }
  };

  const runCloudRender = async () => {
    if (!spec) {
      setErrorMsg("Please click 'Generate Story & Scenes' first.");
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    setCloudUrl(null);
    setStatusMsg("☁️ Dispatching GitHub Actions Cloud Render (takes ~2-3 min)...");
    try {
      const res = await fetch("/api/studio/cloud-render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spec, publishYoutube }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error);
      setCloudUrl(json.actionsUrl);
      setStatusMsg(
        `☁️ Cloud Render started for ${spec.id}! Checking status automatically every 10s...`
      );

      // Poll GitHub Actions status
      const poll = setInterval(async () => {
        try {
          const stRes = await fetch(`/api/studio/cloud-render?storyId=${encodeURIComponent(spec.id)}`);
          const st = await stRes.json();
          if (st.htmlUrl) setCloudUrl(st.htmlUrl);
          if (st.status === "completed") {
            clearInterval(poll);
            if (st.conclusion === "success" && st.downloadUrl) {
              setVideoUrl(st.downloadUrl);
              setStatusMsg(
                publishYoutube
                  ? "✅ Cloud Render complete & uploaded to YouTube Shorts! Download MP4 below."
                  : "✅ Cloud Render complete! Watch or Download MP4 below."
              );
            } else {
              setErrorMsg(`Cloud Render finished with status: ${st.conclusion}`);
            }
          } else {
            setStatusMsg(`☁️ Cloud Render status: ${st.status}...`);
          }
        } catch {
          // ignore transient poll error
        }
      }, 10_000);
    } catch (e: unknown) {
      setErrorMsg(e instanceof Error ? e.message : String(e));
      setStatusMsg(null);
    } finally {
      setBusy(false);
    }
  };

  const runRender = async (mode: "full" | "audio" | "scene", sceneId?: string) => {
    if (!spec) {
      setErrorMsg("Please click 'Generate Story' first.");
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(
      mode === "audio"
        ? "Synthesizing Gujarati voiceover, word timings & ducked BGM..."
        : mode === "scene"
        ? `Rendering preview for ${sceneId}...`
        : "Rendering full 2D cartoon MP4 via Remotion + FFmpeg (this may take 1-2 min)..."
    );
    try {
      const res = await fetch("/api/studio/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spec, mode, sceneId }),
      });
      const json = await res.json();
      if (!json.ok) {
        if (res.status === 400 && mode === "full") {
          setBusy(false);
          await runCloudRender();
          return;
        }
        throw new Error(json.error);
      }
      if (mode !== "audio" && json.downloadUrl) {
        setVideoUrl(`${json.downloadUrl}&t=${Date.now()}`);
      }
      setStatusMsg(
        mode === "audio"
          ? "Voiceover, subtitles & mood audio mixed successfully!"
          : `Render complete: ${json.file}`
      );
    } catch (e: unknown) {
      setErrorMsg(e instanceof Error ? e.message : String(e));
      setStatusMsg(null);
    } finally {
      setBusy(false);
    }
  };

  const updateScene = (idx: number, patch: Partial<SceneDraft>) => {
    if (!spec) return;
    const next = [...spec.scenes];
    next[idx] = { ...next[idx], ...patch };
    setSpec({ ...spec, scenes: next });
  };

  return (
    <div className="space-y-6">
      {/* Configuration Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-white/10 bg-white/5 p-6 space-y-4">
          <h2 className="text-lg font-bold text-amber-200">1. Gujarati Story &amp; Script</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-purple-200/70 mb-1">Story Title</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-purple-200/70 mb-1">Topic / Moral</label>
              <input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-purple-200/70 mb-1">
              Full Gujarati Script (leave blank to auto-generate from topic)
            </label>
            <textarea
              rows={5}
              value={script}
              onChange={(e) => setScript(e.target.value)}
              placeholder="અહીં ગુજરાતી વાર્તાની સ્ક્રિપ્ટ લખો..."
              className="w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-sm text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-purple-200/70 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#1b0f32] px-2.5 py-2 text-xs text-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-purple-200/70 mb-1">Duration (sec)</label>
              <input
                type="number"
                min={20}
                max={300}
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>
          <details className="rounded-xl border border-white/10 bg-black/20 p-3">
            <summary className="cursor-pointer text-xs font-semibold text-amber-200/90">
              ⚙️ Advanced: Format, FPS &amp; Manual Characters (Auto-detected from script by default)
            </summary>
            <div className="mt-3 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-purple-200/70 mb-1">Format</label>
                  <select
                    value={aspectRatio}
                    onChange={(e) => setAspectRatio(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#1b0f32] px-2.5 py-2 text-xs text-white"
                  >
                    <option value="9:16">9:16 Reels/Shorts</option>
                    <option value="16:9">16:9 YouTube</option>
                    <option value="1:1">1:1 Square</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-purple-200/70 mb-1">FPS</label>
                  <select
                    value={fps}
                    onChange={(e) => setFps(Number(e.target.value))}
                    className="w-full rounded-xl border border-white/15 bg-[#1b0f32] px-2.5 py-2 text-xs text-white"
                  >
                    <option value={30}>30 FPS</option>
                    <option value={24}>24 FPS</option>
                    <option value={60}>60 FPS</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-purple-200/70 mb-2">
                  Override Characters (leave empty for Auto)
                </label>
                <div className="flex flex-wrap gap-2">
                  {CHARACTERS.map((ch) => {
                    const active = selectedChars.includes(ch.id);
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => toggleChar(ch.id)}
                        className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                          active
                            ? "border-amber-400 bg-amber-400/20 text-amber-200"
                            : "border-white/15 bg-black/20 text-purple-200/70"
                        }`}
                      >
                        {ch.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </details>
        </div>

        {/* Voice, Subtitles & Branding */}
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6 space-y-4">
          <h2 className="text-lg font-bold text-amber-200">2. Voice, Subtitles &amp; Branding</h2>
          <div>
            <label className="block text-xs text-purple-200/70 mb-1">Gujarati Voice</label>
            <select
              value={voiceId}
              onChange={(e) => setVoiceId(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-[#1b0f32] px-3 py-2 text-xs text-white"
            >
              <option value="gu-IN-NiranjanNeural">Niranjan (Male Storyteller)</option>
              <option value="gu-IN-DhwaniNeural">Dhwani (Female / Kids)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-purple-200/70 mb-1">Voice Speed</label>
            <select
              value={voiceSpeed}
              onChange={(e) => setVoiceSpeed(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-[#1b0f32] px-3 py-2 text-xs text-white"
            >
              <option value="+10%">Calm (+10%)</option>
              <option value="+16%">Devotional (+16%)</option>
              <option value="+22%">Signature Reel (+22%)</option>
              <option value="+28%">Fast (+28%)</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-purple-200/70 mb-1">Subtitle Paper</label>
              <input type="color" value={subBg} onChange={(e) => setSubBg(e.target.value)} className="h-9 w-full rounded bg-transparent" />
            </div>
            <div>
              <label className="block text-xs text-purple-200/70 mb-1">Active Word</label>
              <input type="color" value={subHighlight} onChange={(e) => setSubHighlight(e.target.value)} className="h-9 w-full rounded bg-transparent" />
            </div>
          </div>
          <div className="space-y-2 pt-2 text-xs">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={showCornerLogo} onChange={(e) => setShowCornerLogo(e.target.checked)} />
              Show Gujju Toons corner watermark
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={includeOutro} onChange={(e) => setIncludeOutro(e.target.checked)} />
              Append animated Gujju Toons Outro
            </label>
            <label className="flex items-center gap-2 text-amber-200">
              <input type="checkbox" checked={publishYoutube} onChange={(e) => setPublishYoutube(e.target.checked)} />
              Auto-Publish to YouTube Shorts after Cloud Render
            </label>
          </div>

          <div className="pt-3 flex flex-col gap-2">
            <button
              onClick={generateStory}
              disabled={busy}
              className="rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-black hover:bg-amber-400 disabled:opacity-50"
            >
              {busy ? "⏳ Generating..." : "✨ Generate Story & Scenes"}
            </button>
            <button
              onClick={() => runRender("audio")}
              disabled={busy || !spec}
              className="rounded-xl border border-cyan-400/40 bg-cyan-500/20 px-4 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/30 disabled:opacity-40"
            >
              🎙️ Generate Voiceover &amp; Mix
            </button>
            <button
              onClick={() => runRender("full")}
              disabled={busy || !spec}
              className="rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-black hover:bg-emerald-400 disabled:opacity-40"
            >
              🎬 Render Final MP4 (Local / Cloud Auto)
            </button>
            <button
              onClick={runCloudRender}
              disabled={busy || !spec}
              className="rounded-xl border border-purple-400/40 bg-purple-500/20 px-4 py-2 text-xs font-semibold text-purple-200 hover:bg-purple-500/30 disabled:opacity-40"
            >
              ☁️ Cloud Render MP4 (GitHub Actions)
            </button>
          </div>
          {cloudUrl && (
            <a
              href={cloudUrl}
              target="_blank"
              rel="noreferrer"
              className="block text-center text-xs text-amber-300 underline"
            >
              ↗ View Live Cloud Render Job on GitHub
            </a>
          )}
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-4 py-3 text-sm text-emerald-200">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-rose-400/30 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* Scene Editor + Video Preview */}
      {spec && (
        <div ref={scenesRef} className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 rounded-2xl border border-white/10 bg-white/5 p-6 space-y-4">
            <h2 className="text-lg font-bold text-amber-200">
              3. Scenes ({spec.scenes.length}) — Edit &amp; Preview Individually
            </h2>
            <div className="space-y-3">
              {spec.scenes.map((sc, idx) => (
                <div key={sc.id} className="rounded-xl border border-white/10 bg-black/25 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-amber-300">
                      Scene {idx + 1}: {sc.title}
                    </span>
                    <button
                      onClick={() => runRender("scene", sc.id)}
                      disabled={busy}
                      className="rounded-lg border border-purple-400/40 bg-purple-500/20 px-3 py-1 text-xs text-purple-200 hover:bg-purple-500/30 disabled:opacity-40"
                    >
                      ▶ Preview Scene
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={sc.narration}
                    onChange={(e) => updateScene(idx, { narration: e.target.value })}
                    className="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs text-white"
                  />
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <select
                      value={sc.environment}
                      onChange={(e) => updateScene(idx, { environment: e.target.value })}
                      className="rounded-lg border border-white/10 bg-[#1b0f32] px-2 py-1.5"
                    >
                      {ENVIRONMENTS.map((env) => (
                        <option key={env} value={env}>
                          Env: {env}
                        </option>
                      ))}
                    </select>
                    <select
                      value={sc.camera}
                      onChange={(e) => updateScene(idx, { camera: e.target.value })}
                      className="rounded-lg border border-white/10 bg-[#1b0f32] px-2 py-1.5"
                    >
                      {CAMERAS.map((cam) => (
                        <option key={cam} value={cam}>
                          Cam: {cam}
                        </option>
                      ))}
                    </select>
                    <select
                      value={sc.weather}
                      onChange={(e) => updateScene(idx, { weather: e.target.value })}
                      className="rounded-lg border border-white/10 bg-[#1b0f32] px-2 py-1.5"
                    >
                      {WEATHERS.map((w) => (
                        <option key={w} value={w}>
                          FX: {w}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 space-y-4">
            <h2 className="text-lg font-bold text-amber-200">4. Rendered Preview</h2>
            {videoUrl ? (
              <div className="space-y-3">
                <video
                  src={videoUrl}
                  controls
                  className="w-full rounded-xl border border-white/15 bg-black"
                />
                <a
                  href={videoUrl}
                  download
                  className="block w-full rounded-xl bg-amber-400 py-2.5 text-center text-sm font-bold text-black hover:bg-amber-300"
                >
                  ⬇ Download MP4
                </a>
              </div>
            ) : (
              <p className="text-xs text-purple-200/70">
                Render a scene or full video to preview and download the MP4 right here.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Always-visible Cloud Rendered Videos Library */}
      <div className="rounded-2xl border border-white/10 bg-white/5 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-amber-200">
            ☁️ Cloud Rendered Videos ({cloudVideos.length})
          </h2>
          <button
            onClick={loadCloudVideos}
            className="rounded-lg border border-white/15 bg-white/5 px-3 py-1 text-xs text-purple-200 hover:bg-white/10"
          >
            ↻ Refresh List
          </button>
        </div>

        {cloudVideos.length === 0 ? (
          <p className="text-xs text-purple-200/70">
            No cloud-rendered MP4s found yet. Click &quot;☁️ Cloud Render MP4&quot; to generate one!
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cloudVideos.map((v) => {
              const qStatus = queueMap[v.name]?.status || "pending";
              const badgeColor =
                qStatus === "approved"
                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                  : qStatus === "rejected"
                  ? "bg-rose-500/20 text-rose-300 border-rose-500/40"
                  : qStatus === "published"
                  ? "bg-sky-500/20 text-sky-300 border-sky-500/40"
                  : "bg-amber-500/20 text-amber-300 border-amber-500/40";
              return (
                <div key={v.name} className="rounded-xl border border-white/10 bg-black/30 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-white truncate">{v.name}</span>
                    <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${badgeColor}`}>
                      {qStatus}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setVideoUrl(v.url)}
                      className="rounded-lg bg-purple-600 py-1.5 text-xs font-semibold text-white hover:bg-purple-500"
                    >
                      ▶ Watch
                    </button>
                    <button
                      onClick={() => handleQueueAction("approve", v.name)}
                      disabled={busy || qStatus === "approved" || qStatus === "published"}
                      className="rounded-lg bg-emerald-600 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-40"
                    >
                      ✅ Approve
                    </button>
                    <button
                      onClick={() => handleQueueAction("reject", v.name)}
                      disabled={busy || qStatus === "rejected" || qStatus === "published"}
                      className="rounded-lg bg-rose-700 py-1.5 text-xs font-bold text-white hover:bg-rose-600 disabled:opacity-40"
                    >
                      ❌ Reject
                    </button>
                    <button
                      onClick={() => handleQueueAction("regenerate", v.name)}
                      disabled={busy}
                      className="rounded-lg bg-amber-500 py-1.5 text-xs font-bold text-black hover:bg-amber-400 disabled:opacity-40"
                    >
                      🔄 Regenerate
                    </button>
                    {qStatus === "approved" && (
                      <button
                        onClick={() => uploadNow(v.name, queueMap[v.name]?.title)}
                        disabled={busy}
                        className="col-span-2 rounded-lg bg-sky-500 py-1.5 text-xs font-bold text-black hover:bg-sky-400 disabled:opacity-40"
                      >
                        🚀 Upload Now to YouTube
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {!spec && videoUrl && (
          <div className="pt-4 max-w-sm">
            <video src={videoUrl} controls className="w-full rounded-xl border border-white/15 bg-black" />
          </div>
        )}
      </div>
    </div>
  );
}
