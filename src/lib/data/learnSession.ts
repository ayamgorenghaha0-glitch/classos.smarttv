import type { IconName } from '../icons';

/** Materi belajar yang dibuka dari kartu mana pun di halaman Belajar. */
export interface LearnMaterial {
  title: string;
  desc?: string;
  /** Label kategori/topik, mis. "Sains Seru · Video · 4 mnt". */
  category?: string;
  icon?: IconName;
  gradient?: string;
}

export interface LearnQuestion {
  q: string;
  options: string[];
  /** Indeks jawaban benar pada `options`. */
  answer: number;
}

export interface LearnSessionPlan {
  /** Teks narasi TTS + subtitle tahap video. */
  narration: string;
  /** Poin ringkasan di tahap akhir. */
  points: string[];
  questions: LearnQuestion[];
}

const q = (question: string, options: string[], answer: number): LearnQuestion => ({
  q: question,
  options,
  answer
});

function genericPlan(m: LearnMaterial): LearnSessionPlan {
  const topic = m.category?.split('·')[0]?.trim() || 'materi ini';
  const gist = (m.desc ?? m.title)
    .replace(/[.?!]+$/, '')
    .split(/[.!?]/)[0]
    ?.slice(0, 80) ?? m.title;
  return {
    narration: `${m.title}. ${gist}. Ayo kita pelajari bersama dan uji pemahamanmu dengan beberapa pertanyaan seru.`,
    points: [
      `Kamu telah mempelajari "${m.title}".`,
      `Topik ini termasuk ${topic}.`,
      'Coba ceritakan kembali poin pentingnya kepada keluarga.'
    ],
    questions: [
      q(`Apa yang kamu pelajari dari "${m.title}"?`, [gist, 'Tidur lebih nyenyak', 'Memasak kue', 'Bermain bola'], 0),
      q(
        'Bagaimana perasaanmu setelah belajar hari ini?',
        ['Penasaran & semangat belajar', 'Bosan sekali', 'Ingin tidur terus', 'Tidak tertarik belajar'],
        0
      )
    ]
  };
}

/** Rencana sesi belajar KONTEKSTUAL: hanya dari judul+isi materi, tanpa bank soal statis. */
export function planFor(material: LearnMaterial): LearnSessionPlan {
  return genericPlan(material);
}
