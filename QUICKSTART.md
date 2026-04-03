# 🚀 Quick Start Guide

## Cara Cepat Menggunakan TikTok Scraper

### 1. Install Dependencies (Sudah done ✅)

```bash
npm install
```

### 2. Jalankan Mode Interaktif

```bash
npm start
```

Lalu ikuti instruksi di layar.

### 3. Scraping Berdasarkan Username

```bash
# Format: npm run scrape:user <username> [jumlah_video]
npm run scrape:user justinbieber 10
```

### 4. Scraping Single Video

```bash
# Format: npm run scrape:video <url_video_tiktok>
npm run scrape:video https://www.tiktok.com/@username/video/1234567890
```

### 5. Lihat Hasil

Hasil scraping disimpan di folder `output/` dengan format JSON.

## Contoh Hasil

Setelah menjalankan scraper, cek folder output:

```bash
ls -la output/
```

## Troubleshooting

### Error: Puppeteer chromium not found
```bash
npm install puppeteer --reinstall
```

### Timeout errors
Edit file `.env` dan increase timeout:
```
PAGE_TIMEOUT=60000
```

### Browser crashes
Set headless mode ke false di `.env`:
```
HEADLESS=false
```

## Tips

- Gunakan delay yang cukup antar request untuk menghindari rate limiting
- Untuk akun dengan banyak video, increase `scrollCount`
- Pastikan koneksi internet stabil
- Gunakan username yang valid (akun tidak private)

## Need Help?

Cek README.md untuk dokumentasi lengkap.
