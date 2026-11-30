# MBG-Chain

Prototype aplikasi blockchain untuk melacak batch **Makan Bergizi Gratis (MBG)** dari dapur SPPG sampai disajikan di sekolah. Smart contract menegakkan aturan BGN: makanan harus dikonsumsi paling lambat **4 jam** setelah selesai dimasak.

DTSC6018001 Prototyping Blockchain Project · Kelompok 1 (Aditya, Raditya, Firaz, Khaidzir, William)

## Arsitektur singkat

```
Aplikasi React (frontend/) ──► client/mbgchain.js (Web3.js) ──► node EVM (Ganache lokal / Sepolia) ──► contracts/MBGChain.sol
```

- **Tanpa server back-end terpisah.** Logika bisnis dan data pencatatan ada di smart contract; aplikasi membaca dan menulis langsung lewat Web3.js.
- **Jaringan berizin.** Hanya petugas yang didaftarkan admin BGN yang bisa mencatat. Membaca data terbuka untuk siapa pun (verifikasi publik oleh orang tua/pengawas).
- **Penerima menandatangani serah terima.** Kurir mencatat saat mengambil batch, PIC sekolah mencatat saat menerima.
- **Aturan 4 jam memakai waktu blok**, bukan jam perangkat pengguna. Penyajian setelah batas ditolak kontrak.
- **Tanpa pop-up dompet.** Akun petugas dikelola jaringan (di prototype: akun Ganache), sesuai desain UI Session 10.

## Struktur folder

| Path | Isi |
|---|---|
| `contracts/MBGChain.sol` | Smart contract (Solidity ^0.8.24) |
| `client/mbgchain.js` | Penghubung aplikasi ↔ kontrak (Web3.js), dipakai React, script, dan test |
| `frontend/` | Aplikasi web React.js + Vite (workspace npm), desain dari UI design Session 10 |
| `scripts/compile.js` · `deploy.js` | Kompilasi dengan solc-js dan deploy dengan Web3.js |
| `scripts/chain.js` · `seed.js` · `demo.js` | Blockchain lokal Ganache, data demo, demo alur kritis tanpa UI |
| `test/MBGChain.test.js` | 25 unit test (Mocha) + tabel pemakaian gas |
| `tools/e2e_playwright.py` | Uji end-to-end aplikasi di browser (opsional, Python + Playwright) |

## Menjalankan

Lihat [panduan demo di macOS](docs/Panduan-Demo-macOS.md) untuk urutan presentasi dan langkah troubleshooting.

Prasyarat: Node.js 20.19 atau lebih baru (diuji di Node 22).

```bash
npm install          # sekali: kontrak, klien, dan aplikasi React
npm test             # compile + 25 unit test + tabel gas

npm run chain        # terminal 1: blockchain lokal, biarkan tetap berjalan
npm run deploy       # terminal 2: compile + deploy dengan Web3.js
npm run seed         # isi data demo (6 organisasi, 7 petugas, 6 batch)
npm run app          # buka http://localhost:5173
```

- Masuk memakai salah satu **akun demo** di bawah, kata sandi `mbgchain`. Verifikasi batch dan halaman pantau pengawas bisa dibuka tanpa login.
- `npm run app:host` membuka aplikasi untuk HP di Wi-Fi yang sama. Kamera untuk memindai QR butuh HTTPS; tanpa itu pakai input kode batch.
- **Alat demo presentasi:** menu Profil → *Alat demo · jaringan lokal* memajukan jam blockchain 15 menit / 1 jam, supaya batch terlihat berpindah ke Mendekati batas dan Kedaluwarsa tanpa menunggu.
- Untuk mengulang dari awal: hentikan `npm run chain` (Ctrl+C), lalu jalankan lagi `chain → deploy → seed`. Alamat kontrak lokal selalu `0xe78A0F7E598Cc8b0Bb87894B0F60dD2a88d6a8Ab`.
- `npm run demo` menjalankan alur kritis PIC sekolah lewat klien Web3.js tanpa UI (mengubah data seed).
- Memakai **Ganache GUI**? Isi `RPC_URL=http://127.0.0.1:7545` di file `.env` sebelum `npm run deploy` dan `npm run app`.

## Akun demo (jaringan lokal)

| ID petugas | Nama | Organisasi | Peran di aplikasi |
|---|---|---|---|
| ADM-BGN-001 | Admin BGN | Badan Gizi Nasional | Kelola organisasi & petugas |
| SPPG-CB-007 | Rina | SPPG Cakung Barat | Petugas dapur |
| KUR-MLC-012 | Budi | Mitra Logistik Cakung | Kurir |
| KUR-MLC-015 | Rudi | Mitra Logistik Cakung | Kurir |
| PIC-RI03-021 | Sinta | SDN Rawa Indah 03 | PIC sekolah (alur kritis) |
| PIC-RI05-004 | Dimas | SDN Rawa Indah 05 | PIC sekolah |
| PKM-CKG-002 | dr. Andi | Puskesmas Cakung | Petugas Puskesmas |
| SPPG-PG-003 | Yusuf | SPPG Pulo Gebang | Petugas dapur |

Data demo meniru skenario prototype Session 10: setelah `npm run seed`, B-0001 sudah lewat batas 25 menit, B-0002 tersisa 45 menit, B-0003 tersisa 1 jam 35 menit, dan B-0004 sedang diantar kurir.

## Fungsi smart contract

| Fungsi | Dipanggil oleh | Use case |
|---|---|---|
| `daftarkanOrganisasi`, `daftarkanPetugas`, `nonaktifkanPetugas` | Admin BGN | Kelola peserta jaringan |
| `daftarkanBatch` | Petugas dapur SPPG | UC-01 |
| `catatSelesaiMasak` | Petugas dapur SPPG | UC-02 (hitungan 4 jam dimulai) |
| `ambilBatch` | Kurir | UC-03 |
| `terimaBatch` | PIC sekolah tujuan | UC-04 |
| `cekKelayakan` (baca) | Siapa pun | UC-05, UC-09, UC-11 |
| `catatPenyajian` | PIC sekolah tujuan | UC-06 |
| `tolakBatch` | PIC sekolah tujuan | UC-07 |
| `laporkanInsiden` | PIC sekolah tujuan / Puskesmas | UC-08 |
| `lihatBatch`, `profilPetugas` (baca) | Siapa pun | UC-10, UC-12 |

## Pengujian

- `npm test`: 25 unit test untuk kontrak dan klien Web3.js, termasuk aturan 4 jam dengan memajukan jam blockchain.
- `tools/e2e_playwright.py` (opsional): 24 langkah uji di browser untuk semua peran. Jalankan `npm run app:build`, `npx vite preview` di folder `frontend`, lalu `pip install playwright && playwright install chromium && python tools/e2e_playwright.py`.

## Deploy ke testnet Sepolia (opsional)

1. Salin `.env.example` menjadi `.env`, isi `RPC_URL` (endpoint Sepolia) dan `PRIVATE_KEY` akun uji yang punya Sepolia ETH.
2. Jalankan `npm run deploy`. Hasilnya tersimpan di `deployments/sepolia.json`.

`seed.js` dan aplikasi demo dirancang untuk jaringan lokal: akun petugas di Ganache dikelola node, sedangkan di testnet setiap petugas perlu penandatangan sendiri.

## Catatan keamanan

- Akun Ganache memakai mnemonic publik dan tidak dikunci; kata sandi akun demo hanya diperiksa di aplikasi. Hanya untuk jaringan lokal.
- Jangan pernah commit file `.env` atau private key.
