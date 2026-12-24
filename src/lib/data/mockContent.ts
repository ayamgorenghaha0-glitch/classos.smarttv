import type {
  CardTheme,
  ContentRowData,
  HabitMission,
  HomeContent,
  MediaItem,
  MenuId,
  MenuItem,
  SimPreset,
  SimStep
} from '../types';
import { songCues, songSources } from './songSources';
import { parseDurationSec, type TrackSource } from '../stores/player.svelte';

export const menuItems: MenuItem[] = [
  { id: 'home', label: 'Beranda', icon: 'home' },
  { id: 'news', label: 'StikerNews', icon: 'audio' },
  { id: 'songs', label: 'Lagu Edukasi', icon: 'music' },
  // W6: menu "Belajar" & "Proyek & Eksplorasi" dihapus dari sidebar — kini diakses
  // lewat tombol "Belajar" pada detail artikel StikerNews (tab Question/Quiz/Slides/Proyek).
  { id: 'character', label: 'Karakter & Habit', icon: 'leaf' },
  { id: 'playlist', label: 'Playlist Saya', icon: 'playlist' },
  { id: 'settings', label: 'Pengaturan', icon: 'gear' }
];

const THEMES = {
  newsBlue: (icon: CardTheme['icon'] = 'sun'): CardTheme => ({
    gradient: 'linear-gradient(135deg, #102563 0%, #1d4ed8 55%, #0ea5e9 100%)',
    accent: '#60a5fa',
    secondary: '#38bdf8',
    pattern: 'waves',
    icon
  }),
  newsFlame: (icon: CardTheme['icon'] = 'flame'): CardTheme => ({
    gradient: 'linear-gradient(135deg, #271b4b 0%, #9a3412 58%, #f97316 100%)',
    accent: '#fb923c',
    secondary: '#facc15',
    pattern: 'rays',
    icon
  }),
  newsSpace: (icon: CardTheme['icon'] = 'planet'): CardTheme => ({
    gradient: 'linear-gradient(135deg, #090e26 0%, #1e3a8a 58%, #4f46e5 100%)',
    accent: '#818cf8',
    secondary: '#60a5fa',
    pattern: 'orbits',
    icon
  }),
  newsEco: (icon: CardTheme['icon'] = 'leaf'): CardTheme => ({
    gradient: 'linear-gradient(135deg, #0b2e26 0%, #15803d 58%, #4ade80 100%)',
    accent: '#4ade80',
    secondary: '#a3e635',
    pattern: 'botanical',
    icon
  }),
  newsTech: (icon: CardTheme['icon'] = 'robot'): CardTheme => ({
    gradient: 'linear-gradient(135deg, #13193d 0%, #0e7490 55%, #22d3ee 100%)',
    accent: '#22d3ee',
    secondary: '#a855f7',
    pattern: 'prism',
    icon
  }),
  songViolet: (icon: CardTheme['icon'] = 'music'): CardTheme => ({
    gradient: 'linear-gradient(135deg, #2e1065 0%, #7c3aed 55%, #c084fc 100%)',
    accent: '#c084fc',
    secondary: '#f472b6',
    pattern: 'notes',
    icon
  }),
  songGold: (icon: CardTheme['icon'] = 'star'): CardTheme => ({
    gradient: 'linear-gradient(135deg, #1e1b4b 0%, #92400e 55%, #facc15 100%)',
    accent: '#facc15',
    secondary: '#fb923c',
    pattern: 'notes',
    icon
  }),
  songTeal: (icon: CardTheme['icon'] = 'audio'): CardTheme => ({
    gradient: 'linear-gradient(135deg, #0c2c47 0%, #0f766e 55%, #2dd4bf 100%)',
    accent: '#2dd4bf',
    secondary: '#60a5fa',
    pattern: 'notes',
    icon
  }),
  learnRoyal: (icon: CardTheme['icon'] = 'flask'): CardTheme => ({
    gradient: 'linear-gradient(135deg, #12193d 0%, #4c1d95 55%, #a855f7 100%)',
    accent: '#a855f7',
    secondary: '#60a5fa',
    pattern: 'prism',
    icon
  }),
  learnOcean: (icon: CardTheme['icon'] = 'wave'): CardTheme => ({
    gradient: 'linear-gradient(135deg, #0b1e44 0%, #0369a1 58%, #38bdf8 100%)',
    accent: '#38bdf8',
    secondary: '#818cf8',
    pattern: 'waves',
    icon
  }),
  learnEmerald: (icon: CardTheme['icon'] = 'cap'): CardTheme => ({
    gradient: 'linear-gradient(135deg, #092924 0%, #047857 58%, #34d399 100%)',
    accent: '#34d399',
    secondary: '#a3e635',
    pattern: 'prism',
    icon
  }),
  simCosmos: (icon: CardTheme['icon'] = 'planet'): CardTheme => ({
    gradient: 'linear-gradient(135deg, #070b1f 0%, #1e3a8a 58%, #7c3aed 100%)',
    accent: '#60a5fa',
    secondary: '#c084fc',
    pattern: 'orbits',
    icon
  }),
  simNature: (icon: CardTheme['icon'] = 'leaf'): CardTheme => ({
    gradient: 'linear-gradient(135deg, #0c261d 0%, #166534 55%, #4ade80 100%)',
    accent: '#4ade80',
    secondary: '#facc15',
    pattern: 'botanical',
    icon
  }),
  simBio: (icon: CardTheme['icon'] = 'brain'): CardTheme => ({
    gradient: 'linear-gradient(135deg, #2a103b 0%, #9d174d 58%, #f472b6 100%)',
    accent: '#f472b6',
    secondary: '#a855f7',
    pattern: 'rays',
    icon
  }),
  habitForest: (icon: CardTheme['icon'] = 'leaf'): CardTheme => ({
    gradient: 'linear-gradient(135deg, #0d2b22 0%, #15803d 55%, #a3e635 100%)',
    accent: '#4ade80',
    secondary: '#facc15',
    pattern: 'botanical',
    icon
  }),
  habitAmber: (icon: CardTheme['icon'] = 'hands'): CardTheme => ({
    gradient: 'linear-gradient(135deg, #2b180b 0%, #b45309 55%, #fbbf24 100%)',
    accent: '#facc15',
    secondary: '#fb923c',
    pattern: 'rays',
    icon
  }),
  habitRose: (icon: CardTheme['icon'] = 'heart'): CardTheme => ({
    gradient: 'linear-gradient(135deg, #2b102f 0%, #be185d 55%, #f472b6 100%)',
    accent: '#f472b6',
    secondary: '#c084fc',
    pattern: 'botanical',
    icon
  }),
  playlistGlow: (icon: CardTheme['icon'] = 'playlist'): CardTheme => ({
    gradient: 'linear-gradient(135deg, #18214e 0%, #6d28d9 58%, #a855f7 100%)',
    accent: '#a855f7',
    secondary: '#4ade80',
    pattern: 'prism',
    icon
  })
};

// ---------------------------------------------------------------------------
// StikerNews Items
// ---------------------------------------------------------------------------

const STIKER_FEATURED: MediaItem[] = [
  {
    id: 'sn-hero-1',
    title: 'Kenapa Langit Berwarna Biru?',
    synopsis:
      'Cahaya matahari tersusun dari banyak warna. Warna biru paling mudah tersebar oleh molekul udara di atmosfer kita.',
    category: 'StikerNews · Sains Cuaca',
    duration: '03:12',
    durationSec: 192,
    badge: 'AUDIO AI',
    meta: 'Usia 4–9 · Podcast Sains',
    progress: 35,
    kind: 'news',
    theme: THEMES.newsBlue('sun'),
    podcastText:
      'Halo keluarga ClassOS! Pernah penasaran kenapa langit siang berwarna biru cerah? Cahaya matahari yang putih sebenarnya gabungan warna pelangi, dan gelombang biru paling sering terpencar di atmosfer bumi.'
  },
  {
    id: 'sn-hero-2',
    title: 'Kenapa Kita Merasa Kesal Saat Lapar?',
    synopsis:
      'Saat perut kosong, tubuh mengirim sinyal hormon tertentu ke otak yang memengaruhi emosi dan membuat kita mudah marah.',
    category: 'StikerNews · Tubuh Manusia',
    duration: '02:45',
    durationSec: 165,
    badge: 'BARU',
    meta: 'Usia 5–10 · Biologi',
    kind: 'news',
    theme: THEMES.newsFlame('brain')
  },
  {
    id: 'sn-hero-3',
    title: 'Bagaimana AI Belajar dari Data?',
    synopsis:
      'Kecerdasan buatan mengenali pola dari ribuan contoh gambar dan suara, mirip cara anak belajar mengenali hewan.',
    category: 'StikerNews · Teknologi',
    duration: '02:58',
    durationSec: 178,
    badge: 'POPULER',
    meta: 'Usia 6–12 · AI & Data',
    progress: 65,
    kind: 'news',
    theme: THEMES.newsTech('robot')
  },
  {
    id: 'sn-hero-4',
    title: 'Mengapa Gunung Bisa Meletus?',
    synopsis:
      'Tekanan magma panas dari dalam perut bumi mencari jalan keluar ke permukaan, membawa abu vulkanik yang menyuburkan tanah.',
    category: 'StikerNews · Geologi',
    duration: '02:34',
    durationSec: 154,
    badge: 'SAINS',
    meta: 'Usia 4–8 · Bumi',
    kind: 'news',
    theme: THEMES.newsFlame('flame')
  },
  {
    id: 'sn-hero-5',
    title: 'Bagaimana Penyu Menemukan Rumahnya?',
    synopsis:
      'Penyu laut memakai medan magnet bumi sebagai kompas alami untuk kembali ke pantai tempat ia menetas.',
    category: 'StikerNews · Alam',
    duration: '02:27',
    durationSec: 147,
    badge: 'ALAM',
    meta: 'Usia 3–7 · Laut',
    kind: 'news',
    theme: THEMES.newsBlue('wave')
  },
  {
    id: 'sn-hero-6',
    title: 'Daur Ulang Bareng Keluarga',
    synopsis:
      'Mengubah botol plastik dan kardus bekas menjadi benda bermanfaat agar bumi tetap bersih dan lestari.',
    category: 'StikerNews · Lingkungan',
    duration: '02:15',
    durationSec: 135,
    badge: 'HIJAU',
    meta: 'Usia 4–9 · Ekologi',
    kind: 'news',
    theme: THEMES.newsEco('leaf')
  }
];

const STIKER_LEVEL_SD: MediaItem[] = [
  {
    id: 'sd1',
    title: 'Bagaimana Lebah Madu Berkomunikasi?',
    synopsis:
      'Lebah madu menari tarian goyang untuk menunjukkan arah dan jarak sumber nektar kepada teman-temannya.',
    category: 'StikerNews SD · Alam',
    duration: '01:27',
    durationSec: 87,
    badge: 'SD',
    meta: '26 Nov · Sains SD',
    kind: 'news',
    theme: THEMES.newsFlame('bug')
  },
  {
    id: 'sd2',
    title: 'Kenapa Daun Berubah Warna?',
    synopsis:
      'Perubahan cahaya matahari membuat tanaman mengurangi klorofil sehingga warna kuning dan jingga muncul.',
    category: 'StikerNews SD · Botani',
    duration: '01:30',
    durationSec: 90,
    badge: 'SD',
    meta: '26 Nov · Alam',
    progress: 80,
    kind: 'news',
    theme: THEMES.newsEco('leaf')
  },
  {
    id: 'sd3',
    title: 'Mengapa Air Laut Berwarna Biru?',
    synopsis:
      'Air laut menyerap cahaya merah dan memantulkan spektrum cahaya biru dari sinar matahari.',
    category: 'StikerNews SD · Laut',
    duration: '01:31',
    durationSec: 91,
    badge: 'SD',
    meta: '26 Nov · Laut',
    kind: 'news',
    theme: THEMES.newsBlue('wave')
  },
  {
    id: 'sd4',
    title: 'Kenapa Burung Kuat Terbang Tinggi?',
    synopsis:
      'Burung punya kantung udara khusus dan tulang berongga ringan untuk bernapas di udara tipis.',
    category: 'StikerNews SD · Fauna',
    duration: '01:30',
    durationSec: 90,
    badge: 'SD',
    meta: '22 Nov · Fauna',
    kind: 'news',
    theme: THEMES.newsSpace('cloud')
  },
  {
    id: 'sd5',
    title: 'Apa Terjadi Saat Mengunyah Makanan?',
    synopsis:
      'Gigi menghancurkan makanan dan enzim air liur memulai pencernaan sebelum masuk ke lambung.',
    category: 'StikerNews SD · Tubuh',
    duration: '01:23',
    durationSec: 83,
    badge: 'SD',
    meta: '22 Nov · Tubuh',
    kind: 'news',
    theme: THEMES.habitAmber('utensils')
  }
];

const STIKER_LEVEL_EXPLORE: MediaItem[] = [
  {
    id: 'mp1',
    title: 'Bagaimana Pelangi Terbentuk?',
    synopsis:
      'Tetesan hujan membiaskan dan memantulkan cahaya matahari menjadi tujuh pita warna indah.',
    category: 'StikerNews SMP · Fisika',
    duration: '02:34',
    durationSec: 154,
    badge: 'SMP',
    meta: 'Optik · Cahaya',
    kind: 'news',
    theme: THEMES.songViolet('sun')
  },
  {
    id: 'ma2',
    title: 'Apa Itu Lubang Hitam di Angkasa?',
    synopsis:
      'Wilayah ruang angkasa dengan gravitasi super kuat hingga cahaya pun tak mampu melepaskan diri.',
    category: 'StikerNews SMA · Astrofisika',
    duration: '03:44',
    durationSec: 224,
    badge: 'SMA',
    meta: 'Astronomi',
    progress: 25,
    kind: 'news',
    theme: THEMES.newsSpace('planet')
  },
  {
    id: 'ma3',
    title: 'Bagaimana DNA Menyimpan Kode Hidup?',
    synopsis:
      'Urutan basa nitrogen dalam heliks ganda DNA menjadi cetak biru seluruh sifat makhluk hidup.',
    category: 'StikerNews SMA · Biologi',
    duration: '02:39',
    durationSec: 159,
    badge: 'SMA',
    meta: 'Genetika',
    kind: 'news',
    theme: THEMES.newsTech('atom')
  },
  {
    id: 'mk1',
    title: 'Cara Kerja Jaringan Internet',
    synopsis:
      'Data dipecah menjadi paket digital kecil lalu dikirim melintasi router dan kabel serat optik.',
    category: 'StikerNews SMK · Jaringan',
    duration: '02:40',
    durationSec: 160,
    badge: 'SMK',
    meta: 'Teknologi',
    kind: 'news',
    theme: THEMES.newsBlue('wifi')
  },
  {
    id: 'mk5',
    title: 'Menjaga Keamanan Data Pribadi',
    synopsis:
      'Kata sandi kuat, autentikasi dua faktor, dan kewaspadaan tautan melindungi keluarga di dunia digital.',
    category: 'StikerNews SMK · Literasi Digital',
    duration: '02:18',
    durationSec: 138,
    badge: 'SMK',
    meta: 'Keamanan Siber',
    kind: 'news',
    theme: THEMES.learnRoyal('lock')
  }
];

// ---------------------------------------------------------------------------
// Lagu Edukasi Items
// ---------------------------------------------------------------------------

const SONG_ITEMS: MediaItem[] = [
  {
    id: 'sod1',
    title: 'Jejak Digitalku',
    synopsis:
      'Lagu tema ClassOS Family tentang belajar seru, berteman dengan teknologi secara bijak, dan menjaga jejak digital.',
    category: 'Lagu Edukasi · Jingle Pilihan',
    duration: '02:34',
    durationSec: 154,
    badge: 'LAGU HARI INI',
    meta: 'Lirik Tersinkron',
    progress: 48,
    kind: 'song',
    theme: THEMES.songViolet('music'),
    lyrics: songCues.sod1
  },
  {
    id: 's1',
    title: 'Pelangi-Pelangi',
    synopsis:
      'Lagu rakyat ceria tentang keindahan warna-warni pelangi di langit biru beserta lirik karaoke keluarga.',
    category: 'Lagu Edukasi · Lagu Rakyat',
    duration: '02:48',
    durationSec: songSources.s1.duration,
    badge: 'KARAOKE',
    meta: 'Lagu Rakyat · Lirik',
    progress: 70,
    kind: 'song',
    theme: THEMES.songViolet('music'),
    lyrics: songCues.s1
  },
  {
    id: 's2',
    title: 'Balonku',
    synopsis:
      'Lagu anak Nusantara klasik untuk melatih berhitung dan mengenal warna bersama buah hati.',
    category: 'Lagu Edukasi · Lagu Anak',
    duration: '02:20',
    durationSec: songSources.s2.duration,
    badge: 'POPULER',
    meta: 'Berhitung & Warna',
    kind: 'song',
    theme: THEMES.newsBlue('music'),
    lyrics: songCues.s2
  },
  {
    id: 's3',
    title: 'Naik Delman',
    synopsis:
      'Irama riang perjalanan keliling kota bersama Pak Kusir dengan lirik lengkap untuk bernyanyi bersama.',
    category: 'Lagu Edukasi · Lagu Rakyat',
    duration: '02:05',
    durationSec: songSources.s3.duration,
    badge: 'KLASIK',
    meta: 'Lirik Tersinkron',
    kind: 'song',
    theme: THEMES.newsEco('audio'),
    lyrics: songCues.s3
  },
  {
    id: 's4',
    title: 'Topi Saya Bundar',
    synopsis:
      'Permainan logika sederhana dalam lagu ceria untuk melatih fokus dan daya ingat anak.',
    category: 'Lagu Edukasi · Permainan',
    duration: '01:58',
    durationSec: songSources.s4.duration,
    badge: 'PAUD / SD',
    meta: 'Gerak & Lagu',
    kind: 'song',
    theme: THEMES.songGold('music'),
    lyrics: songCues.s4
  },
  {
    id: 's5',
    title: 'Ambilkan Bulan Bu',
    synopsis:
      'Lagu pengantar tidur lembut bernuansa langit malam dan kasih sayang keluarga.',
    category: 'Lagu Edukasi · Pengantar Tidur',
    duration: '02:12',
    durationSec: songSources.s5.duration,
    badge: 'TENANG',
    meta: 'Malam Hari',
    kind: 'song',
    theme: THEMES.newsSpace('planet'),
    lyrics: songCues.s5
  },
  {
    id: 's6',
    title: 'Bintang Kecil',
    synopsis:
      'Mengenal keajaiban bintang di angkasa lewat melodi tenang yang mudah diikuti anak.',
    category: 'Lagu Edukasi · Astronomi Anak',
    duration: '02:30',
    durationSec: songSources.s6.duration,
    badge: 'FAVORIT',
    meta: 'Lirik Tersinkron',
    kind: 'song',
    theme: THEMES.songGold('star'),
    lyrics: songCues.s6
  }
];

// ---------------------------------------------------------------------------
// Belajar Items (Interactive 3-stage Video -> Quiz -> Summary)
// ---------------------------------------------------------------------------

const LEARN_FEATURED: MediaItem[] = [
  {
    id: 'lr1',
    title: 'Eksperimen Es yang Meleleh',
    synopsis:
      'Pelajari bagaimana energi panas mengubah es padat menjadi air cair lewat penjelasan narasi dan kuis interaktif.',
    category: 'Belajar · Sains Seru',
    duration: '08:00',
    durationSec: 480,
    badge: 'LANJUTKAN',
    meta: 'Audio + Kuis · 8 mnt',
    progress: 60,
    kind: 'learn',
    theme: THEMES.learnOcean('flask')
  },
  {
    id: 'lr2',
    title: 'Puzzle Logika: Urutan Benda',
    synopsis:
      'Latih ketajaman berpikir anak menemukan pola warna, angka, dan bentuk secara bertahap.',
    category: 'Belajar · Logika & Angka',
    duration: '05:00',
    durationSec: 300,
    badge: 'INTERAKTIF',
    meta: 'Logika · 5 mnt',
    progress: 30,
    kind: 'learn',
    theme: THEMES.learnRoyal('atom')
  },
  {
    id: 'lr3',
    title: 'Kata Sapa dalam 3 Bahasa',
    synopsis:
      'Belajar salam hangat dalam Bahasa Indonesia, Inggris, dan bahasa daerah Nusantara.',
    category: 'Belajar · Bahasa',
    duration: '06:00',
    durationSec: 360,
    badge: 'BARU',
    meta: 'Bahasa · 6 mnt',
    kind: 'learn',
    theme: THEMES.learnEmerald('cap')
  },
  {
    id: 'lc1',
    title: 'Siklus Air dalam 60 Detik',
    synopsis:
      'Bagaimana penguapan, kondensasi awan, dan hujan bekerja tanpa henti di bumi kita.',
    category: 'Belajar · Sains Alam',
    duration: '04:00',
    durationSec: 240,
    badge: 'HAMPIR SELESAI',
    meta: 'Audio + Kuis · 4 mnt',
    progress: 75,
    kind: 'learn',
    theme: THEMES.learnOcean('wave')
  },
  {
    id: 'lc2',
    title: 'Perkalian Pintar',
    synopsis:
      'Pahami perkalian sebagai penjumlahan berulang dengan contoh visual yang gampang diingat.',
    category: 'Belajar · Matematika',
    duration: '07:00',
    durationSec: 420,
    badge: 'GAME',
    meta: 'Aritmetika · 7 mnt',
    progress: 40,
    kind: 'learn',
    theme: THEMES.learnRoyal('atom')
  }
];

const LEARN_CHALLENGES: MediaItem[] = [
  {
    id: 'lch1',
    title: 'Kuis Sains Kilat',
    synopsis:
      'Uji pengetahuan sains harian dengan soal pilihan ganda cepat untuk anak dan orang tua.',
    category: 'Belajar · Tantangan Kuis',
    duration: '03:00',
    durationSec: 180,
    badge: 'QUIZ',
    meta: '10 Pertanyaan · ±3 mnt',
    kind: 'learn',
    theme: THEMES.newsBlue('flask')
  },
  {
    id: 'lch2',
    title: 'Tebak Benda 20 Detik',
    synopsis:
      'Tantangan refleks visual untuk melatih ketelitian dan pengenalan objek sekitar.',
    category: 'Belajar · Refleks Visual',
    duration: '04:00',
    durationSec: 240,
    badge: 'TANTANGAN',
    meta: 'Visual · 4 mnt',
    kind: 'learn',
    theme: THEMES.songGold('bulb')
  },
  {
    id: 'lch3',
    title: 'Ejaan Hari Ini',
    synopsis:
      'Latihan mengeja dan memahami makna kosakata bahasa Indonesia secara santai.',
    category: 'Belajar · Bahasa',
    duration: '05:00',
    durationSec: 300,
    badge: 'HARIAN',
    meta: 'Kosakata · 5 mnt',
    kind: 'learn',
    theme: THEMES.learnEmerald('cap')
  },
  {
    id: 'lc3',
    title: 'Cerita Rakyat Nusantara',
    synopsis:
      'Mengenal kekayaan budaya dan kearifan lokal Nusantara dari Sabang sampai Merauke.',
    category: 'Belajar · Dunia Sekitar',
    duration: '06:00',
    durationSec: 360,
    badge: 'BUDAYA',
    meta: 'Nusantara · 6 mnt',
    progress: 90,
    kind: 'learn',
    theme: THEMES.habitAmber('temple')
  },
  {
    id: 'lc4',
    title: 'Tubuh Kita Ajaib',
    synopsis:
      'Mengenal cara kerja jantung, otak, dan organ penting tubuh agar anak gemar hidup sehat.',
    category: 'Belajar · Anatomi',
    duration: '05:30',
    durationSec: 330,
    badge: 'SAINS',
    meta: 'Biologi · 5 mnt',
    progress: 15,
    kind: 'learn',
    theme: THEMES.simBio('brain')
  }
];

// ---------------------------------------------------------------------------
// Proyek & Eksplorasi: Simulation Scripts + Presets + Cards
// ---------------------------------------------------------------------------

export const SIM_SCRIPTS: Record<string, SimStep[]> = {
  planet: [
    { label: 'Matahari', icon: 'sun', hint: 'Pusat tata surya — sumber cahaya & panas.' },
    { label: 'Merkurius', icon: 'planet', hint: 'Planet terdekat, paling cepat mengelilingi matahari.' },
    { label: 'Venus', icon: 'planet', hint: 'Paling panas karena atmosfer tebalnya.' },
    { label: 'Bumi', icon: 'globe', hint: 'Rumah kita — punya air & kehidupan.' },
    { label: 'Mars', icon: 'planet', hint: 'Planet merah dengan gunung tertinggi.' },
    { label: 'Jupiter', icon: 'planet', hint: 'Raksasa gas terbesar di tata surya.' },
    { label: 'Saturnus', icon: 'planet', hint: 'Cincin es & batu mengelilinginya.' },
    { label: 'Neptunus', icon: 'wave', hint: 'Planet terjauh, angin sangat kencang.' }
  ],
  wave: [
    { label: 'Permukaan', icon: 'wave', hint: 'Zona terang — cahaya matahari masih masuk.' },
    { label: 'Zona Senja', icon: 'moon', hint: 'Cahaya mulai redup, warna biru gelap.' },
    { label: 'Zona Malam', icon: 'moon', hint: 'Gelap total, banyak makhluk bercahaya.' },
    { label: 'Dasar Laut', icon: 'flask', hint: 'Tekanan tinggi, suhu sangat dingin.' }
  ],
  leaf: [
    { label: 'Daun', icon: 'leaf', hint: 'Membuat makanan dari cahaya matahari.' },
    { label: 'Belalang', icon: 'bug', hint: 'Makan daun — konsumen pertama.' },
    { label: 'Katak', icon: 'bug', hint: 'Makan belalang — konsumen kedua.' },
    { label: 'Ular', icon: 'bug', hint: 'Makan katak — konsumen ketiga.' },
    { label: 'Elang', icon: 'star', hint: 'Puncak rantai makanan hutan.' }
  ],
  flame: [
    { label: 'Magma Naik', icon: 'flame', hint: 'Tekanan membawa magma ke permukaan.' },
    { label: 'Letusan', icon: 'flame', hint: 'Lava, abu, dan gas keluar dari kawah.' },
    { label: 'Aliran Lava', icon: 'wave', hint: 'Lava mengalir menuruni lereng.' },
    { label: 'Tanah Subur', icon: 'leaf', hint: 'Abu vulkanik membuat tanah gembur.' }
  ],
  cyclone: [
    { label: 'Uap Air', icon: 'wave', hint: 'Air laut menguap karena panas.' },
    { label: 'Awan Membentuk', icon: 'cloud', hint: 'Uap naik dan berkumpul jadi awan.' },
    { label: 'Hujan Turun', icon: 'cyclone', hint: 'Butiran air jatuh ke bumi.' },
    { label: 'Pelangi', icon: 'sun', hint: 'Cahaya menembus butiran air.' }
  ],
  brain: [
    { label: 'Lihat', icon: 'bulb', hint: 'Mata mengirim gambar ke otak.' },
    { label: 'Ingat', icon: 'brain', hint: 'Otak menyimpan pola yang pernah dilihat.' },
    { label: 'Ulangi', icon: 'atom', hint: 'Latihan membuat ingatan lebih kuat.' },
    { label: 'Panggil Ulang', icon: 'star', hint: 'Ingatan siap dipakai saat dibutuhkan.' }
  ],
  robot: [
    { label: 'Blok: Maju', icon: 'chevRight', hint: 'Robot bergerak satu langkah ke depan.' },
    { label: 'Blok: Belok', icon: 'chevDown', hint: 'Robot berputar 90 derajat.' },
    { label: 'Blok: Ulangi', icon: 'atom', hint: 'Perintah diulang beberapa kali.' },
    { label: 'Jalankan', icon: 'play', hint: 'Robot menjalankan seluruh program.' }
  ],
  temple: [
    { label: 'Pulau Sumatera', icon: 'temple', hint: 'Budaya Melayu & rumah gadang.' },
    { label: 'Pulau Jawa', icon: 'temple', hint: 'Candi, batik, dan wayang.' },
    { label: 'Pulau Bali', icon: 'temple', hint: 'Tarian & upacara adat.' },
    { label: 'Pulau Papua', icon: 'temple', hint: 'Tarian musyawarah & ukir kayu.' }
  ],
  atom: [
    { label: 'Tanah Liat', icon: 'atom', hint: 'Butir halus, mudah dibentuk.' },
    { label: 'Pasir', icon: 'atom', hint: 'Butir kasar, air cepat meresap.' },
    { label: 'Batu', icon: 'atom', hint: 'Padat & keras, tersusun mineral.' },
    { label: 'Humus', icon: 'leaf', hint: 'Lapisan hitam gembur, kaya unsur hara.' }
  ],
  star: [
    { label: 'Rasi Biduk', icon: 'star', hint: 'Tujuh bintang membentuk kuali.' },
    { label: 'Rasi Orion', icon: 'star', hint: 'Tiga bintang berbaris rapi.' },
    { label: 'Salib Selatan', icon: 'star', hint: 'Penunjuk arah di belahan bumi selatan.' },
    { label: 'Planet Terlihat', icon: 'planet', hint: 'Cahaya stabil, tidak berkedip.' }
  ]
};

export const INTERACTIVE_SIM_PRESETS: SimPreset[] = [
  {
    id: 'sim0',
    title: 'Jelajah Tata Surya',
    synopsis:
      'Terbang keliling 8 planet, amati orbit dan karakteristik tiap planet langsung dengan D-Pad TV.',
    controls: '← → pilih langkah · OK jalankan / buka penuh',
    duration: '±10 mnt',
    simKey: 'planet',
    theme: THEMES.simCosmos('planet'),
    steps: SIM_SCRIPTS.planet
  },
  {
    id: 'sim4',
    title: 'Siklus Air & Cuaca',
    synopsis:
      'Amati perjalanan air dari penguapan laut hingga terbentuknya awan, hujan, dan pelangi.',
    controls: '← → pilih fase · OK jalankan siklus',
    duration: '±9 mnt',
    simKey: 'cyclone',
    theme: THEMES.learnOcean('cyclone'),
    steps: SIM_SCRIPTS.cyclone
  },
  {
    id: 'sim3',
    title: 'Rantai Makanan Hutan',
    synopsis:
      'Susun produsen hingga predator puncak dan lihat bagaimana energi mengalir di ekosistem hutan.',
    controls: '← → pilih makhluk · OK rangkai energi',
    duration: '±7 mnt',
    simKey: 'leaf',
    theme: THEMES.simNature('leaf'),
    steps: SIM_SCRIPTS.leaf
  },
  {
    id: 'sim8',
    title: 'Robot & Coding Sederhana',
    synopsis:
      'Rangkai blok logika dasar untuk memprogram gerakan robot langsung di layar TV.',
    controls: '← → pilih blok · OK uji program',
    duration: '±10 mnt',
    simKey: 'robot',
    theme: THEMES.newsTech('robot'),
    steps: SIM_SCRIPTS.robot
  }
];

const SIM_CARDS_PRIMARY: MediaItem[] = [
  {
    id: 'sim0',
    title: 'Jelajah Tata Surya',
    synopsis: 'Terbang keliling 8 planet, pelajari orbit, ukuran, dan satelitnya cukup dengan D-Pad.',
    category: 'Simulasi TV · Astronomi',
    duration: '±10 mnt',
    durationSec: 600,
    badge: 'UNGGULAN',
    meta: '8 Langkah · D-Pad',
    progress: 50,
    kind: 'sim',
    simKey: 'planet',
    simControls: '← → pilih planet · OK lanjut langkah',
    theme: THEMES.simCosmos('planet')
  },
  {
    id: 'sim1',
    title: 'Ekosistem Laut Dalam',
    synopsis: 'Selami zona cahaya hingga palung terdalam dan temukan makhluk laut bercahaya.',
    category: 'Simulasi TV · Kelautan',
    duration: '±8 mnt',
    durationSec: 480,
    badge: 'INTERAKTIF',
    meta: '4 Zona · D-Pad',
    kind: 'sim',
    simKey: 'wave',
    simControls: '← → ubah kedalaman · OK periksa zona',
    theme: THEMES.learnOcean('wave')
  },
  {
    id: 'sim2',
    title: 'Otak & Daya Ingat',
    synopsis: 'Lihat bagaimana mata dan neuron bekerja merekam pola serta memanggil memori.',
    category: 'Simulasi TV · Biologi',
    duration: '±12 mnt',
    durationSec: 720,
    badge: 'SAINS',
    meta: '4 Tahap · D-Pad',
    kind: 'sim',
    simKey: 'brain',
    simControls: '← → pilih tahap · OK aktifkan neuron',
    theme: THEMES.simBio('brain')
  },
  {
    id: 'sim3',
    title: 'Rantai Makanan Hutan',
    synopsis: 'Susun rantai makanan dari daun hingga elang dan saksikan aliran energi.',
    category: 'Simulasi TV · Ekologi',
    duration: '±7 mnt',
    durationSec: 420,
    badge: 'INTERAKTIF',
    meta: '5 Tingkat · D-Pad',
    kind: 'sim',
    simKey: 'leaf',
    simControls: '← → pilih makhluk · OK pasang rantai',
    theme: THEMES.simNature('leaf')
  },
  {
    id: 'sim4',
    title: 'Siklus Air & Cuaca',
    synopsis: 'Simulasikan penguapan air laut, pembentukan awan hujan, hingga munculnya pelangi.',
    category: 'Simulasi TV · Cuaca',
    duration: '±9 mnt',
    durationSec: 540,
    badge: 'POPULER',
    meta: '4 Fase · D-Pad',
    kind: 'sim',
    simKey: 'cyclone',
    simControls: '← → pilih fase · OK picu cuaca',
    theme: THEMES.newsBlue('cyclone')
  }
];

const SIM_CARDS_EXPLORE: MediaItem[] = [
  {
    id: 'sim6',
    title: 'Magma & Gunung Berapi',
    synopsis: 'Amati tekanan magma, letusan vulkanik, hingga abu subur di lereng pegunungan.',
    category: 'Simulasi TV · Geologi',
    duration: '±8 mnt',
    durationSec: 480,
    badge: 'POPULER',
    meta: '4 Tahap · D-Pad',
    kind: 'sim',
    simKey: 'flame',
    simControls: '← → atur tekanan · OK letuskan',
    theme: THEMES.newsFlame('flame')
  },
  {
    id: 'sim8',
    title: 'Robot & Coding Sederhana',
    synopsis: 'Program gerakan robot langkah demi langkah memakai blok visual tanpa keyboard.',
    category: 'Simulasi TV · Coding',
    duration: '±10 mnt',
    durationSec: 600,
    badge: 'LOGIKA',
    meta: '4 Blok · D-Pad',
    kind: 'sim',
    simKey: 'robot',
    simControls: '← → pilih blok · OK jalankan',
    theme: THEMES.newsTech('robot')
  },
  {
    id: 'sim10',
    title: 'Peta Nusantara',
    synopsis: 'Jelajahi kekayaan budaya pulau Sumatera, Jawa, Bali, hingga Papua.',
    category: 'Simulasi TV · Budaya',
    duration: '±9 mnt',
    durationSec: 540,
    badge: 'PEMULA',
    meta: '4 Pulau · D-Pad',
    kind: 'sim',
    simKey: 'temple',
    simControls: '← → geser pulau · OK lihat budaya',
    theme: THEMES.habitAmber('temple')
  },
  {
    id: 'sim11',
    title: 'Pasir, Batuan & Tanah',
    synopsis: 'Bandingkan tekstur tanah liat, pasir, batuan mineral, dan humus penyubur tanaman.',
    category: 'Simulasi TV · Geosains',
    duration: '±5 mnt',
    durationSec: 300,
    badge: 'PEMULA',
    meta: '4 Sampel · D-Pad',
    kind: 'sim',
    simKey: 'atom',
    simControls: '← → pilih sampel · OK periksa',
    theme: THEMES.learnEmerald('atom')
  },
  {
    id: 'sim12',
    title: 'Langit Malam & Rasi Bintang',
    synopsis: 'Arahkan teleskop virtual untuk mengenali Rasi Biduk, Orion, dan Salib Selatan.',
    category: 'Simulasi TV · Astronomi',
    duration: '±7 mnt',
    durationSec: 420,
    badge: 'PEMULA',
    meta: '4 Rasi · D-Pad',
    kind: 'sim',
    simKey: 'star',
    simControls: '← → putar teleskop · OK zoom',
    theme: THEMES.songGold('star')
  }
];

// ---------------------------------------------------------------------------
// Karakter & Habit: Daily Family Habit Tracker
// ---------------------------------------------------------------------------

export const DAILY_HABITS: HabitMission[] = [
  {
    id: 'hb1',
    title: 'Ucap Terima Kasih',
    description: 'Biasakan bersyukur kepada ayah, ibu, dan siapa saja hari ini.',
    stars: 2,
    icon: 'hands',
    accent: '#facc15',
    gradient: 'linear-gradient(135deg, #2b180b 0%, #b45309 65%, #fbbf24 100%)'
  },
  {
    id: 'hb2',
    title: 'Ibadah Tepat Waktu',
    description: 'Berdoa dan beribadah tepat waktu bersama keluarga di rumah.',
    stars: 3,
    icon: 'clock',
    accent: '#60a5fa',
    gradient: 'linear-gradient(135deg, #0d1a3d 0%, #1d4ed8 65%, #60a5fa 100%)'
  },
  {
    id: 'hb3',
    title: 'Rapikan Meja & Mainan',
    description: 'Kembalikan buku dan mainan ke tempatnya setelah selesai dipakai.',
    stars: 2,
    icon: 'check',
    accent: '#4ade80',
    gradient: 'linear-gradient(135deg, #0c261d 0%, #15803d 65%, #4ade80 100%)'
  },
  {
    id: 'hb4',
    title: 'Berbagi & Empati',
    description: 'Dengarkan perasaan teman atau saudara dengan penuh perhatian.',
    stars: 2,
    icon: 'heart',
    accent: '#f472b6',
    gradient: 'linear-gradient(135deg, #2b102f 0%, #be185d 65%, #f472b6 100%)'
  },
  {
    id: 'hb5',
    title: 'Baca & Cerita 15 Menit',
    description: 'Luangkan waktu membaca atau berdiskusi cerita moral sebelum tidur.',
    stars: 3,
    icon: 'book',
    accent: '#c084fc',
    gradient: 'linear-gradient(135deg, #1b1240 0%, #6d28d9 65%, #a855f7 100%)'
  }
];

// ---------------------------------------------------------------------------
// Playlist Saya Items
// ---------------------------------------------------------------------------

const PLAYLIST_CURATED: MediaItem[] = [
  {
    id: 'pl1',
    title: 'StikerNews Pagi Keluarga',
    synopsis: 'Kumpulan 5 episode berita sains ramah anak untuk menemani sarapan keluarga.',
    category: 'Playlist · StikerNews',
    duration: '12 mnt',
    durationSec: 720,
    badge: 'GRATIS',
    meta: '5 Episode Audio · StikerNews',
    kind: 'playlist',
    playlistSource: 'StikerNews',
    theme: THEMES.playlistGlow('audio')
  },
  {
    id: 'pl2',
    title: 'Lagu Bangun Tidur Nyaman',
    synopsis: 'Antrean lagu edukasi ceria lengkap dengan lirik karaoke untuk memulai pagi.',
    category: 'Playlist · Lagu Edukasi',
    duration: '15 mnt',
    durationSec: 900,
    badge: 'GRATIS',
    meta: '6 Lagu · Lirik',
    kind: 'playlist',
    playlistSource: 'Lagu Edukasi',
    theme: THEMES.newsBlue('music')
  },
  {
    id: 'pl3',
    title: 'Sains Seru untuk Anak Penasaran',
    synopsis: 'Materi sains pilihan mulai dari siklus air hingga eksperimen perubahan wujud.',
    category: 'Playlist · Belajar',
    duration: '20 mnt',
    durationSec: 1200,
    badge: 'GRATIS',
    meta: '5 Materi · Belajar',
    kind: 'playlist',
    playlistSource: 'Belajar',
    theme: THEMES.learnOcean('flask')
  },
  {
    id: 'pl4',
    title: 'Cerita Moral Jelajah Nusantara',
    synopsis: 'Koleksi kisah pengantar tidur penuh pesan budi pekerti dari seluruh Indonesia.',
    category: 'Playlist · Karakter',
    duration: '35 mnt',
    durationSec: 2100,
    badge: 'PREMIUM',
    meta: '10 Cerita · Terkunci',
    locked: true,
    kind: 'playlist',
    playlistSource: 'Karakter',
    theme: THEMES.habitAmber('temple')
  },
  {
    id: 'pl5',
    title: 'Screensaver Tidur Edukatif',
    synopsis: 'Mode audio meredup dengan lagu pengantar tidur lembut untuk malam yang tenang.',
    category: 'Playlist · Malam Hari',
    duration: '45 mnt',
    durationSec: 2700,
    badge: 'PREMIUM',
    meta: 'Mode Redup · Terkunci',
    locked: true,
    kind: 'playlist',
    playlistSource: 'Lagu Edukasi',
    theme: THEMES.newsSpace('moon')
  }
];

// ---------------------------------------------------------------------------
// Swimlane Catalog per Menu
// ---------------------------------------------------------------------------

export const MENU_CATALOG: Record<Exclude<MenuId, 'settings'>, ContentRowData[]> = {
  home: [
    {
      id: 'home-continue',
      title: 'Lanjutkan Belajar & Audio Keluarga',
      subtitle: 'Langsung sambung dari progres terakhir',
      items: [STIKER_FEATURED[0], LEARN_FEATURED[0], SONG_ITEMS[0], SIM_CARDS_PRIMARY[0]]
    },
    {
      id: 'home-stikernews',
      title: 'StikerNews Hari Ini',
      subtitle: 'Penjelasan AI animasi ramah anak segala usia',
      items: STIKER_FEATURED
    },
    {
      id: 'home-songs-learn',
      title: 'Lagu Edukasi & Latihan Interaktif',
      subtitle: 'Bernyanyi sambil belajar logika dan bahasa',
      items: [SONG_ITEMS[1], SONG_ITEMS[2], LEARN_FEATURED[1], LEARN_FEATURED[2], SONG_ITEMS[5]]
    },
    {
      id: 'home-explore',
      title: 'Eksplorasi Simulasi & Karakter',
      subtitle: 'Kendalikan langsung dengan remote D-Pad TV',
      items: [SIM_CARDS_PRIMARY[1], SIM_CARDS_PRIMARY[3], SIM_CARDS_EXPLORE[1]]
    }
  ],
  news: [
    {
      id: 'news-trending',
      title: 'Pilihan Utama StikerNews',
      subtitle: 'Topik sains, alam, dan teknologi terkini',
      items: STIKER_FEATURED
    },
    {
      id: 'news-sd',
      title: 'Edisi SD — Penasaran Dunia Sekitar',
      subtitle: 'Durasi ringkas 1 menit penuh fakta seru',
      items: STIKER_LEVEL_SD
    },
    {
      id: 'news-advance',
      title: 'SMP, SMA & SMK — Wawasan Lanjutan',
      subtitle: 'Fisika, astronomi, jaringan, dan literasi digital',
      items: STIKER_LEVEL_EXPLORE
    }
  ],
  songs: [
    {
      id: 'songs-featured',
      title: 'Lagu Edukasi & Karaoke Keluarga',
      subtitle: 'Dilengkapi lirik tersinkron di layar TV',
      items: SONG_ITEMS
    },
    {
      id: 'songs-night',
      title: 'Lagu Pengantar Tidur & Santai',
      subtitle: 'Nada lembut untuk sore dan malam hari',
      items: [SONG_ITEMS[5], SONG_ITEMS[6], SONG_ITEMS[0], SONG_ITEMS[3]]
    }
  ],
  learn: [
    {
      id: 'learn-active',
      title: 'Materi & Sesi Belajar Interaktif',
      subtitle: 'Penjelasan audio, kuis D-Pad, dan ringkasan bintang',
      items: LEARN_FEATURED
    },
    {
      id: 'learn-challenge',
      title: 'Kuis Kilat & Wawasan Nusantara',
      subtitle: 'Tantangan cepat 3–6 menit bersama orang tua',
      items: LEARN_CHALLENGES
    }
  ],
  projects: [
    {
      id: 'projects-core',
      title: 'Simulasi Sains & Alam Interaktif',
      subtitle: 'Tekan OK untuk membuka simulasi layar penuh',
      items: SIM_CARDS_PRIMARY
    },
    {
      id: 'projects-explorer',
      title: 'Eksplorasi Pemula & Coding',
      subtitle: 'Geologi, peta Nusantara, robotika, dan teleskop',
      items: SIM_CARDS_EXPLORE
    }
  ],
  character: [],
  playlist: [
    {
      id: 'playlist-curated',
      title: 'Koleksi Playlist Keluarga',
      subtitle: 'Putar antrean video, lagu, dan cerita berturut-turut',
      items: PLAYLIST_CURATED
    }
  ]
};

/** Konversi MediaItem menjadi TrackSource playable untuk player.svelte.ts. */
export function mediaToTrack(item: MediaItem, queue?: MediaItem[]): { track: TrackSource; queue: TrackSource[] } {
  const build = (m: MediaItem): TrackSource => ({
    id: m.id,
    kind: m.kind === 'song' ? 'song' : 'news',
    isPremium: Boolean(m.is_premium ?? m.isPremium ?? m.premium),
    title: m.title,
    subtitle: m.meta ?? m.category,
    category: m.category,
    duration: m.durationSec || parseDurationSec(m.duration),
    icon: m.theme.icon,
    gradient: m.theme.gradient,
    description: m.synopsis,
    podcastText: m.podcastText,
    lyrics: m.lyrics,
    src: m.src || m.audioUrl || undefined,
    podcastSrc: m.podcastUrl || undefined
  });

  const track = build(item);
  const builtQueue = queue?.length ? queue.map(build) : [track];
  return { track, queue: builtQueue };
}

// ---------------------------------------------------------------------------
// Legacy HomeContent preserved for contentService compatibility
// ---------------------------------------------------------------------------

export const homeContent: HomeContent = {
  profileName: 'Bagus',
  hero: [
    {
      id: 'h1',
      badge: 'STIKERNEWS HARI INI',
      titleTop: 'Kenapa Kita Merasa',
      titleAccent: 'Kesal Saat Lapar?',
      description:
        'Saat lapar, tubuh mengeluarkan hormon tertentu yang bisa memengaruhi suasana hati dan membuat kita lebih mudah marah.',
      visualIcons: ['brain', 'utensils'],
      gradient: 'linear-gradient(135deg,#0ea5e9,#1e3a8a)'
    }
  ],
  songOfDay: {
    id: 'sod1',
    title: 'Jejak Digitalku',
    artist: 'Jejak Digitalku',
    duration: 154,
    icon: 'music',
    gradient: 'linear-gradient(135deg, #f59e0b, #7c3aed 60%, #0ea5e9)'
  },
  characters: [
    { id: 'k1', title: 'Ucap Terima Kasih', description: 'Biasakan bersyukur kepada siapa saja', icon: 'hands', tone: 'amber' },
    { id: 'k2', title: 'Rendah Hati', description: 'Tidak sombong meski memiliki banyak kelebihan', icon: 'leaf', tone: 'green' },
    { id: 'k3', title: 'Empati', description: 'Merasakan dan memahami perasaan orang lain', icon: 'heart', tone: 'pink' },
    { id: 'k4', title: 'Sholat Tepat Waktu', description: 'Tidak menunda ibadah wajib setiap waktu', icon: 'clock', tone: 'blue' }
  ],
  newsByLevel: {
    SD: [],
    SMP: [],
    SMA: [],
    SMK: []
  }
};
