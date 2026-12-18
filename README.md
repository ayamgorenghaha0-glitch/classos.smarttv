# ClassOS Family — Hisense VIDAA OS

    npm install
    npm run dev      # buka http://localhost:5173 (stage 1920x1080, auto-scale di PC)
    npm run check    # svelte-check (TypeScript strict)
    npm run build    # output dist/ (target chrome80, base './')

Ganti data: `src/lib/data/contentService.ts` (fetch backend) — bentuk data: `src/lib/types.ts` (`HomeContent`).
Gambar sungguhan: isi `imageUrl` pada slide hero / news / playlist.
Remote: Arrow = navigasi, Enter = pilih, 461/8/ESC = kembali, Home = beranda.

## Token-Guard & File Read Budget (WAJIB)
1. **Hard-Cap Read (Max 5 File per Sesi):** Dilarang melakukan full-repo scan (`find_by_name`, `list_dir` berulang, atau membaca >5 file dalam satu task).
2. **Targeted Lookup First:** Gunakan `grep` 1x dengan kata kunci spesifik untuk menemukan lokasi komponen/store sebelum memanggil `read_file`.
3. **Strict Scope Lock:** Hanya baca dan ubah file yang tercantum di `TARGET FILES` (atau hasil 1x `grep` yang relevan langsung). Dilarang membaca file konfigurasi, CSS global, atau view lain yang tidak diminta.
4. **No Full-File Rewrite jika Patch Kecil:** Gunakan edit terarah (`multi_edit` / patch baris) alih-alih menulis ulang seluruh isi file besar.
5. **Circuit Breaker:** Maksimal 2x percobaan perbaikan jika `npm run check && npm run build` error. Jika percobaan ke-2 tetap gagal, hentikan eksekusi dan tampilkan pesan error terakhir saja.