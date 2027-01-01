export type AspectRatio = "9:16" | "16:9" | "1:1";

export type StoryCategory =
  | "devotional"
  | "mythology"
  | "historical"
  | "vikram_vetal"
  | "moral"
  | "kids"
  | "village"
  | "inspirational"
  | "real_life"
  | "suspense"
  | "comedy";

export type EnvironmentType =
  | "temple"
  | "village"
  | "forest"
  | "night_jungle"
  | "palace"
  | "river"
  | "farm"
  | "market"
  | "ashram";

export type TimeOfDay = "dawn" | "day" | "sunset" | "night" | "divine";
export type WeatherType = "clear" | "dust" | "petals" | "rain" | "fireflies" | "sparkles";
export type CameraMove =
  | "wide_reveal"
  | "slow_zoom_in"
  | "slow_zoom_out"
  | "pan_left"
  | "pan_right"
  | "track_character"
  | "closeup";

export type CharacterExpression =
  | "happy"
  | "sad"
  | "anger"
  | "fear"
  | "surprise"
  | "confusion"
  | "devotion"
  | "crying"
  | "smiling";

export type CharacterAction =
  | "standing"
  | "walking"
  | "running"
  | "sitting"
  | "praying"
  | "bowing"
  | "blessing"
  | "pointing"
  | "speaking";

export type CharacterView = "front" | "threeQuarter" | "side" | "back";

export interface WordTiming {
  word: string;
  start: number;
  end: number;
}

export interface CaptionBlock {
  start: number;
  end: number;
  text: string;
  words: WordTiming[];
}

export interface CharacterProfile {
  id: string;
  name: string;
  archetype: string;
  skinTone: string;
  hairColor: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  hasBeard?: boolean;
  hasMustache?: boolean;
  hasTurban?: boolean;
  hasCrown?: boolean;
  hasPeacockFeather?: boolean;
  hasTilak?: boolean;
  hasSari?: boolean;
  hasBindi?: boolean;
  hasJewelry?: boolean;
  hasMala?: boolean;
  accessory?: "staff" | "pot" | "flute" | "gada" | "sword" | string;
  ageGroup?: "child" | "adult" | "elder";
  scale?: number;
}

export interface SceneCharacterPlacement {
  characterId: string;
  x: number;
  y: number;
  scale?: number;
  view?: CharacterView;
  action?: CharacterAction;
  expression?: CharacterExpression;
  flipX?: boolean;
}

export interface SfxCue {
  type: string;
  atSec: number;
  volume?: number;
}

export interface SceneSpec {
  id: string;
  title: string;
  durationSec: number;
  startSec?: number;
  environment: EnvironmentType;
  environmentVariant?: "normal" | "drought" | "rain" | "lush";
  timeOfDay: TimeOfDay;
  weather: WeatherType;
  camera: CameraMove;
  emotion: CharacterExpression;
  narration: string;
  speakerCharacterId?: string;
  characters: SceneCharacterPlacement[];
  props?: string[];
  sfx?: SfxCue[];
  transition?: "crossfade" | "iris" | "slide_left" | "none";
  audioWav?: string;
  captionBlocks?: CaptionBlock[];
  lipSync?: number[];
  goluLipSync?: number[];
  cloudLipSync?: number[];
}

export interface SubtitleConfig {
  backgroundColor: string;
  borderColor: string;
  textColor: string;
  highlightColor: string;
  fontSize: number;
  bottomOffset: number;
  maxLines: number;
}

export interface BrandingConfig {
  brandName: string;
  handle: string;
  logoPath: string;
  showCornerLogo: boolean;
  cornerPosition: "top-right" | "top-left";
  includeOutro: boolean;
  outroNarration: string;
  outroDurationSec?: number;
  outroCaptionBlocks?: CaptionBlock[];
}

export interface StorySpec {
  id: string;
  title: string;
  topic?: string;
  category: StoryCategory;
  mood: string;
  aspectRatio: AspectRatio;
  width: number;
  height: number;
  fps: number;
  targetDurationSec: number;
  totalDurationSec?: number;
  audioPublicFile?: string;
  branding: BrandingConfig;
  subtitles: SubtitleConfig;
  characters: Record<string, CharacterProfile>;
  scenes: SceneSpec[];
}
