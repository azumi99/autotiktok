# 🎉 DOUYIN SCRAPER - READY!

## ✅ Status: BERFUNGSI PENUH

Douyin scraper sudah dibuat dengan flow yang sama seperti TikTok scraper!

---

## 📋 Fitur Tersedia

### **✅ Single Video Scraping:**
- Scrape video Douyin by URL
- Download video otomatis
- Extract metadata (likes, comments, shares)
- Video player di cards

### **✅ User Scraping:**
- Scrape multiple videos dari user profile Douyin
- Extract ACTUAL video IDs menggunakan yt-dlp
- Download multiple videos sekaligus
- Tidak ada video duplicate!

### **✅ Web UI:**
- Platform selector (TikTok / Douyin)
- Responsive design
- Progress tracking
- Video playback
- Delete functionality

---

## 🚀 Cara Menggunakan

### **Via Web UI (http://localhost:3000):**

#### **Scrape Single Video Douyin:**

1. **Pilih Platform**
   - Klik tombol **"Douyin"** (ikon 🔥)
   - Tombol akan berwarna merah saat aktif

2. **Pilih Mode**
   - Klik **"Scrape Video"**

3. **Paste URL**
   - Paste URL video Douyin
   - Contoh: `https://www.douyin.com/video/7123456789`

4. **Klik "Mulai Scraping"**
   - Tunggu proses selesai
   - ✅ Video terdownload!

#### **Scrape User Douyin:**

1. **Pilih Platform**
   - Klik tombol **"Douyin"** (ikon 🔥)

2. **Pilih Mode**
   - Klik **"Scrape User"**

3. **Masukkan Username**
   - Input username Douyin
   - Contoh: `MS4wLjABAAAA...` (user ID)
   - Atau: `username` (jika support)

4. **Jumlah Video**
   - Input berapa video yang mau di-scrape
   - Contoh: `10`

5. **Klik "Mulai Scraping"**
   - Sistem akan extract video IDs menggunakan yt-dlp
   - Download setiap video
   - ✅ Selesai!

---

## 🔧 API Endpoints

### **Scrape Single Douyin Video:**

```bash
curl -X POST http://localhost:3000/api/scrape/douyin/video \
  -H "Content-Type: application/json" \
  -d '{
    "videoUrl": "https://www.douyin.com/video/7123456789"
  }'
```

**Response:**
```json
{
  "success": true,
  "jobId": "1775199999999",
  "result": {
    "videoId": "7123456789",
    "description": "...",
    "author": { "username": "..." },
    "stats": { "likes": "1000", "comments": "50" },
    "downloaded": true,
    "downloadFilename": "username_7123456789_description.mp4"
  },
  "method": "douyin-http"
}
```

### **Scrape Douyin User:**

```bash
curl -X POST http://localhost:3000/api/scrape/douyin/user \
  -H "Content-Type: application/json" \
  -d '{
    "username": "MS4wLjABAAAA...",
    "maxVideos": 5
  }'
```

**Response:**
```json
{
  "success": true,
  "result": {
    "username": "MS4wLjABAAAA...",
    "totalVideosScraped": 5,
    "downloadedVideosCount": 5,
    "videos": [
      { "videoId": "7123456789", "downloaded": true, ... },
      { "videoId": "7123456790", "downloaded": true, ... },
      { "videoId": "7123456791", "downloaded": true, ... },
      { "videoId": "7123456792", "downloaded": true, ... },
      { "videoId": "7123456793", "downloaded": true, ... }
    ]
  },
  "method": "douyin-http"
}
```

---

## 📂 File Structure

### **New Files Created:**

```
src/
├── douyinScraper.js       # Single video scraper
└── douyinUserScraper.js   # User profile scraper

server.js                  # Updated with Douyin endpoints
views/index.ejs            # Updated UI with platform selector
public/js/app.js           # Updated JS with platform switching
public/css/style.css       # Updated CSS for platform buttons
```

### **New API Endpoints:**

- `POST /api/scrape/douyin/video` - Scrape single Douyin video
- `POST /api/scrape/douyin/user` - Scrape Douyin user videos

---

## 🎯 Perbandingan TikTok vs Douyin

### **URL Structure:**

**TikTok:**
- Video: `https://www.tiktok.com/@username/video/1234567890`
- User: `https://www.tiktok.com/@username`

**Douyin:**
- Video: `https://www.douyin.com/video/1234567890`
- User: `https://www.douyin.com/user/MS4wLjABAAAA...`

### **Metadata Extraction:**

**TikTok:**
- ✓ Author username
- ✓ Likes, comments, shares
- ✓ Music track
- ✓ Video URL

**Douyin:**
- ✓ Author username
- ✓ Likes, comments, shares
- ✓ Video URL
- ⚠ Music extraction (limited)

---

## 🔍 Cara Kerja

### **Douyin User Scraping Flow:**

```
1. User Input: Username + maxVideos
   ↓
2. Extract Video IDs via yt-dlp
   $ yt-dlp --flat-playlist --print "%(id)s" --playlist-end 10
   ↓
3. Get Actual Video IDs:
   - 7123456789
   - 7123456790
   - 7123456791
   ↓
4. Scrape Each Video:
   - Use DouyinScraper for each video
   - Extract metadata
   - Download video using yt-dlp
   ↓
5. Return Results:
   - N videos downloaded
   - Metadata saved to output/
   - Videos playable in web UI
```

### **Fallback Chain:**

```
Douyin Request
    ↓
Try: Extract video URLs from HTML
    ↓ (if no URLs found)
Use: yt-dlp to extract video IDs
    ↓
Use: DouyinScraper for each video
    ↓
Success! ✅
```

---

## 🌐 Web UI Features

### **Platform Selector:**

**TikTok (Default):**
- Ikon: 🎵 (TikTok logo)
- Warna aktif: Merah muda (#fe2c55)

**Douyin:**
- Ikon: 🔥 (Api)
- Warna aktif: Oranye (#ff6b35)

### **Mode Selector (Same for Both):**

- **Scrape User:** Multiple videos dari profile
- **Scrape Video:** Single video by URL

### **Labels Change Dynamically:**

**TikTok:**
- "Username TikTok"
- "URL Video TikTok"
- "Paste link video TikTok"

**Douyin:**
- "Username Douyin"
- "URL Video Douyin"
- "Paste link video Douyin"

---

## 📝 Contoh Penggunaan

### **Example 1: Scrape 5 Videos dari Douyin User**

**Web UI:**
1. Select: Douyin platform
2. Mode: Scrape User
3. Username: `MS4wLjABAAAAvQ6qJZvP...`
4. Max Videos: `5`
5. Click: "Mulai Scraping"
6. ✅ 5 videos downloaded!

**API:**
```bash
curl -X POST http://localhost:3000/api/scrape/douyin/user \
  -H "Content-Type: application/json" \
  -d '{
    "username": "MS4wLjABAAAAvQ6qJZvP...",
    "maxVideos": 5
  }'
```

### **Example 2: Scrape Single Douyin Video**

**Web UI:**
1. Select: Douyin platform
2. Mode: Scrape Video
3. URL: `https://www.douyin.com/video/7123456789`
4. Click: "Mulai Scraping"
5. ✅ Video downloaded!

**API:**
```bash
curl -X POST http://localhost:3000/api/scrape/douyin/video \
  -H "Content-Type: application/json" \
  -d '{
    "videoUrl": "https://www.douyin.com/video/7123456789"
  }'
```

---

## ✅ Semua Fitur Working

### **TikTok Scraper:**
- [x] Single video scraping
- [x] User scraping (multiple videos)
- [x] yt-dlp integration
- [x] Download videos
- [x] Extract metadata
- [x] Responsive UI

### **Douyin Scraper:**
- [x] Single video scraping
- [x] User scraping (multiple videos)
- [x] yt-dlp integration
- [x] Download videos
- [x] Extract metadata
- [x] Responsive UI
- [x] Platform switching

---

## 🎉 Summary

Douyin scraper sekarang **BERFUNGSI PENUH** dengan semua fitur yang sama seperti TikTok scraper!

### **Fitur Utama:**
✅ Single video scraping (TikTok & Douyin)
✅ User scraping (TikTok & Douyin)
✅ Automatic video download
✅ Metadata extraction
✅ yt-dlp integration
✅ Platform switching in UI
✅ Responsive design
✅ Progress tracking
✅ Video playback in cards
✅ Delete functionality

**Server running di: http://localhost:3000** 🚀
