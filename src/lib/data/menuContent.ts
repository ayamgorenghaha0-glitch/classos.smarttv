import type { Tone } from '../types';
import type { IconName } from '../icons';

// ---------------------------------------------------------------------------
// Tipe data konten untuk 6 menu sidebar (StikerNews s/d Playlist Saya).
// Semua data masih dummy terstruktur; nanti bisa dipindah ke contentService.
// ---------------------------------------------------------------------------

export interface NewsHero {
  badge: string;
  titleTop: string;
  titleAccent: string;
  description: string;
  duration: string;
  icon: IconName;
  gradient: string;
}

export interface NewsEpisode {
  id: string;
  title: string;
  duration: string;
  topic: string;
  age: string;
  icon: IconName;
  gradient: string;
}

export interface NewsPick {
  id: string;
  title: string;
  duration: string;
  icon: IconName;
  gradient: string;
}

export interface TopicChip {
  id: string;
  label: string;
  icon: IconName;
  tone: Tone;
}

export interface SongItem {
  id: string;
  title: string;
  artist: string;
  duration: string;
  icon: IconName;
  gradient: string;
  hasLyrics: boolean;
}

export interface LearnRec {
  id: string;
  title: string;
  desc: string;
  meta: string;
  progress: number;
  icon: IconName;
  gradient: string;
}

export interface LearnTopic {
  id: string;
  title: string;
  desc: string;
  count: string;
  icon: IconName;
  tone: Tone;
}

export interface LearnContinue {
  id: string;
  title: string;
  desc: string;
  progress: number;
  label: string;
  icon: IconName;
  gradient: string;
}

export interface LearnChallenge {
  id: string;
  title: string;
  desc: string;
  icon: IconName;
  gradient: string;
}

export interface SimItem {
  id: string;
  title: string;
  desc: string;
  controls: string;
  minutes: string;
  icon: IconName;
  gradient: string;
}

export interface StoryItem {
  id: string;
  title: string;
  moral: string;
  duration: string;
  icon: IconName;
  gradient: string;
}

export interface PlaylistEntry {
  id: string;
  title: string;
  source: string;
  meta: string;
  duration: string;
  locked: boolean;
  icon: IconName;
  gradient: string;
}

// ---------------------------------------------------------------------------
// 1. StikerNews
// ---------------------------------------------------------------------------

export const newsHero: NewsHero = {
  badge: 'BREAKING NEWS • AI ANIMATED',
  titleTop: 'Kenapa Langit',
  titleAccent: 'Berwarna Biru?',
  description:
    'Cahaya matahari tersusun dari banyak warna. Warna biru paling mudah tersebar oleh udara di atmosfer kita.',
  duration: '03:12',
  icon: 'sun',
  gradient: 'linear-gradient(120deg, #1e3a8a 0%, #3b82f6 55%, #60a5fa 100%)'
};

export const newsEpisodes: NewsEpisode[] = [
  { id: 'e1', title: 'Mengapa Gunung Bisa Meletus?', duration: '02:34', topic: 'Sains', age: '4–7', icon: 'flame', gradient: 'linear-gradient(160deg, #3b4a8f 0%, #b4472a 70%, #f97316 100%)' },
  { id: 'e2', title: 'Bagaimana Penyu Menemukan Rumahnya?', duration: '02:27', topic: 'Alam', age: '3–6', icon: 'wave', gradient: 'linear-gradient(160deg, #0ea5e9 0%, #0e7490 70%, #115e59 100%)' },
  { id: 'e3', title: 'Daur Ulang Bareng Keluarga', duration: '02:15', topic: 'Lingkungan', age: '4–8', icon: 'leaf', gradient: 'linear-gradient(160deg, #14532d 0%, #3f8f3a 70%, #bef264 100%)' },
  { id: 'e4', title: 'Astronaut di Luar Angkasa', duration: '02:40', topic: 'Luar Angkasa', age: '5–9', icon: 'planet', gradient: 'linear-gradient(160deg, #020617 0%, #1e3a8a 70%, #3b82f6 100%)' },
  { id: 'e5', title: 'Badai Tropis & Hujan Deras', duration: '02:31', topic: 'Cuaca', age: '4–7', icon: 'cyclone', gradient: 'linear-gradient(160deg, #1e3a8a 0%, #475569 70%, #cbd5e1 100%)' }
];

export const newsPicks: NewsPick[] = [
  { id: 'np1', title: 'Otak Kecil yang Pinter: Daya Ingat', duration: '02:10', icon: 'brain', gradient: 'linear-gradient(120deg, #6d28d9, #a855f7)' },
  { id: 'np2', title: 'Kenalan dengan Robot AI', duration: '02:22', icon: 'robot', gradient: 'linear-gradient(120deg, #0e7490, #22d3ee)' },
  { id: 'np3', title: 'Ikan Badut & Terumbu Karang', duration: '02:05', icon: 'wave', gradient: 'linear-gradient(120deg, #15803d, #4ade80)' },
  { id: 'np4', title: 'Mengapa Kita Berkeringat?', duration: '01:58', icon: 'utensils', gradient: 'linear-gradient(120deg, #b45309, #fbbf24)' }
];

export const newsTopics: TopicChip[] = [
  { id: 'nt1', label: 'Sains Seru', icon: 'flask', tone: 'purple' },
  { id: 'nt2', label: 'Alam & Cuaca', icon: 'leaf', tone: 'green' },
  { id: 'nt3', label: 'Luar Angkasa', icon: 'rocket', tone: 'blue' },
  { id: 'nt4', label: 'Tubuh & Gizi', icon: 'utensils', tone: 'amber' },
  { id: 'nt5', label: 'Budaya Nusantara', icon: 'temple', tone: 'pink' }
];

// ---------------------------------------------------------------------------
// 2. Lagu Edukasi
// ---------------------------------------------------------------------------

export const songItems: SongItem[] = [
  { id: 's1', title: 'Pelangi-Pelangi', artist: 'Lagu Rakyat', duration: '02:48', icon: 'music', gradient: 'linear-gradient(140deg, #7c3aed, #f472b6)', hasLyrics: true },
  { id: 's2', title: 'Balonku', artist: 'Lagu Anak Nusantara', duration: '02:20', icon: 'music', gradient: 'linear-gradient(140deg, #0ea5e9, #6366f1)', hasLyrics: true },
  { id: 's3', title: 'Naik Delman', artist: 'Lagu Rakyat', duration: '02:05', icon: 'audio', gradient: 'linear-gradient(140deg, #15803d, #4ade80)', hasLyrics: true },
  { id: 's4', title: 'Topi Saya Bundar', artist: 'Permainan & Lagu', duration: '01:58', icon: 'music', gradient: 'linear-gradient(140deg, #b45309, #fbbf24)', hasLyrics: true },
  { id: 's5', title: 'Ambilkan Bulan Bu', artist: 'Lagu Rakyat', duration: '02:12', icon: 'planet', gradient: 'linear-gradient(140deg, #1e1b4b, #818cf8)', hasLyrics: true },
  { id: 's6', title: 'Bintang Kecil', artist: 'Lagu Edukasi', duration: '02:30', icon: 'star', gradient: 'linear-gradient(140deg, #0f172a, #facc15)', hasLyrics: true }
];

// ---------------------------------------------------------------------------
// 3. Belajar
// ---------------------------------------------------------------------------

export const learnRecs: LearnRec[] = [
  { id: 'lr1', title: 'Eksperimen Es yang Meleleh', desc: 'Kenapa es cepat hilang di siang hari?', meta: 'Sains · 8 mnt', progress: 60, icon: 'flask', gradient: 'linear-gradient(120deg, #2563eb, #0ea5e9)' },
  { id: 'lr2', title: 'Puzzle Logika: Urutan Benda', desc: 'Latih otak dengan pola & urutan visual', meta: 'Logika · 5 mnt', progress: 30, icon: 'atom', gradient: 'linear-gradient(120deg, #6d28d9, #a855f7)' },
  { id: 'lr3', title: 'Kata Sapa dalam 3 Bahasa', desc: 'Sambut teman dengan bahasa daerah', meta: 'Bahasa · 6 mnt', progress: 0, icon: 'cap', gradient: 'linear-gradient(120deg, #15803d, #4ade80)' }
];

export const learnTopics: LearnTopic[] = [
  { id: 'lt1', title: 'Sains Seru', desc: 'Percobaan & penemuan yang bikin kagum', count: '24 materi', icon: 'flask', tone: 'purple' },
  { id: 'lt2', title: 'Logika & Angka', desc: 'Puzzle, hitungan & teka-teki logis', count: '18 materi', icon: 'atom', tone: 'blue' },
  { id: 'lt3', title: 'Bahasa', desc: 'Kosakata, cerita & kosa kata baru', count: '15 materi', icon: 'cap', tone: 'green' },
  { id: 'lt4', title: 'Dunia Sekitar', desc: 'Budaya, alam & kehidupan sehari-hari', count: '21 materi', icon: 'globe', tone: 'teal' },
  { id: 'lt5', title: 'Kreativitas & Seni', desc: 'Menggambar, musik & kreasi imajinasi', count: '12 materi', icon: 'bulb', tone: 'pink' }
];

export const learnContinue: LearnContinue[] = [
  { id: 'lc1', title: 'Siklus Air dalam 60 Detik', desc: 'Video animasi interaktif', progress: 75, label: 'Video', icon: 'wave', gradient: 'linear-gradient(120deg, #0369a1, #38bdf8)' },
  { id: 'lc2', title: 'Perkalian Pintar', desc: 'Permainan angka seru', progress: 40, label: 'Game', icon: 'atom', gradient: 'linear-gradient(120deg, #6d28d9, #c084fc)' },
  { id: 'lc3', title: 'Cerita Rakyat Nusantara', desc: 'Dongeng bergambar', progress: 90, label: 'Cerita', icon: 'temple', gradient: 'linear-gradient(120deg, #c2410c, #fb923c)' },
  { id: 'lc4', title: 'Tubuh Kita Ajaib', desc: 'Anatomi untuk anak', progress: 15, label: 'Video', icon: 'brain', gradient: 'linear-gradient(120deg, #be185d, #f472b6)' }
];

export const learnChallenges: LearnChallenge[] = [
  { id: 'lch1', title: 'Kuis Sains Kilat', desc: '10 pertanyaan · ±3 mnt', icon: 'flask', gradient: 'linear-gradient(120deg, #1d4ed8, #60a5fa)' },
  { id: 'lch2', title: 'Tebak Benda 20 Detik', desc: 'Tantangan refleks visual', icon: 'bulb', gradient: 'linear-gradient(120deg, #a16207, #facc15)' },
  { id: 'lch3', title: 'Ejaan Hari Ini', desc: 'Latihan bahasa santai', icon: 'cap', gradient: 'linear-gradient(120deg, #047857, #34d399)' },
  { id: 'lch4', title: 'Hitung Cepat Bareng', desc: 'Aritmetika seru keluarga', icon: 'atom', gradient: 'linear-gradient(120deg, #7e22ce, #e879f9)' }
];

// ---------------------------------------------------------------------------
// 4. Proyek & Eksplorasi
// ---------------------------------------------------------------------------

export const simFeatured: SimItem = {
  id: 'sim0',
  title: 'Jelajah Tata Surya',
  desc: 'Terbang keliling 8 planet, pelajari orbit, ukuran, dan satelitnya — semua cukup dengan D-Pad.',
  controls: '← → pilih planet · ↑ ↓ jelajah orbit · OK detail',
  minutes: '±10 mnt',
  icon: 'planet',
  gradient: 'linear-gradient(120deg, #020617 0%, #1e3a8a 60%, #3b82f6 100%)'
};

export const simItems: SimItem[] = [
  { id: 'sim1', title: 'Ekosistem Laut Dalam', desc: 'Jelajahi terumbu karang dan makhluk laut misterius.', controls: '← → geser kedalaman · OK periksa makhluk', minutes: '±8 mnt', icon: 'wave', gradient: 'linear-gradient(120deg, #0c4a6e, #22d3ee)' },
  { id: 'sim2', title: 'Anatomi Tubuh Manusia', desc: 'Lihat organ tubuh dari luar sampai dalam.', controls: '← → pilih organ · ↑ ↓ lapisan · OK info', minutes: '±12 mnt', icon: 'brain', gradient: 'linear-gradient(120deg, #9d174d, #f472b6)' },
  { id: 'sim3', title: 'Rantai Makanan Hutan', desc: 'Susun rantai makanan dan lihat energi mengalir.', controls: '← → pilih makhluk · OK letakkan di rantai', minutes: '±7 mnt', icon: 'leaf', gradient: 'linear-gradient(120deg, #14532d, #4ade80)' },
  { id: 'sim4', title: 'Siklus Air & Cuaca', desc: 'Buat hujan, awan, dan pelangi sendiri.', controls: '← → gerakkan awan · OK picu cuaca', minutes: '±9 mnt', icon: 'cyclone', gradient: 'linear-gradient(120deg, #1e40af, #93c5fd)' }
];

export const simPopular: SimItem[] = [
  { id: 'sim5', title: 'Sistem Surya Mini', desc: 'Model 3D planet & bulan.', controls: '← → rotasi · OK fokus', minutes: '±6 mnt', icon: 'planet', gradient: 'linear-gradient(120deg, #312e81, #818cf8)' },
  { id: 'sim6', title: 'Magma & Gunung Berapi', desc: 'Saksikan letusan dan aliran lava.', controls: '← → atur tekanan · OK letuskan', minutes: '±8 mnt', icon: 'flame', gradient: 'linear-gradient(120deg, #7f1d1d, #fb923c)' },
  { id: 'sim7', title: 'Otak & Daya Ingat', desc: 'Latih memori dengan permainan neuron.', controls: '← → pilih level · OK mulai', minutes: '±5 mnt', icon: 'brain', gradient: 'linear-gradient(120deg, #4c1d95, #c084fc)' },
  { id: 'sim8', title: 'Robot & Coding Sederhana', desc: 'Program robot dengan blok visual.', controls: '← → pilih blok · OK tempel', minutes: '±10 mnt', icon: 'robot', gradient: 'linear-gradient(120deg, #164e63, #22d3ee)' }
];

export const simBeginner: SimItem[] = [
  { id: 'sim9', title: 'Kebun Raya Virtual', desc: 'Tanam dan rawat tanaman interaktif.', controls: '← → pilih tanaman · OK siram', minutes: '±6 mnt', icon: 'leaf', gradient: 'linear-gradient(120deg, #166534, #86efac)' },
  { id: 'sim10', title: 'Peta Nusantara 3D', desc: 'Jelajahi provinsi dan budaya.', controls: '← → geser peta · OK info provinsi', minutes: '±9 mnt', icon: 'temple', gradient: 'linear-gradient(120deg, #92400e, #fbbf24)' },
  { id: 'sim11', title: 'Pasir, Batuan & Tanah', desc: 'Kenali jenis tanah dan batuan.', controls: '← → pilih sampel · OK periksa', minutes: '±5 mnt', icon: 'atom', gradient: 'linear-gradient(120deg, #57534e, #d6d3d1)' },
  { id: 'sim12', title: 'Langit Malam & Bintang', desc: 'Kenali rasi bintang dan planet.', controls: '← → putar teleskop · OK zoom', minutes: '±7 mnt', icon: 'star', gradient: 'linear-gradient(120deg, #0f172a, #facc15)' }
];

// ---------------------------------------------------------------------------
// 5. Karakter & Habit
// ---------------------------------------------------------------------------

export const storyFeatured: StoryItem = {
  id: 'st0',
  title: 'Kancil & Buah Emas',
  moral: 'Kejujuran',
  duration: '04:12',
  icon: 'leaf',
  gradient: 'linear-gradient(120deg, #14532d 0%, #4ade80 70%, #facc15 100%)'
};

export const storyItems: StoryItem[] = [
  { id: 'st1', title: 'Kancil & Buah Emas', moral: 'Kejujuran', duration: '04:12', icon: 'leaf', gradient: 'linear-gradient(120deg, #14532d, #4ade80)' },
  { id: 'st2', title: 'Bomo si Beruang Pemaaf', moral: 'Empati', duration: '03:45', icon: 'users', gradient: 'linear-gradient(120deg, #92400e, #fb923c)' },
  { id: 'st3', title: 'Doni yang Terlambat', moral: 'Disiplin', duration: '03:20', icon: 'clock', gradient: 'linear-gradient(120deg, #1e40af, #60a5fa)' },
  { id: 'st4', title: 'Siti & Teman yang Berbagi', moral: 'Tata Krama', duration: '04:05', icon: 'heart', gradient: 'linear-gradient(120deg, #be185d, #f472b6)' },
  { id: 'st5', title: 'Kura-kura & Semut', moral: 'Kerja Keras', duration: '03:58', icon: 'atom', gradient: 'linear-gradient(120deg, #0f766e, #2dd4bf)' }
];

export const storyPicks: StoryItem[] = [
  { id: 'sp1', title: 'Malin Kundang Versi Anak', moral: 'Tanggung Jawab', duration: '04:30', icon: 'temple', gradient: 'linear-gradient(120deg, #78350f, #f59e0b)' },
  { id: 'sp2', title: 'Anjing & Kucing Bersahabat', moral: 'Persahabatan', duration: '03:15', icon: 'users', gradient: 'linear-gradient(120deg, #3730a3, #818cf8)' },
  { id: 'sp3', title: 'Nino Takut Gelap', moral: 'Keberanian', duration: '03:40', icon: 'moon', gradient: 'linear-gradient(120deg, #1e293b, #64748b)' },
  { id: 'sp4', title: 'Budi yang Suka Menolong', moral: 'Kepedulian', duration: '03:25', icon: 'heart', gradient: 'linear-gradient(120deg, #065f46, #34d399)' }
];

export const storySerials: StoryItem[] = [
  { id: 'ss1', title: 'Petualangan Kancil (Eps. 4)', moral: 'Cerdik & Baik Hati', duration: '05:00', icon: 'leaf', gradient: 'linear-gradient(120deg, #166534, #a3e635)' },
  { id: 'ss2', title: 'Keluarga Beruang Eps. 2', moral: 'Kebersamaan', duration: '04:40', icon: 'users', gradient: 'linear-gradient(120deg, #7c2d12, #fdba74)' },
  { id: 'ss3', title: 'Roni & Robot Teman', moral: 'Teknologi & Persahabatan', duration: '04:55', icon: 'robot', gradient: 'linear-gradient(120deg, #0c4a6e, #67e8f9)' },
  { id: 'ss4', title: 'Malam Pertama di Kamar Baru', moral: 'Berani Beradaptasi', duration: '04:10', icon: 'moon', gradient: 'linear-gradient(120deg, #1e1b4b, #a78bfa)' }
];

// ---------------------------------------------------------------------------
// 6. Playlist Saya (Freemium)
// ---------------------------------------------------------------------------

export const playlistFavorites: PlaylistEntry[] = [
  { id: 'pl1', title: 'StikerNews Pagi Keluarga', source: 'StikerNews', meta: '8 video · ±32 mnt', duration: '32 mnt', locked: false, icon: 'audio', gradient: 'linear-gradient(120deg, #7c3aed, #a855f7)' },
  { id: 'pl2', title: 'Lagu Bangun Tidur Nyaman', source: 'Lagu Edukasi', meta: '6 lagu · ±15 mnt', duration: '15 mnt', locked: false, icon: 'music', gradient: 'linear-gradient(120deg, #0ea5e9, #6366f1)' },
  { id: 'pl3', title: 'Sains Seru untuk Anak Penasaran', source: 'Belajar', meta: '12 materi · ±40 mnt', duration: '40 mnt', locked: false, icon: 'flask', gradient: 'linear-gradient(120deg, #2563eb, #38bdf8)' },
  { id: 'pl4', title: 'Cerita Moral Jelajah Nusantara', source: 'Karakter', meta: '10 cerita · ±45 mnt', duration: '45 mnt', locked: true, icon: 'temple', gradient: 'linear-gradient(120deg, #c2410c, #fb923c)' },
  { id: 'pl5', title: 'Ruang Angkasa Pagi', source: 'StikerNews', meta: '5 video · ±20 mnt', duration: '20 mnt', locked: false, icon: 'planet', gradient: 'linear-gradient(120deg, #1e1b4b, #3b82f6)' }
];

export const playlistLatest: PlaylistEntry[] = [
  { id: 'pl6', title: 'Semua Lagu Edukasi Pro', source: 'Lagu Edukasi', meta: '24 lagu + mode audio', duration: '±60 mnt', locked: true, icon: 'audio', gradient: 'linear-gradient(120deg, #6d28d9, #f472b6)' },
  { id: 'pl7', title: 'Eksperimen Sains Minggu Ini', source: 'Belajar', meta: '7 materi · ±25 mnt', duration: '25 mnt', locked: false, icon: 'flask', gradient: 'linear-gradient(120deg, #0e7490, #22d3ee)' },
  { id: 'pl8', title: 'Habit Keluarga 30 Hari', source: 'Karakter', meta: '30 episode · ±90 mnt', duration: '90 mnt', locked: true, icon: 'leaf', gradient: 'linear-gradient(120deg, #14532d, #4ade80)' },
  { id: 'pl9', title: 'Berita AI Terpopuler', source: 'StikerNews', meta: '15 video · ±55 mnt', duration: '55 mnt', locked: false, icon: 'audio', gradient: 'linear-gradient(120deg, #b45309, #fbbf24)' },
  { id: 'pl10', title: 'Logika & Angka Harian', source: 'Belajar', meta: '10 tantangan · ±15 mnt', duration: '15 mnt', locked: false, icon: 'atom', gradient: 'linear-gradient(120deg, #7e22ce, #e879f9)' }
];

export const playlistMixed: PlaylistEntry[] = [
  { id: 'pl11', title: 'Koleksi Dongeng Nusantara', source: 'Karakter', meta: '8 cerita · ±35 mnt', duration: '35 mnt', locked: false, icon: 'temple', gradient: 'linear-gradient(120deg, #78350f, #f59e0b)' },
  { id: 'pl12', title: 'Jelajah Dunia untuk Anak', source: 'Belajar', meta: '9 materi · ±30 mnt', duration: '30 mnt', locked: false, icon: 'globe', gradient: 'linear-gradient(120deg, #0f766e, #5eead4)' },
  { id: 'pl13', title: 'Screensaver Tidur Edukatif', source: 'Lagu Edukasi', meta: 'Mode audio meredup', duration: '±45 mnt', locked: true, icon: 'moon', gradient: 'linear-gradient(120deg, #1e293b, #94a3b8)' },
  { id: 'pl14', title: 'StikerNews Favorit Minggu Lalu', source: 'StikerNews', meta: '6 video · ±22 mnt', duration: '22 mnt', locked: false, icon: 'flame', gradient: 'linear-gradient(120deg, #9f1239, #fb7185)' }
];
