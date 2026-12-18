export type ProfileId = 'bagus' | 'family' | 'add';
export type LimitId = 'off' | '60' | '90';
export type QualityId = 'auto' | 'saver' | 'high';
export type AudioResolutionId = 'standard' | 'high' | 'hifi';
export type AudioOutputId = 'speaker' | 'arc' | 'bluetooth';
export type FontStyleId = 'sd' | 'smp' | 'sma';
export type FontSizeId = 'kecil' | 'sedang' | 'besar' | 'sangat-besar';

export interface ProfileOption {
  id: ProfileId;
  name: string;
  sub: string;
  initial: string;
}

export const PROFILES: ProfileOption[] = [
  { id: 'bagus', name: 'Bagus', sub: 'Kelas 4 SD', initial: 'B' },
  { id: 'family', name: 'Mode Keluarga', sub: '', initial: 'K' },
  { id: 'add', name: '+ Tambah Profil', sub: '', initial: '+' }
];

export const LIMIT_OPTIONS: { id: LimitId; label: string }[] = [
  { id: 'off', label: 'Nonaktif' },
  { id: '60', label: '60 Menit' },
  { id: '90', label: '90 Menit' }
];

export const QUALITY_OPTIONS: { id: QualityId; label: string }[] = [
  { id: 'auto', label: 'Otomatis (1080p)' },
  { id: 'saver', label: 'Hemat Data (720p)' },
  { id: 'high', label: 'Tinggi' }
];

export const AUDIO_RESOLUTION_OPTIONS: { id: AudioResolutionId; label: string }[] = [
  { id: 'standard', label: 'Standar (128 kbps)' },
  { id: 'high', label: 'Tinggi (320 kbps)' },
  { id: 'hifi', label: 'Hi-Fi Lossless (FLAC)' }
];

export const AUDIO_OUTPUT_OPTIONS: { id: AudioOutputId; label: string }[] = [
  { id: 'speaker', label: 'Speaker TV Internal' },
  { id: 'arc', label: 'HDMI ARC / Soundbar' },
  { id: 'bluetooth', label: 'Perangkat Bluetooth' }
];

export const FONT_STYLE_OPTIONS: { id: FontStyleId; label: string; family: string }[] = [
  { id: 'sd', label: 'SD', family: "'Fredoka', sans-serif" },
  { id: 'smp', label: 'SMP', family: "'Nunito', sans-serif" },
  { id: 'sma', label: 'SMA', family: "'Plus Jakarta Sans', sans-serif" }
];

export const FONT_SIZE_OPTIONS: { id: FontSizeId; label: string; scale: number }[] = [
  { id: 'kecil', label: 'Kecil', scale: 0.875 },
  { id: 'sedang', label: 'Sedang', scale: 1 },
  { id: 'besar', label: 'Besar', scale: 1.125 },
  { id: 'sangat-besar', label: 'Sangat Besar', scale: 1.25 }
];

const FONT_SIZE_ATTRS: Record<FontSizeId, string> = {
  kecil: 'small',
  sedang: 'medium',
  besar: 'large',
  'sangat-besar': 'xlarge'
};

const STORAGE_KEY = 'classos.family.settings.v1';

interface Persisted {
  profile: ProfileId;
  dailyLimit: LimitId;
  contentFilter: boolean;
  quality: QualityId;
  audioResolution: AudioResolutionId;
  audioOutput: AudioOutputId;
  autoplay: boolean;
  navSound: boolean;
  fontStyle: FontStyleId;
  fontSize: FontSizeId;
}

function step<T extends { id: string }>(options: T[], current: string, dir: 1 | -1 = 1): T['id'] {
  const i = options.findIndex((o) => o.id === current);
  const idx = i < 0 ? 0 : i;
  return options[(idx + dir + options.length) % options.length].id;
}

class SettingsStore {
  profile = $state<ProfileId>('bagus');
  dailyLimit = $state<LimitId>('off');
  contentFilter = $state(true);
  quality = $state<QualityId>('auto');
  audioResolution = $state<AudioResolutionId>('high');
  audioOutput = $state<AudioOutputId>('speaker');
  autoplay = $state(true);
  navSound = $state(true);
  fontStyle = $state<FontStyleId>('sma');
  fontSize = $state<FontSizeId>('sedang');

  constructor() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const d = JSON.parse(raw) as Partial<Persisted>;
        if (d.profile === 'bagus' || d.profile === 'family') this.profile = d.profile;
        if (LIMIT_OPTIONS.some((o) => o.id === d.dailyLimit)) this.dailyLimit = d.dailyLimit as LimitId;
        if (typeof d.contentFilter === 'boolean') this.contentFilter = d.contentFilter;
        if (QUALITY_OPTIONS.some((o) => o.id === d.quality)) this.quality = d.quality as QualityId;
        if (AUDIO_RESOLUTION_OPTIONS.some((o) => o.id === d.audioResolution)) {
          this.audioResolution = d.audioResolution as AudioResolutionId;
        }
        if (AUDIO_OUTPUT_OPTIONS.some((o) => o.id === d.audioOutput)) {
          this.audioOutput = d.audioOutput as AudioOutputId;
        }
        if (typeof d.autoplay === 'boolean') this.autoplay = d.autoplay;
        if (typeof d.navSound === 'boolean') this.navSound = d.navSound;
        if (FONT_STYLE_OPTIONS.some((o) => o.id === d.fontStyle)) {
          this.fontStyle = d.fontStyle as FontStyleId;
        }
        if (FONT_SIZE_OPTIONS.some((o) => o.id === d.fontSize)) {
          this.fontSize = d.fontSize as FontSizeId;
        }
      }
    } catch {
      /* storage tidak tersedia / rusak: pakai default */
    }
    this.applyFont();
  }

  /** Terapkan font global lewat CSS vars di <html> agar semua media mewarisi. */
  private applyFont(): void {
    if (typeof document === 'undefined') return;
    const style = FONT_STYLE_OPTIONS.find((o) => o.id === this.fontStyle) ?? FONT_STYLE_OPTIONS[2];
    const size = FONT_SIZE_OPTIONS.find((o) => o.id === this.fontSize) ?? FONT_SIZE_OPTIONS[1];
    const root = document.documentElement;
    root.style.setProperty('--app-font-family', style.family);
    root.style.setProperty('--app-font-scale', String(size.scale));
    root.setAttribute('data-font-size', FONT_SIZE_ATTRS[this.fontSize] ?? 'medium');
  }

  private save(): void {
    const data: Persisted = {
      profile: this.profile,
      dailyLimit: this.dailyLimit,
      contentFilter: this.contentFilter,
      quality: this.quality,
      audioResolution: this.audioResolution,
      audioOutput: this.audioOutput,
      autoplay: this.autoplay,
      navSound: this.navSound,
      fontStyle: this.fontStyle,
      fontSize: this.fontSize
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      /* abaikan */
    }
  }

  setProfile(id: 'bagus' | 'family'): void {
    this.profile = id;
    this.save();
  }
  cycleLimit(dir: 1 | -1 = 1): void {
    this.dailyLimit = step(LIMIT_OPTIONS, this.dailyLimit, dir);
    this.save();
  }
  toggleFilter(): void {
    this.contentFilter = !this.contentFilter;
    this.save();
  }
  cycleQuality(dir: 1 | -1 = 1): void {
    this.quality = step(QUALITY_OPTIONS, this.quality, dir);
    this.save();
  }
  cycleAudioResolution(dir: 1 | -1 = 1): void {
    this.audioResolution = step(AUDIO_RESOLUTION_OPTIONS, this.audioResolution, dir);
    this.save();
  }
  cycleAudioOutput(dir: 1 | -1 = 1): void {
    this.audioOutput = step(AUDIO_OUTPUT_OPTIONS, this.audioOutput, dir);
    this.save();
  }
  toggleAutoplay(): void {
    this.autoplay = !this.autoplay;
    this.save();
  }
  toggleNavSound(): void {
    this.navSound = !this.navSound;
    this.save();
  }
  setFontStyle(id: FontStyleId): void {
    this.fontStyle = id;
    this.applyFont();
    this.save();
  }
  setFontSize(id: FontSizeId): void {
    this.fontSize = id;
    this.applyFont();
    this.save();
  }
}

export const settings = new SettingsStore();
