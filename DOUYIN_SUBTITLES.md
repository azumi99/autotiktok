# 📝 DOUYIN SUBTITLE GENERATION

## ✅ Fitur: Generate Subtitle Bahasa Indonesia & Inggris

Scraper Douyin sekarang bisa generate subtitle otomatis untuk video Douyin dengan dukungan bahasa:
- 🇨🇳 **Chinese** (Bahasa asli)
- 🇮🇩 **Indonesian** (Terjemahan)
- 🇬🇧 **English** (Terjemahan)

---

## 🚀 Cara Mengaktifkan Subtitle

### **Method 1: Via .env File (Recommended)**

Edit file `.env`:

```env
# Aktifkan subtitle generation
GENERATE_SUBTITLES=true

# Pilih bahasa subtitle (comma-separated)
SUBTITLE_LANGUAGES=id,en

# Embed subtitle ke video (optional)
EMBED_SUBTITLES=false
```

### **Method 2: Environment Variables**

```bash
export GENERATE_SUBTITLES=true
export SUBTITLE_LANGUAGES=id,en
export EMBED_SUBTITLES=false
```

---

## 📋 Persyaratan (Requirements)

### **1. Install FFmpeg**

**macOS:**
```bash
brew install ffmpeg
```

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install ffmpeg
```

**Windows:**
```bash
# Download dari: https://ffmpeg.org/download.html
# Atau gunakan chocolatey:
choco install ffmpeg
```

**Verify FFmpeg:**
```bash
ffmpeg -version
```

### **2. Install OpenAI Whisper**

**macOS/Linux:**
```bash
# Install Python requirements
pip3 install openai-whisper

# Atau via pip
pip install openai-whisper
```

**Windows:**
```bash
pip install openai-whisper
```

**Verify Whisper:**
```bash
whisper --help
```

---

## 🎯 Cara Menggunakan

### **Automatic Subtitle Generation**

Setelah diaktifkan di `.env`, subtitle akan otomatis digenerate saat scrape video Douyin:

#### **Via Web UI:**

1. Pilih platform **Douyin**
2. Pilih mode **Scrape Video**
3. Paste URL video Douyin
4. Klik **"Mulai Scraping"**
5. ✅ Video akan didownload + subtitle otomatis digenerate!

#### **Via API:**

```bash
curl -X POST http://localhost:3000/api/scrape/douyin/video \
  -H "Content-Type: application/json" \
  -d '{
    "videoUrl": "https://www.douyin.com/video/7123456789"
  }'
```

**Response dengan subtitle:**
```json
{
  "success": true,
  "result": {
    "videoId": "7123456789",
    "downloaded": true,
    "downloadFilename": "username_7123456789_description.mp4",
    "subtitles": {
      "chinese": "downloads/username_7123456789_description_zh.srt",
      "indonesian": "downloads/username_7123456789_description_id.srt",
      "english": "downloads/username_7123456789_description_en.srt"
    }
  }
}
```

---

## 📂 Output Files

### **File Structure:**

Setelah scraping dengan subtitle, Anda akan punya:

```
downloads/
├── username_7123456789_description.mp4          # Video asli
├── username_7123456789_description_zh.srt        # Subtitle Chinese
├── username_7123456789_description_id.srt        # Subtitle Indonesian
└── username_7123456789_description_en.srt        # Subtitle English
```

Jika `EMBED_SUBTITLES=true`:
```
downloads/
├── username_7123456789_description.mp4                    # Video asli (no subs)
└── username_7123456789_description_with_subs.mp4         # Video dengan subtitle embedded
```

---

## 🎬 Format Subtitle (SRT)

Subtitle digenerate dalam format **SRT (SubRip)** yang kompatibel dengan:

### **Video Players:**
- VLC Media Player
- Windows Media Player
- QuickTime Player
- MPV
- Dan hampir semua video player

### **Video Platforms:**
- YouTube
- Facebook
- Instagram
- TikTok
- Douyin

### **Contoh Format SRT:**

```srt
1
00:00:00,000 --> 00:00:02,500
大家好

2
00:00:02,500 --> 00:00:05,000
欢迎来到我的频道
```

---

## 🔧 Konfigurasi Lanjutan

### **Subtitle Languages:**

Available languages:
- `zh` - Chinese (Original)
- `id` - Indonesian
- `en` - English
- `ms` - Malay
- `th` - Thai
- `vi` - Vietnamese
- `tl` - Filipino/Tagalog

**Set multiple languages:**
```env
SUBTITLE_LANGUAGES=id,en,ms,th
```

### **Embed Subtitles to Video:**

Jika diaktifkan, subtitle akan di-embed langsung ke video (burned-in):

```env
EMBED_SUBTITLES=true
```

**Catatan:**
- Video dengan subtitle embedded akan lebih besar ukurannya
- Subtitle tidak bisa di-disable (permanent di video)
- Gunakan hanya jika diperlukan

---

## 📊 Proses Generation

### **Step-by-Step Process:**

```
1. Download Video Douyin
   ↓
2. Extract Audio (FFmpeg)
   ↓
3. Transcribe Audio (Whisper)
   → Language detection
   → Speech-to-text
   ↓
4. Generate Chinese Subtitle (SRT)
   ↓
5. Translate to Indonesian
   ↓
6. Translate to English
   ↓
7. Save All SRT Files
   ↓
8. Optional: Embed Subtitle to Video
   ↓
9. Complete! ✅
```

---

## ⚙️ Troubleshooting

### **Error: "Whisper not available"**

**Problem:** Whisper tidak terinstall

**Solution:**
```bash
# Install Whisper
pip install openai-whisper

# Verify
whisper --help
```

### **Error: "FFmpeg not found"**

**Problem:** FFmpeg tidak terinstall

**Solution:**
```bash
# macOS
brew install ffmpeg

# Ubuntu/Debian
sudo apt install ffmpeg

# Verify
ffmpeg -version
```

### **Subtitle tidak ter-generate**

**Problem:** Check `.env` configuration

**Solution:**
```env
GENERATE_SUBTITLES=true
SUBTITLE_LANGUAGES=id,en
```

Restart server setelah mengubah `.env`:
```bash
pkill -f "node.*server.js"
node server.js
```

### **Translation tidak akurat**

**Problem:** Translation menggunakan simple placeholder

**Solution:**
Integrate dengan translation API untuk hasil lebih baik:
- Google Translate API
- DeepL API
- OpenAI API

---

## 🎯 Contoh Penggunaan

### **Example 1: Scrape dengan Subtitle Indonesia**

```env
GENERATE_SUBTITLES=true
SUBTITLE_LANGUAGES=id
```

**Result:**
- Video MP4
- Chinese subtitle (.srt)
- Indonesian subtitle (.srt)

### **Example 2: Scrape dengan Semua Subtitle**

```env
GENERATE_SUBTITLES=true
SUBTITLE_LANGUAGES=id,en,ms,th
```

**Result:**
- Video MP4
- Chinese subtitle (.srt)
- Indonesian subtitle (.srt)
- English subtitle (.srt)
- Malay subtitle (.srt)
- Thai subtitle (.srt)

### **Example 3: Scrape dengan Embedded Subtitle**

```env
GENERATE_SUBTITLES=true
SUBTITLE_LANGUAGES=en
EMBED_SUBTITLES=true
```

**Result:**
- Video MP4 (original)
- Video MP4 with English subtitle embedded

---

## 📝 Catatan Penting

### **Limitations:**

1. **Whisper Model**
   - Default: `base` model (fast, less accurate)
   - Upgrade ke `small`, `medium`, atau `large` untuk akurasi lebih baik

2. **Translation**
   - Current implementation menggunakan placeholder translation
   - Untuk production, integrate dengan proper translation API

3. **Performance**
   - Subtitle generation membutuhkan waktu (1-5 menit per video)
   - Tergantung panjang video dan spesifikasi komputer

4. **Language Detection**
   - Auto-detect Chinese untuk Douyin videos
   - Bisa jadi tidak akurat untuk video dalam bahasa lain

### **Best Practices:**

1. **Test dulu dengan video pendek**
2. **Gunakan Whisper model `small` untuk balance speed/accuracy**
3. **Simpan subtitle files terpisah** (lebih fleksibel)
4. **Embed subtitle hanya jika diperlukan**

---

## 🚀 Performance Tips

### **Speed Up Subtitle Generation:**

1. **Use smaller Whisper model:**
   ```javascript
   // Edit subtitleGenerator.js
   '--model', 'tiny',  // Fastest, least accurate
   ```

2. **Disable unused languages:**
   ```env
   SUBTITLE_LANGUAGES=id  # Only Indonesian
   ```

3. **Skip embedding (faster):**
   ```env
   EMBED_SUBTITLES=false
   ```

---

## ✅ Summary

### **Fitur Available:**

✅ **Automatic subtitle generation** untuk Douyin videos
✅ **Multi-language support** (Chinese, Indonesian, English)
✅ **SRT format** (compatible dengan semua players)
✅ **Optional embedding** ke video
✅ **Easy configuration** via `.env`

### **Setup Requirements:**

1. Install FFmpeg
2. Install OpenAI Whisper
3. Set `GENERATE_SUBTITLES=true` di `.env`
4. Restart server

### **Usage:**

Scrape video Douyin seperti biasa, subtitle akan otomatis digenerate! 🎉

**Server running di: http://localhost:3000** 🚀
