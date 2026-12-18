import type { TrackSource } from '../audio/player.svelte';

/**
 * Contoh lirik tersinkron (detik) — satu set per lagu, disusun proporsional
 * terhadap durasi masing-masing trek di `songSources` di bawah.
 */

export const pelangiCues: { at: number; text: string }[] = [
  { at: 0, text: 'Pelangi-pelangi, alangkah indahmu' },
  { at: 19, text: 'Berwarna-warni jua' },
  { at: 38, text: 'Siapakah gerangan pewarna warnanya' },
  { at: 57, text: 'Pelangi-pelangi, alangkah indahmu' },
  { at: 76, text: 'Berwarna-warni jua' },
  { at: 95, text: 'Melintas di langit' },
  { at: 114, text: 'Siapakah gerangan pewarna warnanya' },
  { at: 133, text: 'Pelangi-pelangi, alangkah indahmu' },
  { at: 152, text: 'Berwarna-warni jua' },
  { at: 160, text: 'Jua' }
];

const balonkuCues: { at: number; text: string }[] = [
  { at: 0, text: 'Balonku ada lima' },
  { at: 4, text: 'Rupa-rupa warnanya' },
  { at: 9, text: 'Hijau, kuning, kelabu' },
  { at: 13, text: 'Merah muda dan biru' },
  { at: 18, text: 'Meletus balon hijau' },
  { at: 22, text: 'Dik!' },
  { at: 26, text: 'Hatiku sangat kacau' },
  { at: 31, text: 'Balonku tinggal empat' },
  { at: 35, text: 'Rupa-rupa warnanya' },
  { at: 40, text: 'Kuning, hijau, kelabu' },
  { at: 44, text: 'Merah muda dan biru' },
  { at: 49, text: 'Meletus balon kuning' },
  { at: 53, text: 'Dik!' },
  { at: 57, text: 'Hatiku sangat kacau' },
  { at: 62, text: 'Balonku tinggal tiga' },
  { at: 66, text: 'Rupa-rupa warnanya' },
  { at: 71, text: 'Kuning, hijau, kelabu' },
  { at: 75, text: 'Merah muda dan biru' },
  { at: 80, text: 'Meletus balon merah muda' },
  { at: 84, text: 'Dik!' },
  { at: 88, text: 'Hatiku sangat kacau' },
  { at: 93, text: 'Balonku tinggal dua' },
  { at: 97, text: 'Kuning, hijau, kelabu' },
  { at: 102, text: 'Merah muda dan biru' },
  { at: 106, text: 'Meletus balon biru' },
  { at: 110, text: 'Dik!' },
  { at: 114, text: 'Hatiku sangat kacau' },
  { at: 119, text: 'Balonku tinggal satu' },
  { at: 124, text: 'Warnanya hilang semua' },
  { at: 129, text: 'Balonku hilang' },
  { at: 134, text: 'Hatiku kacau'
  }
];

const naikDelmanCues: { at: number; text: string }[] = [
  { at: 0, text: 'Naik delman, delman, delman' },
  { at: 10, text: 'Jalan-jalan ke kota tua' },
  { at: 20, text: 'Lihat-lihat orang yang lalu lalang' },
  { at: 30, text: 'Naik delman, delman, delman' },
  { at: 40, text: 'Hujan gerimis, roda berbunyi' },
  { at: 50, text: 'Penumpang duduk berbaris rapi' },
  { at: 60, text: 'Naik delman, delman, delman' },
  { at: 70, text: 'Sampai di alun-alun kota' },
  { at: 80, text: 'Naik delman, delman, delman' },
  { at: 90, text: 'Teman-teman turun berurutan' },
  { at: 100, text: 'Mereka berlari ke pasar' },
  { at: 110, text: 'Naik delman, delman, delman' },
  { at: 118, text: 'Delman berputar, kota pun riang'
  }
];

const topiBundarCues: { at: number; text: string }[] = [
  { at: 0, text: 'Topi saya bundar' },
  { at: 9, text: 'Bundar topi saya' },
  { at: 18, text: 'Kalau tidak bundar' },
  { at: 27, text: 'Bukan topi saya' },
  { at: 36, text: 'Topi saya bundar' },
  { at: 45, text: 'Bundar topi saya' },
  { at: 54, text: 'Kalau tidak bundar' },
  { at: 63, text: 'Bukan topi saya' },
  { at: 72, text: 'Topi saya bundar' },
  { at: 81, text: 'Bundar topi saya' },
  { at: 90, text: 'Bukan topi saya, bukan topi saya' },
  { at: 99, text: 'Topi saya bundar, bundar topi saya' },
  { at: 108, text: 'Kalau tidak bundar, bukan topi saya'
  }
];

const ambilkanBulanCues: { at: number; text: string }[] = [
  { at: 0, text: 'Ambilkan bulan, Bu' },
  { at: 11, text: 'Ambilkan bulan' },
  { at: 22, text: 'Bulan di atas pohon cemara' },
  { at: 33, text: 'Jatuh ke dalam sumur' },
  { at: 44, text: 'Ambilkan bulan, Bu' },
  { at: 55, text: 'Ambilkan bulan' },
  { at: 66, text: 'Bulan di atas dahan' },
  { at: 77, text: 'Mungil, mungil mengerut' },
  { at: 88, text: 'Ambilkan bulan, Bu' },
  { at: 99, text: 'Ambilkan bulan' },
  { at: 110, text: 'Bulan di langit biru' },
  { at: 121, text: 'Temani kita tidur'
  }
];

const bintangCues: { at: number; text: string }[] = [
  { at: 0, text: 'Bintang kecil di langit yang biru' },
  { at: 11, text: 'Bintang kecil bersinar terang' },
  { at: 22, text: 'Bintang kecil di malam hari' },
  { at: 33, text: 'Menemani kita semua' },
  { at: 44, text: 'Bintang kecil di langit yang biru' },
  { at: 55, text: 'Bintang kecil bersinar terang' },
  { at: 66, text: 'Bintang kecil di malam hari' },
  { at: 77, text: 'Menemani kita semua' },
  { at: 88, text: 'Kau berkelip bagai mutiara' },
  { at: 99, text: 'Di atas atap rumahku' },
  { at: 110, text: 'Setiap malam engkau datang' },
  { at: 121, text: 'Bercerita dalam diam' },
  { at: 132, text: 'Bintang kecil di langit yang biru' },
  { at: 141, text: 'Sampai jumpa lagi'
  }
];

/** Jingle orisinal "Jejak Digitalku" — lagu hari ini di Beranda (id `sod1`). */
const jejakDigitalkuCues: { at: number; text: string }[] = [
  { at: 0, text: 'Jejak digital, jejak digital' },
  { at: 13, text: 'Mulai hari ini kita belajar seru' },
  { at: 26, text: 'Layar bersinar, pengetahuan tumbuh' },
  { at: 39, text: 'Jejak digital, jejak digital' },
  { at: 52, text: 'Main sambil belajar, lagupun dinyanyi' },
  { at: 65, text: 'Berteman dengan teknologi yang bijak' },
  { at: 78, text: 'Jejak digital, jejak digital' },
  { at: 91, text: 'Jejak digital, jejak digital' },
  { at: 104, text: 'Jejak digital, jejak digital' },
  { at: 117, text: 'Jejak digital, jejak digital' },
  { at: 130, text: 'Jejak digital, jejak digital' },
  { at: 143, text: 'Jejak digital, jejak digital'
  }
];

/** Sumber trek: kosong = mode simulasi (tanpa berkas audio di repo ini). */
export const songSources: Record<string, TrackSource> = {
  s1: { id: 's1', title: 'Pelangi-Pelangi', duration: 168 },
  s2: { id: 's2', title: 'Balonku', duration: 140 },
  s3: { id: 's3', title: 'Naik Delman', duration: 125 },
  s4: { id: 's4', title: 'Topi Saya Bundar', duration: 118 },
  s5: { id: 's5', title: 'Ambilkan Bulan Bu', duration: 132 },
  s6: { id: 's6', title: 'Bintang Kecil', duration: 150 }
};

export const songCues: Record<string, { at: number; text: string }[]> = {
  sod1: jejakDigitalkuCues,
  s1: pelangiCues,
  s2: balonkuCues,
  s3: naikDelmanCues,
  s4: topiBundarCues,
  s5: ambilkanBulanCues,
  s6: bintangCues
};
