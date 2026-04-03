# 🌐 TikTok Scraper - Web UI Guide

## 🚀 Menjalankan Web UI

### 1. Start Web Server

```bash
npm run web
```

Server akan berjalan di **http://localhost:3000**

### 2. Buka Browser

Buka URL di atas di browser Anda (Chrome, Firefox, Safari, dll)

## 📱 Fitur Web UI

### 1. Scrape User
- Masukkan username TikTok (tanpa @)
- Tentukan jumlah video yang di-scrape
- Klik "Mulai Scraping"
- Lihat progress secara real-time

### 2. Scrape Video
- Paste URL video TikTok
- Klik "Scraping Video"
- Tunggu hasil

### 3. Riwayat
- Lihat semua hasil scraping sebelumnya
- Klik untuk melihat detail
- Data tersimpan otomatis

### 4. Bantuan
- Panduan penggunaan lengkap
- Tips dan troubleshooting

## 🎨 Fitur UI

- ✅ **Responsive Design** - Works di desktop, tablet, dan mobile
- ✅ **Real-time Updates** - Progress scraping live via WebSocket
- ✅ **Modern Interface** - Design clean dan intuitive
- ✅ **History** - Semua hasil tersimpan dan dapat diakses
- ✅ **Mobile Menu** - Navigation yang mudah di mobile

## 📱 Responsive Breakpoints

- **Desktop**: > 768px
- **Tablet**: 481px - 768px
- **Mobile**: < 480px

## 🔧 Konfigurasi Port

Default port: 3000

Ubah dengan environment variable:

```bash
PORT=8080 npm run web
```

## 🎯 Cara Penggunaan

### Desktop/Tablet
1. Buka http://localhost:3000
2. Pilih mode (Scrape User/Video)
3. Isi form
4. Submit dan tunggu hasil

### Mobile
1. Buka http://localhost:3000
2. Tap menu icon (☰) untuk navigation
3. Pilih mode
4. Isi form via mobile keyboard
5. Submit dan lihat progress

## 💾 Data Storage

Semua hasil scraping disimpan di folder `output/` dengan format:
- User: `username_timestamp.json`
- Video: `video_timestamp.json`

## 🔄 Real-time Updates

Web UI menggunakan Socket.IO untuk real-time updates:
- Progress bar
- Current video info
- Completion status
- Error messages

## 🎨 UI Components

### Color Scheme
- Primary: #fe2c55 (TikTok Red)
- Secondary: #25f4ee (TikTok Cyan)
- Background: #f9fafb
- Text: #121212

### Animations
- Fade in untuk tabs
- Smooth transitions
- Progress bar animation
- Loading spinner

### Icons
- Font Awesome 6.4.0
- TikTok logo branding
- Status indicators

## 📊 API Endpoints

### Scrape User
```
POST /api/scrape/user
Body: { username, maxVideos, socketId }
```

### Scrape Video
```
POST /api/scrape/video
Body: { videoUrl, socketId }
```

### Get Results
```
GET /api/results
```

### Get Single Result
```
GET /api/results/:filename
```

## 🛠️ Troubleshooting

### Server tidak start
```bash
# Check if port 3000 is used
lsof -i :3000

# Kill process
kill -9 <PID>
```

### WebSocket tidak connect
- Pastikan browser mendukung WebSocket
- Check browser console untuk errors
- Refresh page

### Loading tidak selesai
- Check koneksi internet
- Pastikan Puppeteer bisa launch browser
- Coba non-headless mode di `.env`

### Mobile menu tidak work
- Pastikan JavaScript enabled
- Clear browser cache
- Update browser

## 📈 Performance Tips

- Use maxVideos yang reasonable (10-50)
- Enable headless mode untuk speed
- Clear history jika sudah banyak files
- Use reliable internet connection

## 🔒 Security Notes

- Web UI untuk local use only
- Tidak expose ke public internet tanpa authentication
- Hati-hati dengan rate limiting dari TikTok

## 🎯 Next Steps

1. Run server: `npm run web`
2. Open browser: http://localhost:3000
3. Try scraping user atau video
4. Check results di history tab
5. Download JSON files dari `output/` folder

---

Need help? Check main README.md atau buat issue!
