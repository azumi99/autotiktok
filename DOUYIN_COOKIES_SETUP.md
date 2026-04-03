# 🍪 DOUYIN COOKIES SETUP

## ⚠️ Problem: Douyin Requires Authentication

Douyin memerlukan cookies untuk download video. Tanpa cookies, yt-dlp akan error:
```
ERROR: Fresh cookies (not necessarily logged in) are needed
```

---

## 🔧 Solution: Export Cookies from Browser

### **Method 1: Using Browser Extension (Recommended)**

#### **1. Install "Get cookies.txt LOCALLY" Extension**

**Chrome/Edge:**
1. Buka Chrome Web Store
2. Search: "Get cookies.txt LOCALLY"
3. Install extension

**Firefox:**
1. Buka Firefox Add-ons
2. Search: "Get cookies.txt LOCALLY"
3. Install extension

#### **2. Export Douyin Cookies**

1. Buka browser
2. Kunjungi: https://www.douyin.com
3. **LOGIN ke akun Douyin Anda** (penting!)
4. Klik extension "Get cookies.txt LOCALLY"
5. Pilih domain: `douyin.com`
6. Klik "Export" → Download file `cookies.txt`

#### **3. Save Cookies to Project**

```bash
# Buat folder cookies
mkdir -p cookies

# Pindahkan file cookies.txt ke folder cookies
mv ~/Downloads/cookies.txt cookies/douyin_cookies.txt
```

---

### **Method 2: Manual Export (Using DevTools)**

#### **1. Buka Douyin di Browser**

1. Buka https://www.douyin.com
2. **LOGIN** ke akun Douyin
3. Buka DevTools (F12 atau Cmd+Option+I)

#### **2. Export Cookies**

**Chrome/Edge:**
```
1. DevTools → Application tab
2. Cookies → https://www.douyin.com
3. Copy semua cookies
4. Paste ke text editor
5. Save sebagai: cookies/douyin_cookies.txt
```

**Format cookies.txt:**
```
# Netscape HTTP Cookie File
.douyin.com	TRUE	/	FALSE	1735689600	passport_auth_id	xxxxx
.douyin.com	TRUE	/	FALSE	1735689600	sessionid	xxxxx
```

---

### **Method 3: Using yt-dlp Cookies**

yt-dlp juga support format cookies dari browser:

#### **Chrome (macOS):**
```bash
yt-dlp --cookies-from-browser chrome \
  "https://www.douyin.com/video/7594386917496540442"
```

#### **Chrome (Windows):**
```bash
yt-dlp --cookies-from-browser chrome \
  "https://www.douyin.com/video/7594386917496540442"
```

#### **Firefox:**
```bash
yt-dlp --cookies-from-browser firefox \
  "https://www.douyin.com/video/7594386917496540442"
```

---

## 📝 Setup Cookies untuk Scraper

### **Update .env Configuration:**

```env
# Path ke cookies file
DOUYIN_COOKIES_FILE=./cookies/douyin_cookies.txt
```

### **Atau Gunakan Browser Cookies:**

```env
# Gunakan cookies dari browser
DOUYIN_COOKIES_BROWSER=chrome
```

---

## 🚀 Test Setup

### **Test 1: Cek Cookies File:**

```bash
# Cek apakah cookies file ada
ls -la cookies/douyin_cookies.txt

# Lihat isinya (first few lines)
head cookies/douyin_cookies.txt
```

### **Test 2: Test yt-dlp dengan Cookies:**

```bash
# Dengan cookies file
yt-dlp --cookies cookies/douyin_cookies.txt \
  --skip-download \
  --print "%(title)s" \
  "https://www.douyin.com/video/7594386917496540442"
```

```bash
# Dengan browser cookies
yt-dlp --cookies-from-browser chrome \
  --skip-download \
  --print "%(title)s" \
  "https://www.douyin.com/video/7594386917496540442"
```

---

## 🔐 Security Notes

### **⚠️ IMPORTANT:**

1. **JANGAN share cookies.txt**
   - Cookies berisi session login Anda
   - Bisa disalahgunakan untuk akses akun Anda

2. **Add to .gitignore:**
   ```bash
   echo "cookies/" >> .gitignore
   ```

3. **Rotate Cookies Secara Berkala:**
   - Login ulang ke Douyin
   - Export cookies baru
   - Replace file lama

4. **Cookies Expire:**
   - Douyin cookies biasanya expire dalam 30 hari
   - Jika error, export ulang cookies

---

## 🛠️ Troubleshooting

### **Error: "Fresh cookies are needed"**

**Cause:** Cookies expired atau tidak valid

**Solution:**
1. Login ulang ke Douyin
2. Export cookies baru
3. Replace file `cookies/douyin_cookies.txt`

### **Error: "Failed to parse JSON"**

**Cause:** Tidak bisa akses Douyin

**Solution:**
1. Cek internet connection
2. Cek apakah Douyin bisa diakses dari browser
3. Export cookies baru

### **Error: "403 Forbidden"**

**Cause:** IP diblok atau cookies tidak valid

**Solution:**
1. Export cookies dari browser yang berbeda
2. Atau gunakan VPN
3. Export cookies baru

---

## 📋 Quick Start

### **Setup Lengkap (3 Steps):**

**Step 1: Export Cookies**
```bash
# Install browser extension
# Buka Douyin & LOGIN
# Export cookies.txt
# Save ke: cookies/douyin_cookies.txt
```

**Step 2: Configure .env**
```env
DOUYIN_COOKIES_FILE=./cookies/douyin_cookies.txt
```

**Step 3: Restart Server**
```bash
pkill -f "node.*server.js"
node server.js
```

**Step 4: Test Scraping**
```bash
curl -X POST http://localhost:3000/api/scrape/douyin/video \
  -H "Content-Type: application/json" \
  -d '{"videoUrl":"https://www.douyin.com/video/7594386917496540442"}'
```

---

## ✅ Summary

### **Persyaratan:**
- [x] Login ke Douyin di browser
- [x] Export cookies (extension atau manual)
- [x] Save ke `cookies/douyin_cookies.txt`
- [x] Update `.env` dengan path cookies

### **Result:**
- ✅ Bisa scrape video Douyin
- ✅ Bisa download video
- ✅ Bisa extract metadata
- ✅ Bisa generate subtitle

**Cookies file harus dirahasiakan!** 🔐
