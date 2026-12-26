export interface StoryInputPayload {
  title?: string;
  topic?: string;
  script?: string;
  category?: string;
  duration?: number;
  characters?: string[];
  aspectRatio?: string;
  fps?: number;
  voiceId?: string;
  voiceSpeed?: string;
  includeOutro?: boolean;
  showCornerLogo?: boolean;
  subtitles?: Record<string, unknown>;
}

const CATEGORY_DEFAULTS: Record<
  string,
  { environment: string; timeOfDay: string; weather: string; mood: string; voiceStyle: string; defaultCharacters: string[] }
> = {
  devotional: { environment: "temple", timeOfDay: "dawn", weather: "petals", mood: "devotional", voiceStyle: "devotional", defaultCharacters: ["sadhu", "village_woman", "boy"] },
  mythology: { environment: "temple", timeOfDay: "divine", weather: "sparkles", mood: "devotional", voiceStyle: "devotional", defaultCharacters: ["krishna", "sadhu"] },
  historical: { environment: "palace", timeOfDay: "day", weather: "dust", mood: "historical", voiceStyle: "storyteller", defaultCharacters: ["king_vikram", "village_man"] },
  vikram_vetal: { environment: "night_jungle", timeOfDay: "night", weather: "fireflies", mood: "suspense", voiceStyle: "suspense", defaultCharacters: ["king_vikram", "vetal"] },
  moral: { environment: "village", timeOfDay: "day", weather: "dust", mood: "emotional", voiceStyle: "storyteller", defaultCharacters: ["boy", "elder_woman"] },
  kids: { environment: "village", timeOfDay: "day", weather: "petals", mood: "happy", voiceStyle: "kids", defaultCharacters: ["boy", "girl"] },
  village: { environment: "village", timeOfDay: "dawn", weather: "dust", mood: "emotional", voiceStyle: "storyteller", defaultCharacters: ["farmer", "village_woman"] },
  inspirational: { environment: "farm", timeOfDay: "dawn", weather: "sparkles", mood: "inspirational", voiceStyle: "storyteller", defaultCharacters: ["boy", "village_man"] },
  real_life: { environment: "village", timeOfDay: "day", weather: "clear", mood: "emotional", voiceStyle: "emotional", defaultCharacters: ["village_man", "village_woman"] },
  suspense: { environment: "forest", timeOfDay: "night", weather: "rain", mood: "suspense", voiceStyle: "suspense", defaultCharacters: ["village_man", "king_vikram"] },
  comedy: { environment: "market", timeOfDay: "day", weather: "clear", mood: "happy", voiceStyle: "storyteller", defaultCharacters: ["village_man", "boy"] },
};

const CHARACTER_PRESETS: Record<string, Record<string, unknown>> = {
  sadhu: { id: "sadhu", name: "સંત મહારાજ", archetype: "sadhu", skinTone: "#d99b6c", hairColor: "#2a1b12", primaryColor: "#e67e22", secondaryColor: "#d35400", accentColor: "#f7dc6f", hasTurban: true, hasTilak: true, hasMala: true, accessory: "staff", scale: 1.05 },
  village_man: { id: "village_man", name: "ગામવાસી ભાઈ", archetype: "village_man", skinTone: "#d69464", hairColor: "#1f1510", primaryColor: "#f4f1ea", secondaryColor: "#1e7e4f", accentColor: "#1b6b43", hasMustache: true, hasTurban: true, hasTilak: true, scale: 1.0 },
  village_woman: { id: "village_woman", name: "ગામવાસી બહેન", archetype: "village_woman", skinTone: "#d8986b", hairColor: "#1b120e", primaryColor: "#8b3a3a", secondaryColor: "#c9a86a", accentColor: "#e74c3c", hasSari: true, hasBindi: true, scale: 0.96 },
  elder_woman: { id: "elder_woman", name: "વૃદ્ધ માજી", archetype: "village_woman", skinTone: "#cf8e63", hairColor: "#c8c4bc", primaryColor: "#d7ccc8", secondaryColor: "#8d6e63", accentColor: "#b71c1c", hasSari: true, hasBindi: true, accessory: "pot", scale: 0.93 },
  boy: { id: "boy", name: "નાનો બાળક", archetype: "boy", skinTone: "#d99a6c", hairColor: "#1d140f", primaryColor: "#efe6d5", secondaryColor: "#8d7b68", accentColor: "#d35400", scale: 0.74 },
  girl: { id: "girl", name: "નાની બાળકી", archetype: "girl", skinTone: "#dda073", hairColor: "#1d140f", primaryColor: "#e91e63", secondaryColor: "#ffd54f", accentColor: "#ff8f00", hasBindi: true, scale: 0.72 },
  farmer: { id: "farmer", name: "ખેડૂત", archetype: "village_man", skinTone: "#c68255", hairColor: "#211712", primaryColor: "#f5efe6", secondaryColor: "#b9770e", accentColor: "#7e5109", hasMustache: true, hasTurban: true, accessory: "staff", scale: 1.0 },
  king_vikram: { id: "king_vikram", name: "રાજા વિક્રમ", archetype: "king", skinTone: "#d8986a", hairColor: "#1a110d", primaryColor: "#8e1c24", secondaryColor: "#f1c40f", accentColor: "#d4ac0d", hasCrown: true, hasMustache: true, accessory: "sword", scale: 1.06 },
  vetal: { id: "vetal", name: "વેતાળ", archetype: "vetal", skinTone: "#8e9aaf", hairColor: "#cfd8dc", primaryColor: "#37474f", secondaryColor: "#90a4ae", accentColor: "#ff5252", scale: 0.95 },
  krishna: { id: "krishna", name: "ભગવાન શ્રીકૃષ્ણ", archetype: "deity", skinTone: "#5dade2", hairColor: "#14141c", primaryColor: "#f4d03f", secondaryColor: "#8e44ad", accentColor: "#2ecc71", hasCrown: true, hasPeacockFeather: true, hasTilak: true, hasMala: true, scale: 1.08 },
  hanuman: { id: "hanuman", name: "શ્રી હનુમાનજી", archetype: "hanuman", skinTone: "#e59866", hairColor: "#2c1810", primaryColor: "#f39c12", secondaryColor: "#c0392b", accentColor: "#f7dc6f", hasCrown: true, hasTilak: true, hasMala: true, accessory: "gada", scale: 1.12 },
};

function detectEnvironment(text: string, fallback: string): string {
  if (/મંદિર|દર્શન|આરતી|પૂજા|દેવ|હનુમાન|કૃષ્ણ|અંબા/.test(text)) return "temple";
  if (/મહેલ|રાજા|રાજકુમાર|દરબાર|સિંહાસન/.test(text)) return "palace";
  if (/જંગલ|વૃક્ષ|સિંહ|અંધારી રાત|વેતાળ/.test(text)) return /રાત|વેતાળ/.test(text) ? "night_jungle" : "forest";
  if (/નદી|પાણી|તળાવ|કૂવો/.test(text)) return "river";
  if (/ખેતર|વરસાદ|પાક|દુષ્કાળ/.test(text)) return "farm";
  if (/બજાર|દુકાન|શેઠ/.test(text)) return "market";
  if (/આશ્રમ|ashram/i.test(text)) return "ashram";
  return fallback;
}

function detectEmotion(text: string): string {
  if (/ભૂખ|દુઃખ|દુષ્કાળ|રડ|ચિંતા|બિચાર|હાલત/.test(text)) return "sad";
  if (/પ્રાર્થના|ભગવાન|દિવ્ય|આશીર્વાદ|શ્રદ્ધા|ભક્તિ|પ્રભુ/.test(text)) return "devotion";
  if (/અચાનક|ચમત્કાર|ડર|ભય|જોખમ|સાપ|સિંહ/.test(text)) return "surprise";
  if (/ખુશ|આનંદ|હસ|સ્મિત|મિત્ર|ન્યાય/.test(text)) return "happy";
  if (/ગુસ્સો|ક્રોધ/.test(text)) return "anger";
  return "smiling";
}

function detectAction(text: string, emotion: string): string {
  if (/પ્રાર્થના|નમન|પ્રણામ|હાથ જોડી/.test(text)) return "praying";
  if (/ચાલ|જાય|પહોંચ|નીકળ|આવ/.test(text)) return "walking";
  if (/આશીર્વાદ|પ્રગટ|વરદાન/.test(text)) return "blessing";
  if (/બોલ|કહ|પૂછ|સંભળાવ|ફેંસલો|ન્યાય/.test(text)) return "speaking";
  if (/બેઠો|બેસી/.test(text)) return "sitting";
  return emotion === "devotion" ? "praying" : "standing";
}

function splitScriptIntoClauses(script: string, targetScenes: number): string[] {
  const lines = script
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#") && !/^visual:/i.test(l) && !/^duration:/i.test(l))
    .map((l) => l.replace(/^(?:🎙️|🎥)?\s*(?:Voice Over|Narrator|સૂત્રધાર|વોઇસઓવર)\s*:\s*/i, "").replace(/^["“”]+|["“”]+$/g, ""));

  if (lines.length >= 2) return lines;
  const sentences = script
    .split(/[।.!?]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (sentences.length >= 2) return sentences;
  return Array.from({ length: Math.max(1, targetScenes) }, () => script.trim());
}

export function generateStorySpecTS(payload: StoryInputPayload) {
  const cat = payload.category && CATEGORY_DEFAULTS[payload.category] ? payload.category : "devotional";
  const defaults = CATEGORY_DEFAULTS[cat];
  const targetDuration = Number(payload.duration || 60);
  const includeOutro = payload.includeOutro !== false;
  const budget = Math.max(15, targetDuration - (includeOutro ? 10 : 0));
  const approxScenes = Math.max(4, Math.min(10, Math.round(budget / 8.5)));

  const scriptText = (payload.script || "").trim();
  const clauses = scriptText
    ? splitScriptIntoClauses(scriptText, approxScenes)
    : [
        `${payload.topic ? `${payload.topic}ની આ વાર્તામાં, ` : ""}એક નાનકડા ગામમાં સૌ લોકો શાંતિથી રહેતા હતા.`,
        "થોડા સમય પછી ગામ પર એક મોટી કસોટી આવી પડી અને સૌ ચિંતામાં મુકાઈ ગયા.",
        "ત્યારે સાચી સમજણ, ધીરજ અને શ્રદ્ધાથી સૌએ સાચો રસ્તો શોધી કાઢ્યો.",
        "અંતે સત્ય અને સારા કર્મનો વિજય થયો અને સૌના જીવનમાં ખુશી છવાઈ ગઈ.",
      ];

  const charIds = payload.characters && payload.characters.length > 0 ? payload.characters.slice(0, 3) : defaults.defaultCharacters;
  const cameraCycle = ["wide_reveal", "slow_zoom_in", "pan_right", "closeup", "pan_left", "slow_zoom_out"];
  const perSceneSec = Number((budget / Math.max(1, clauses.length)).toFixed(2));

  const scenes = clauses.map((clause, idx) => {
    const env = detectEnvironment(clause, defaults.environment);
    const emo = detectEmotion(clause);
    const act = detectAction(clause, emo);
    const xPositions = charIds.length === 1 ? [540] : charIds.length === 2 ? [350, 730] : [250, 540, 830];
    const characters = charIds.map((cid, posIdx) => ({
      characterId: cid,
      x: xPositions[posIdx],
      y: 1290,
      scale: Number((CHARACTER_PRESETS[cid]?.scale as number) || 1),
      view: posIdx % 2 === 0 ? "threeQuarter" : "front",
      action: posIdx === 0 ? act : emo === "devotion" ? "praying" : "standing",
      expression: emo,
      flipX: posIdx === 1 && charIds.length >= 2,
    }));

    return {
      id: `scene_${idx + 1}`,
      title: `દૃશ્ય ${idx + 1}`,
      durationSec: perSceneSec,
      environment: env,
      timeOfDay: /પ્રગટ|દિવ્ય/.test(clause) ? "divine" : defaults.timeOfDay,
      weather: /વરસાદ/.test(clause) ? "rain" : /દિવ્ય/.test(clause) ? "sparkles" : defaults.weather,
      camera: cameraCycle[idx % cameraCycle.length],
      emotion: emo,
      narration: clause,
      characters,
      sfx: [{ type: env === "temple" ? "temple_bell" : "wind", atSec: 0.35, volume: 0.42 }],
      transition: idx > 0 ? "crossfade" : "none",
    };
  });

  const aspectRatio = payload.aspectRatio || "9:16";
  const dims =
    aspectRatio === "16:9"
      ? { width: 1920, height: 1080 }
      : aspectRatio === "1:1"
      ? { width: 1080, height: 1080 }
      : { width: 1080, height: 1920 };

  const id = `story_${Math.random().toString(36).slice(2, 10)}`;

  return {
    id,
    title: (payload.title || "ગુજરાતી વાર્તા").trim(),
    topic: (payload.topic || "").trim(),
    category: cat,
    mood: defaults.mood,
    aspectRatio,
    width: dims.width,
    height: dims.height,
    fps: Number(payload.fps || 30),
    targetDurationSec: targetDuration,
    voice: {
      voiceId: payload.voiceId || "gu-IN-NiranjanNeural",
      rate: payload.voiceSpeed || "+22%",
      style: defaults.voiceStyle,
    },
    branding: {
      brandName: "Gujju Toons",
      handle: "@GujjuToons",
      logoPath: "logo.png",
      showCornerLogo: payload.showCornerLogo !== false,
      cornerPosition: "top-right",
      includeOutro,
      outroNarration:
        "આવી જ અવનવી અને રસપ્રદ વાર્તાઓ જોવા માટે આજે જ Gujju Toons ને ફોલો કરો. અને હા, વાર્તા ગમી હોય તો લાઈક અને શેર કરવાનું ભૂલતા નહીં.",
    },
    subtitles: payload.subtitles || {
      backgroundColor: "#f6e7c8",
      borderColor: "#c9a86a",
      textColor: "#24160e",
      highlightColor: "#c62828",
      fontSize: 48,
      bottomOffset: 230,
      maxLines: 2,
    },
    characters: CHARACTER_PRESETS,
    scenes,
  };
}
