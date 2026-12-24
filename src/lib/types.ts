import type { IconName } from './icons';

export type Zone =
  | 'header'
  | 'sidebar'
  | 'hero'
  | 'category'
  | 'tabs'
  | 'news'
  | 'playlist'
  | 'saved'
  | 'player'
  | 'expanded-media'
  | 'content'
  | 'settings'
  | 'modal'
  | 'detail'
  | 'learn'
  | 'sim';

export type Dir = 'left' | 'right' | 'up' | 'down';
export type KeyAction = Dir | 'enter' | 'back' | 'home';

export type MenuId =
  | 'home'
  | 'news'
  | 'songs'
  | 'learn'
  | 'projects'
  | 'character'
  | 'playlist'
  | 'settings';

export type Tone = 'purple' | 'green' | 'blue' | 'amber' | 'pink' | 'teal';

export interface MenuItem {
  id: MenuId;
  label: string;
  icon: IconName;
}

export interface HeroSlide {
  id: string;
  badge: string;
  titleTop: string;
  titleAccent: string;
  description: string;
  visualIcons: [IconName, IconName];
  /** Latar visual kanan banner (bila tidak ada imageUrl). */
  gradient?: string;
  /** Opsional: URL ilustrasi dari backend. Jika ada, menggantikan visual ikon. */
  imageUrl?: string;
}

export type Level = 'SD' | 'SMP' | 'SMA' | 'SMK';

export interface NewsItem {
  id: string;
  title: string;
  description: string;
  duration: string;
  date: string;
  icon: IconName;
  gradient: string;
  imageUrl?: string;
}

export interface SongOfDay {
  id: string;
  title: string;
  artist: string;
  /** Durasi dalam detik. */
  duration: number;
  icon: IconName;
  gradient: string;
  imageUrl?: string;
  /** Opsional: URL audio dari backend. Kosong = mode simulasi. */
  src?: string;
}

export interface CharacterItem {
  id: string;
  title: string;
  description: string;
  icon: IconName;
  tone: Tone;
}

export interface HomeContent {
  profileName: string;
  hero: HeroSlide[];
  songOfDay: SongOfDay;
  characters: CharacterItem[];
  newsByLevel: Record<Level, NewsItem[]>;
}

// ---------------------------------------------------------------------------
// Netflix Smart TV Architecture Types
// ---------------------------------------------------------------------------

export type ContentKind = 'news' | 'song' | 'learn' | 'sim' | 'habit' | 'playlist';

export type PatternKind = 'orbits' | 'waves' | 'notes' | 'prism' | 'botanical' | 'rays';

export interface CardTheme {
  gradient: string;
  accent: string;
  secondary: string;
  pattern: PatternKind;
  icon: IconName;
}

export interface LearnQuizQuestion {
  q: string;
  options: string[];
  answer: number;
}

export interface LearnSlide {
  title: string;
  body: string;
}

/** Field tab modal BELAJAR (Question / Quiz / Slide / Projek) hasil normalisasi API. */
export interface MediaLearnExtras {
  question: string[];
  quiz: LearnQuizQuestion[];
  slides: LearnSlide[];
  projek: string[];
}

export interface MediaItem {
  id: string;
  title: string;
  synopsis: string;
  category: string;
  duration: string;
  durationSec: number;
  kind: ContentKind;
  theme: CardTheme;
  badge?: string;
  meta?: string;
  progress?: number;
  locked?: boolean;
  moral?: string;
  simKey?: string;
  simControls?: string;
  lyrics?: { at: number; text: string }[];
  podcastText?: string;
  /** URL audio asli dari API. Kosong = mode simulasi/TTS lokal. */
  src?: string;
  thumbnail?: string;
  imageUrl?: string;
  description?: string;
  summary?: string;
  audioUrl?: string;
  podcastUrl?: string;
  channelId?: string;
  createdAt?: string;
  belajar?: MediaLearnExtras;
  /** Jenjang lagu edukasi terdeteksi dari url_audio: SD/SMP/SMA/Umum. */
  level?: string;
  playlistSource?: 'StikerNews' | 'Lagu Edukasi' | 'Belajar' | 'Karakter';
  /** Flag premium dari API (bisa snake_case `is_premium` atau camelCase `isPremium`). */
  is_premium?: boolean;
  isPremium?: boolean;
  premium?: boolean;
}

export interface ContentRowData {
  id: string;
  title: string;
  subtitle?: string;
  items: MediaItem[];
}

export interface HabitMission {
  id: string;
  title: string;
  description: string;
  stars: number;
  icon: IconName;
  accent: string;
  gradient: string;
}

export interface SimStep {
  label: string;
  icon: IconName;
  hint: string;
}

export interface SimPreset {
  id: string;
  title: string;
  synopsis: string;
  controls: string;
  duration: string;
  simKey: string;
  theme: CardTheme;
  steps: SimStep[];
}

export type OverlayKind = 'player' | 'sim' | 'learn' | 'belajar' | 'detail' | 'exit';
