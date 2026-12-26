# Gujju Toons 2D Animation Engine — Architecture & Quality Benchmark

## 1. Visual Comparison: Current Output vs. Reference Video

| Dimension | Previous (`mini_salangpur` / `hf-*`) | Reference Benchmark (`Salangpur` 2D) | Target Upgrade (`video-engine/` + `engine/`) |
|---|---|---|---|
| **Rendering Engine** | HyperFrames HTML/GSAP static shapes | Layered 2D rigged vector puppets + particles | **Remotion 4** (deterministic 30fps MP4) + SVG Skeletal Rigging + GSAP/frame-synced kinematics + Canvas particles |
| **Character Design** | Basic geometric primitives (circles/cones) | Outlined 2D cartoon characters, layered traditional Gujarati attire, expressive faces, jointed limbs | Modular `CharacterRig` with persistent IDs, 4 view angles (`front`, `side`, `threeQuarter`, `back`), 9 facial expressions, 8+ actions |
| **Backgrounds** | Flat colored rectangles & simple gradients | Multi-layered sky, sunbeams, huts, temple arches, wells, trees, cracked earth/grass, vignette | 6-layer `EnvironmentStage` (sky, distant, midground, foreground, lighting/sunbeams, Canvas particles) across 8+ environment presets |
| **Animation** | Mostly static + basic pan/zoom | Eye blinking, lip-sync, breathing, hand gestures, walking, pranam, swaying trees, flickering diyas | Deterministic frame-driven breathing, blinking, viseme lip-sync, walk cycle, arm IK/FK poses, camera pan/zoom/track |
| **Subtitles** | Dark box (`#000`) with yellow text | Cream parchment banner (`#f5e6c4`), dark brown text, **word-by-word red highlight** | `CreamSubtitle` component with `Noto Sans Gujarati` Bold, max 2 lines, word-level Edge TTS / Faster-Whisper sync |
| **Audio & SFX** | Voiceover + outro only | Gujarati narrator + mood music (ducked) + SFX (bells, wind, rain, sparkles) | `engine/voice_and_subtitles.py` + `engine/audio_mixer.py` (procedural + royalty-free music/SFX, FFmpeg `sidechaincompress`/ducking, `-14 LUFS`) |
| **Dashboard** | Analytics + Cloud Publish only | N/A | Upgraded Next.js `dashboard/` with Story Studio (script, category, duration, characters, voice, music, subtitles, logo, per-scene preview/regenerate, MP4 render & download) |

## 2. Module Layout

```text
video-editor/
├── engine/                       # Python automation: story, TTS, Whisper/Edge word-timing, SFX & audio mix
│   ├── story_generator.py        # Screenplay & scene JSON builder (11 categories, 30s-3m+)
│   ├── voice_and_subtitles.py    # Edge TTS (WordBoundary) / Faster-Whisper / custom audio + loudnorm
│   ├── audio_mixer.py            # Procedural/local mood BGM + SFX + automatic voice ducking
│   └── run_studio.py             # End-to-end CLI pipeline (Story JSON -> Audio -> Remotion MP4)
├── video-engine/                 # Remotion + React + TypeScript 2D Cartoon Renderer
│   ├── src/
│   │   ├── types/story.ts        # Strongly-typed Story, Scene, Character, Subtitle, Camera schema
│   │   ├── characters/           # Reusable Character Registry, SVG Skeletal Rig, Expressions, Actions
│   │   ├── environments/         # Layered 2D Backgrounds (Temple, Village, Forest, Palace, River, Night)
│   │   ├── components/           # CreamSubtitle, CanvasParticles, CameraRig, SceneTransition, GujjuToonsOutro
│   │   ├── compositions/         # StoryComposition (9:16, 16:9, 1:1) + ScenePreview
│   │   └── Root.tsx              # Remotion entry
│   └── scripts/render.mjs        # Programmatic Remotion bundler + renderer with caching & per-scene mode
├── dashboard/                    # Next.js 15 Dashboard (Analytics + Story Studio UI + API routes)
└── assets/gujju_toons_logo.png   # Original Gujju Toons logo (preserved untouched)
```
