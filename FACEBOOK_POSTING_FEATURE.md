# 📘 FACEBOOK POSTING FEATURE - COMPLETE!

## ✅ Fitur Baru: Post Video TikTok ke Facebook!

Video TikTok yang sudah di-scrape sekarang bisa langsung di-post ke Facebook Page Anda! 🚀

---

## 🎯 Cara Menggunakan:

### **Step 1: Scrape Video TikTok**

1. Buka http://localhost:3000
2. Pilih tab **"Scrape"**
3. Scrape video TikTok (single atau user)
4. Tunggu video ter-download

### **Step 2: Buka Tab "Hasil"**

- Video yang sudah di-scrape akan muncul di sini
- Setiap video card akan ada **2 tombol**:
  - 📘 **Post to Facebook** (tombol biru di kiri atas)
  - 🗑️ **Delete** (tombol merah di kanan atas)

### **Step 3: Post ke Facebook**

1. Klik tombol **📘 Post to Facebook**
2. Akan muncul modal/popup

### **Step 4: Pilih Halaman Facebook**

Di modal Facebook:
- **Pilih Halaman Facebook**: Dropdown akan menampilkan semua halaman Anda
- **Caption (Opsional)**: Tulis caption untuk video
- **Video**: Menampilkan nama video yang akan di-post

### **Step 5: Post Video**

1. Pilih halaman Facebook (misal: "Kind Nature" atau "Allindonesian.com")
2. (Opsional) Tulis caption
3. Klik **"Post to Facebook"**
4. Tunggu proses upload
5. ✅ Video berhasil di-post!

---

## 📊 Contoh Response:

### **API: Get Facebook Pages**

```bash
curl http://localhost:3000/api/facebook/pages
```

**Response:**
```json
{
  "data": [
    {
      "name": "Kind Nature",
      "id": "1021236447744776",
      "access_token": "EAAMQVC...",
      "category": "Hutan Nasional"
    },
    {
      "name": "Allindonesian.com",
      "id": "105823507828502",
      "access_token": "EAAMQVC...",
      "category": "Perusahaan Media/Berita"
    }
  ]
}
```

### **API: Post Video to Facebook**

```bash
curl -X POST http://localhost:3000/api/facebook/post-video \
  -H "Content-Type": application/json" \
  -d '{
    "pageId": "1021236447744776",
    "pageAccessToken": "EAAMQVC...",
    "videoPath": "./downloads/video.mp4",
    "caption": "Video seru dari TikTok!"
  }'
```

**Response:**
```json
{
  "success": true,
  "postId": "1021236447744776_1234567890",
  "message": "Video berhasil di-post ke Facebook!"
}
```

---

## 🔧 Setup Facebook Access Token

### **Cara Mendapatkan Access Token:**

#### **Step 1: Buat Facebook App**

1. Kunjungi: https://developers.facebook.com/apps
2. Klik **"Create App"**
3. Pilih type: **"Business"**
4. App name: "TikTok Scraper"
5. Click **"Create App"**

#### **Step 2: Get Access Token**

1. Di app dashboard, klik **"App Settings"**
2. Scroll ke **"Client Token Settings"**
3. Copy **Client Token** (atau buat access token baru)
4. Token akan seperti: `EAAMQVCboXp0...`

#### **Step 3: Set Permissions**

App butuh permissions:
- `pages_manage_posts`
- `pages_read_engagement`
- `pages_manage_metadata`

#### **Step 4: Update .env**

```env
FACEBOOK_ACCESS_TOKEN=EAAMQVCboXp0BRD7WGQGEnu6ry3CTJW0a4kptiwDJbEZAwG1ZA8OBhX25nZBbUbHAZCRh0OeIBpV6M5BN6JCk6o9YLk66DkaZCtuBGX7wvv16nwVk8p6yhhjZAzCayxwpsTStrpnQQeGXNM5x9jvbo7v7Ukx7P50vy1VoiABDtBFcOQnfZBQE6Vdlrjqav5dBJMKytbV8U4l5sSKk2tZBUIWHkDT2LlXtiVfBnqOh19DmZCZAehdmTQgMOj3sdeomrAvOVRM7apZCeD7QdgVVvcZD
```

Restart server:
```bash
pkill -f "node.*server.js"
node server.js
```

---

## 📋 Fitur Yang Tersedia:

### **✅ UI Features:**
- 📘 Tombol "Post to Facebook" di setiap video card
- 📝 Modal untuk pilih halaman & caption
- 📊 Progress indicator saat upload
- ✅ Notifikasi success/error

### **✅ API Endpoints:**
- `GET /api/facebook/pages` - Get list Facebook pages
- `POST /api/facebook/post-video` - Post video to Facebook page

### **✅ Multiple Pages Support:**
- Pilih dari semua halaman Facebook Anda
- Each page punya access token sendiri
- Auto-detect dari Meta API

---

## 🎨 UI Preview:

### **Video Card dengan Tombol Facebook:**

```
┌─────────────────────────────────┐
│  📘 [Post FB]  🗑️ [Delete]    │
│                                 │
│  ┌─────────────────────────┐   │
│  │    Video Player          │   │
│  │    (TikTok Video)        │   │
│  └─────────────────────────┘   │
│                                 │
│  TikTok Video                  │
│  @username                     │
│  ⏱ 2 jam lalu                 │
│                                 │
│  ❤ 10K   💬 50   🔄 20        │
└─────────────────────────────────┘
```

### **Modal Facebook:**

```
┌─────────────────────────────────┐
│  📤 Post to Facebook            │
│                        [X]       │
├─────────────────────────────────┤
│                                 │
│  Pilih Halaman Facebook:       │
│  ┌─────────────────────────┐   │
│  │ Kind Nature           ▼  │   │
│  └─────────────────────────┘   │
│                                 │
│  Caption (Opsional):           │
│  ┌─────────────────────────┐   │
│  │ Tulis caption...        │   │
│  └─────────────────────────┘   │
│                                 │
│  Video: video_123.mp4          │
│                                 │
│  [Batal]  [📘 Post to FB]     │
└─────────────────────────────────┘
```

---

## ⚠️ Catatan Penting:

### **Video Requirements:**
- ✅ Video harus sudah ter-download di `downloads/`
- ✅ Format: MP4
- ✅ Ukuran: Max 4GB (Facebook limit)
- ✅ Durasi: Max 240 menit

### **Facebook Page Requirements:**
- ✅ Anda harus admin halaman
- ✅ Halaman harus aktif
- ✅ Permission `pages_manage_posts` diperlukan

### **Access Token:**
- 🔐 JANGAN share access token Anda
- 🔐 Token bisa expire, perlu refresh
- 🔐 Simpan di `.env` (sudah di .gitignore)

---

## 🔍 Troubleshooting:

### **Error: "Facebook access token not configured"**

**Solution:**
1. Cek `.env` file
2. Pastikan `FACEBOOK_ACCESS_TOKEN` ada
3. Restart server

### **Error: "Tidak ada halaman Facebook tersedia"**

**Solution:**
1. Pastikan access token valid
2. Pastikan Anda admin halaman
3. Cek permission token

### **Error: "Video file not found"**

**Solution:**
1. Pastikan video sudah di-download
2. Cek folder `downloads/`
3. Scraping ulang video jika perlu

### **Upload Stuck/Terlalu Lama:**

**Cause:** Video terlalu besar atau koneksi lambat

**Solution:**
1. Tunggu beberapa saat
2. Cek koneksi internet
3. Coba lagi nanti

---

## 📊 Workflow Lengkap:

```
1. Scrape Video TikTok
   ↓
2. Video Ter-download ke downloads/
   ↓
3. Buka Tab "Hasil"
   ↓
4. Klik Tombol 📘 (Post to Facebook)
   ↓
5. Pilih Halaman Facebook
   ↓
6. (Opsional) Tulis Caption
   ↓
7. Klik "Post to Facebook"
   ↓
8. Progress Bar Upload...
   ↓
9. ✅ Video Ter-post ke Facebook!
```

---

## ✅ Summary:

### **Fitur Baru:**
- [x] Tombol "Post to Facebook" di video card
- [x] Modal untuk pilih halaman Facebook
- [x] Caption support
- [x] Progress indicator
- [x] Success/error notifications
- [x] Multiple pages support

### **API Endpoints:**
- [x] `GET /api/facebook/pages`
- [x] `POST /api/facebook/post-video`

### **Requirements:**
- [x] Facebook Access Token
- [x] Facebook Page admin
- [x] Video sudah di-download

---

## 🚀 Ready to Use!

**Server running di:** http://localhost:3000

**Setup:**
1. Update `.env` dengan Facebook access token
2. Restart server
3. Scrape video TikTok
4. Post ke Facebook!

**Selamat posting!** 📘✨
