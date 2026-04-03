# 🎵 TikTok Scraper

TikTok video scraper berdasarkan akun/username dan URL video menggunakan Node.js dan Puppeteer.

## 🚀 Fitur

- ✅ Scraping video berdasarkan username/akun TikTok
- ✅ Scraping single video dari URL TikTok
- ✅ **Web UI Responsive** - Interface web modern yang mudah digunakan
- ✅ **Real-time Updates** - Progress scraping live via WebSocket
- ✅ Mendapatkan informasi detail (likes, comments, shares)
- ✅ Mendapatkan deskripsi dan info music
- ✅ Export data ke format JSON
- ✅ Mode interaktif, command line, dan web
- ✅ Mendukung headless/non-headless mode

## 📋 Prasyarat

- Node.js (v16 atau higher)
- npm atau yarn

## 🔧 Instalasi

1. Clone atau download repository ini:

```bash
cd scarping-tiktok
```

2. Install dependencies:

```bash
npm install
```

3. Copy file `.env.example` ke `.env` (opsional):

```bash
cp .env.example .env
```

4. Konfigurasi environment variables di file `.env`:

```env
HEADLESS=true
PAGE_TIMEOUT=30000
DOWNLOAD_VIDEOS=false
DOWNLOAD_DIR=./downloads
DELAY_BETWEEN_REQUESTS=1000
```

## 📖 Penggunaan

### 🌐 Web UI (Recommended)

Cara termudah menggunakan TikTok Scraper dengan visual interface:

```bash
npm run web
```

Lalu buka browser di **http://localhost:3000**

**Fitur Web UI:**
- ✅ Responsive design (Desktop, Tablet, Mobile)
- ✅ Real-time progress updates
- ✅ History dan management hasil
- ✅ Modern dan intuitive interface
- ✅ Download hasil scraping

Lihat [WEB_GUIDE.md](WEB_GUIDE.md) untuk detail lengkap.

### Mode Interaktif (CLI)

Jalankan mode interaktif untuk panduan langkah demi langkah:

```bash
npm start
```

atau

```bash
node src/index.js
```

### Scraping Berdasarkan Username

Scrape semua video dari akun TikTok tertentu:

```bash
npm run scrape:user <username> [maxVideos]
```

**Contoh:**

```bash
# Scrape 10 video dari akun justinbieber
npm run scrape:user justinbieber

# Scrape 20 video dari akun tertentu
npm run scrape:user justinbieber 20
```

### Scraping Single Video URL

Scrape detail dari satu video TikTok:

```bash
npm run scrape:video <tiktok_video_url>
```

**Contoh:**

```bash
npm run scrape:video https://www.tiktok.com/@username/video/1234567890
```

### Menggunakan Command Line Secara Langsung

```bash
# Scraping user
node src/scrapeUser.js justinbieber 15

# Scraping video
node src/scrapeVideo.js https://www.tiktok.com/@username/video/1234567890
```

## 📁 Output

Hasil scraping akan disimpan di folder `output/` dengan format JSON:

- **User scraping**: `username_timestamp.json`
- **Video scraping**: `video_timestamp.json`

### Format Data Output

#### User Scraping

```json
{
  "username": "justinbieber",
  "profileUrl": "https://www.tiktok.com/@justinbieber",
  "userInfo": {
    "username": "@justinbieber",
    "description": "Description here",
    "stats": ["100M", "5K", "100"]
  },
  "videos": [
    {
      "videoUrl": "https://...",
      "description": "Video description",
      "author": {
        "username": "@justinbieber",
        "profileUrl": "https://..."
      },
      "music": "Song name - Artist",
      "stats": {
        "likes": "1.2M",
        "comments": "50K",
        "shares": "10K"
      },
      "scrapedAt": "2024-01-01T00:00:00.000Z"
    }
  ],
  "totalVideosScraped": 10,
  "scrapedAt": "2024-01-01T00:00:00.000Z"
}
```

#### Single Video Scraping

```json
{
  "videoUrl": "https://...",
  "description": "Video description",
  "author": {
    "username": "@username",
    "profileUrl": "https://..."
  },
  "music": "Song name - Artist",
  "stats": {
    "likes": "1.2M",
    "comments": "50K",
    "shares": "10K"
  },
  "scrapedAt": "2024-01-01T00:00:00.000Z"
}
```

## ⚙️ Konfigurasi

Edit file `.env` untuk mengatur perilaku scraper:

| Variable | Default | Deskripsi |
|----------|---------|-----------|
| `HEADLESS` | true | Jalankan browser tanpa tampilan GUI |
| `PAGE_TIMEOUT` | 30000 | Timeout untuk loading halaman (ms) |
| `DOWNLOAD_VIDEOS` | false | Download video files |
| `DOWNLOAD_DIR` | ./downloads | Directory untuk menyimpan download |
| `DELAY_BETWEEN_REQUESTS` | 1000 | Delay antar request (ms) |

## 🛠️ Struktur Project

```
tiktok-scraper/
├── src/
│   ├── index.js           # Entry point (interactive mode)
│   ├── scrapeUser.js      # Script untuk scrape user
│   ├── scrapeVideo.js     # Script untuk scrape video
│   ├── tiktokScraper.js   # Main scraper class
│   ├── config.js          # Configuration
│   └── helpers.js         # Helper functions
├── public/                # Web UI assets
│   ├── css/
│   │   └── style.css      # Responsive styles
│   └── js/
│       └── app.js         # Frontend JavaScript
├── views/
│   └── index.ejs          # Web UI template
├── output/                # Folder untuk hasil scraping
├── downloads/             # Folder untuk video downloads
├── server.js              # Web server & API
├── .env                   # Environment variables
├── .env.example           # Example environment
├── package.json
├── README.md              # Documentation utama
├── WEB_GUIDE.md           # Web UI guide
└── QUICKSTART.md          # Quick start guide
```

## 🌐 Web UI Screenshots

### Desktop View
- Clean dan modern interface
- Real-time progress updates
- Easy navigation

### Mobile View
- Fully responsive design
- Touch-friendly interface
- Mobile menu navigation

Lihat [WEB_GUIDE.md](WEB_GUIDE.md) untuk screenshots dan detail.

## ⚠️ Catatan Penting

1. **Rate Limiting**: Scraper memiliki built-in delay untuk menghindari rate limiting dari TikTok
2. **Network Issues**: Pastikan koneksi internet stabil saat scraping
3. **Dynamic Content**: TikTok menggunakan JavaScript heavily, scraper menggunakan Puppeteer untuk handle dynamic content
4. **Legal Use**: Gunakan scraper ini dengan bertanggung jawab dan sesuai dengan Terms of Service TikTok

## 🐛 Troubleshooting

### Browser crashes
- Increase `PAGE_TIMEOUT` di `.env`
- Nonaktifkan headless mode: `HEADLESS=false`

### No videos found
- Username mungkin salah atau akun private
- Coba increase `scrollCount` untuk load lebih banyak videos

### Timeout errors
- Check koneksi internet
- Increase timeout values di `.env`

## 📝 Contoh Penggunaan

```javascript
import { TikTokScraper } from './src/tiktokScraper.js';

async function example() {
  const scraper = new TikTokScraper();
  await scraper.init();

  // Scrape user
  const userData = await scraper.scrapeUser('justinbieber', {
    maxVideos: 20,
    scrollCount: 10
  });

  // Scrape single video
  const videoData = await scraper.scrapeVideoByUrl(
    'https://www.tiktok.com/@username/video/1234567890'
  );

  await scraper.close();
}
```

## 📄 License

MIT

## 🤝 Kontribusi

Contributions, issues, and feature requests are welcome!

---

**Disclaimer**: Gunakan scraper ini untuk tujuan edukasi dan personal use saja. Hormati copyright dan Terms of Service dari TikTok.
