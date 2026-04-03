# 📥 VIDEO DOWNLOAD FEATURE

## ✅ FITUR DOWNLOAD VIDEO SUDAH AKTIF!

### **Status:**
```
🟢 Download Feature: ENABLED
🟢 Folder: ./downloads/
🟢 Format: MP4
🟢 Auto-naming: Yes
```

---

## 🎯 **CARA KERJA**

### **Otomatis:**
```
1. Scraping video TikTok
2. Sistem extract video URL
3. Download otomatis ke folder downloads/
4. File naming: username_videoid_title.mp4
```

### **Konfigurasi:**
```env
# File: .env
DOWNLOAD_VIDEOS=true        # Enable/disable download
DOWNLOAD_DIR=./downloads     # Folder tujuan
```

---

## 📂 **STRUKTUR FILE DOWNLOAD**

### **Format Nama File:**
```
username_videoid_cleanTitle.mp4

Contoh:
senpai_douyin_7623296946517593365_Suara_Asla_éthréal.mp4
```

### **Lokasi:**
```
project/
└── downloads/
    ├── username1_videoid1_title1.mp4
    ├── username2_videoid2_title2.mp4
    └── ...
```

---

## 🎨 **DI WEB UI**

### **Tampilan Setelah Scraping:**

#### **Jika Download Berhasil:**
```
✅ Video Didownload

📁 Lokasi: /Users/.../downloads/username_videoid_title.mp4
📄 File: username_videoid_title.mp4
```

#### **Jika Download Gagal:**
```
⚠️ Video tidak didownload

Alasan: [pesan error]
```

---

## 📊 **CONTOH HASIL**

### **Scraping Response:**
```json
{
  "success": true,
  "method": "simple-http",
  "result": {
    "videoId": "7623296946517593365",
    "title": "Video Title",
    "author": {
      "username": "senpai_douyin"
    },
    "stats": {
      "likes": "1848",
      "comments": "22"
    },
    "downloaded": true,
    "downloadPath": "/path/to/downloads/file.mp4",
    "downloadFilename": "senpai_douyin_7623296946517593365_title.mp4"
  }
}
```

---

## 🔧 **KONFIGURASI**

### **Enable/Disable Download:**

#### **Option 1: Via .env file**
```bash
# Edit file .env
DOWNLOAD_VIDEOS=true    # Untuk mengaktifkan
DOWNLOAD_VIDEOS=false   # Untuk menonaktifkan
```

#### **Option 2: Ubah Folder Tujuan**
```bash
# Edit file .env
DOWNLOAD_DIR=./my_videos    # Folder custom
```

---

## 💡 **TIPS**

### **1. Cek Downloaded Videos**
```bash
# List semua video yang didownload
ls -la downloads/

# Play video (Mac)
open downloads/*.mp4

# Play video (Linux)
xdg-open downloads/*.mp4
```

### **2. Organize Videos**
```bash
# Buat folder berdasarkan username
mkdir -p downloads/@username
mv downloads/username_* downloads/@username/

# Atau berdasarkan tanggal
mkdir -p downloads/$(date +%Y-%m-%d)
mv downloads/*.mp4 downloads/$(date +%Y-%m-%d)/
```

### **3. Batch Rename**
```bash
# Rename semua file menjadi format tertentu
cd downloads
for file in *.mp4; do
  mv "$file" "${file//_/ }"
done
```

---

## 🎯 **PENGgunaAN**

### **Single Video:**
```
1. Buka http://localhost:3000
2. Pilih "Scrape Video"
3. Paste URL video TikTok
4. Click "Scraping Video"
5. Tunggu proses selesai
6. Video otomatis didownload! ✅
```

### **Multiple Videos (User Profile):**
```
1. Pilih "Scrape User"
2. Masukkan username
3. Set jumlah video
4. Click "Mulai Scraping"
5. Semua video didownload ke folder downloads/ ✅
```

---

## 📋 **CATATAN PENTING**

### **⚠️ Limitations:**
```
⚠️  Hanya video dengan URL direct yang bisa didownload
⚠️  Beberapa video mungkin tidak bisa didownload (private/restricted)
⚠️  Download tergantung koneksi internet
⚠️  Ukuran file bisa besar (10-50MB per video)
```

### **✅ Keuntungan:**
```
✅ Otomatis - tidak perlu download manual
✅ Terorganisir - penamaan file yang jelas
✅ Batch support - scrape user = download semua video
✅ Metadata - JSON file berisi info lengkap
```

---

## 🛠️ **TROUBLESHOOTING**

### **Video tidak didownload?**

#### **Check 1: Download enabled?**
```bash
cat .env | grep DOWNLOAD_VIDEOS
# Should be: DOWNLOAD_VIDEOS=true
```

#### **Check 2: Video URL available?**
```json
// Check response JSON
"videoUrl": "https://..."
// If empty, direct URL not found
```

#### **Check 3: Folder permissions?**
```bash
ls -la downloads/
# Should be writable
chmod 755 downloads/
```

#### **Check 4: Network connection?**
```
Pastikan internet stabil saat scraping
Video download membutuhkan koneksi yang baik
```

---

## 📈 **STATS & INFO**

### **Apa yang Didownload:**
```
✅ Video file (.mp4)
✅ Metadata (JSON)
✅ Video URL
✅ Thumbnail URL (jika ada)
```

### **File Organization:**
```
downloads/
├── username1_videoid1_title1.mp4
├── username2_videoid2_title2.mp4
└── ...

output/
├── username_timestamp.json (metadata)
├── video_timestamp.json (metadata)
└── ...
```

---

## 🚀 **READY TO USE!**

### **Server Status:**
```
🟢 Running (PID 30304)
🟢 Port: 3000
🟢 Download: ENABLED
🟢 Folder: ./downloads/
```

### **Test Sekarang:**
```
1. Open: http://localhost:3000
2. Paste TikTok video URL
3. Click "Scraping Video"
4. Check folder downloads/
5. Video ada di sana! 🎉
```

---

**Fitur download video sudah aktif dan siap digunakan!** 📥✨

*Cukup scrape video dan video akan otomatis tersimpan di folder downloads!*
