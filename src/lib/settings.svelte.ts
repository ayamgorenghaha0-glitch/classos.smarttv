export type ProfileId = 'bagus' | 'family' | 'add';
export type LimitId = 'off' | '60' | '90';
export type QualityId = 'auto' | 'saver' | 'high';
export type AudioResolutionId = 'standard' | 'high' | 'hifi';
export type AudioOutputId = 'speaker' | 'arc' | 'bluetooth';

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

  constructor() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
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
    } catch {
      /* storage tidak tersedia / rusak: pakai default */
    }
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
      navSound: this.navSound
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
}

export const settings = new SettingsStore();
