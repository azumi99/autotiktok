# 🔧 Troubleshooting Guide

## Common Errors & Solutions

### Error: "Protocol error (Runtime.callFunctionOn): Session closed"

**Problem:** Page ditutup sebelum scraping selesai

**Solutions:**

#### 1. ✅ Automated Fix (Applied)
Code sudah diperbarui dengan:
- Retry logic (3 attempts)
- Better error handling
- Increased timeouts
- New page per request

#### 2. Increase Timeout (Already Done)
```bash
# Edit .env file:
PAGE_TIMEOUT=60000  # 60 seconds
DELAY_BETWEEN_REQUESTS=2000  # 2 seconds
```

#### 3. Use Non-Headless Mode (For Debugging)
```bash
# Edit .env:
HEADLESS=false
```
Then restart server to see browser action

#### 4. Check Network Connection
```bash
# Test connection to TikTok
curl -I https://www.tiktok.com
```

---

### Error: "No videos found"

**Problem:** Username salah atau akun private

**Solutions:**

1. **Verify Username**
   - Pastikan username benar (tanpa @)
   - Coba buka profile di browser dulu
   - Pastikan akun public

2. **Check Account Privacy**
   - Private accounts tidak dapat discrape
   - Coba public account seperti: `justinbieber`

3. **Increase Scroll Count**
   ```javascript
   // Di server.js atau saat scraping:
   scrollCount: 20  // Increase from 10
   ```

---

### Error: "Timeout loading page"

**Problem:** Koneksi lambat atau TikTok blocking

**Solutions:**

1. **Increase Timeout**
   ```bash
   # Edit .env:
   PAGE_TIMEOUT=90000  # 90 seconds
   ```

2. **Check Internet Speed**
   ```bash
   ping tiktok.com
   ```

3. **Use VPN** (Jika TikTok blocked di region)
   - Connect ke VPN
   - Restart scraper

---

### Error: "Browser not found"

**Problem:** Puppeteer chromium not installed

**Solution:**
```bash
# Reinstall puppeteer
npm install puppeteer --reinstall

# Atau install chromium manually
npx puppeteer browsers install chrome
```

---

### Error: "Server not starting"

**Problem:** Port 3000 sudah digunakan

**Solutions:**

1. **Kill existing process**
   ```bash
   # Find process
   lsof -i :3000

   # Kill process
   kill -9 <PID>
   ```

2. **Use different port**
   ```bash
   PORT=8080 npm run web
   ```

---

### Web UI Not Loading

**Problem:** Browser tidak connect ke server

**Solutions:**

1. **Check server running**
   ```bash
   lsof -i :3000
   ```

2. **Clear browser cache**
   - Chrome: Cmd+Shift+R (Mac) / Ctrl+Shift+R (Windows)
   - Atau clear cache manually

3. **Check browser console**
   - Press F12
   - Lihat error messages
   - Screenshot untuk debugging

4. **Disable browser extensions**
   - Try incognito mode
   - Disable ad blockers

---

### Scraping Very Slow

**Problem:** Scraping takes too long

**Solutions:**

1. **Reduce max videos**
   ```bash
   # Saat scraping, gunakan jumlah kecil
   maxVideos: 5  # Instead of 50
   ```

2. **Enable headless mode**
   ```bash
   # Edit .env:
   HEADLESS=true
   ```

3. **Use better internet connection**
   - Wired connection > WiFi
   - 5G WiFi > 2.4G WiFi

---

### Results Not Saving

**Problem:** Hasil tidak muncul di folder output

**Solutions:**

1. **Check output folder exists**
   ```bash
   ls -la output/
   ```

2. **Check file permissions**
   ```bash
   chmod 755 output/
   ```

3. **Check disk space**
   ```bash
   df -h
   ```

---

### Rate Limiting / TikTok Blocking

**Problem:** TikTok mendeteksi bot

**Signs:**
- CAPTCHA appears
- "Too many requests" error
- Scraping突然停止

**Solutions:**

1. **Increase delays**
   ```bash
   # Edit .env:
   DELAY_BETWEEN_REQUESTS=5000  # 5 seconds
   ```

2. **Use random delays** (Scrape di random times)

3. **Rotate user agents** (Advanced)

4. **Take breaks between sessions**
   - Jangan scrape terus menerus
   - Tunggu beberapa menit antar sessions

5. **Use residential proxy** (Advanced)

---

## Debug Mode

### Enable Debug Logging

```bash
# Stop server
kill <PID>

# Start with debug output
DEBUG=* npm run web
```

### Check Puppeteer Logs

```bash
# View browser activity
# Edit .env:
HEADLESS=false

# Restart server to see browser
```

---

## Performance Optimization

### For Faster Scraping

1. ✅ **Headless mode ON**
   ```bash
   HEADLESS=true
   ```

2. ✅ **Lower timeout** (jika koneksi cepat)
   ```bash
   PAGE_TIMEOUT=30000
   ```

3. ✅ **Reduce delays** (jika tidak rate limited)
   ```bash
   DELAY_BETWEEN_REQUESTS=1000
   ```

### For More Reliable Scraping

1. ✅ **Increase timeout**
   ```bash
   PAGE_TIMEOUT=90000
   ```

2. ✅ **Increase delays**
   ```bash
   DELAY_BETWEEN_REQUESTS=3000
   ```

3. ✅ **More retries**
   ```javascript
   // Edit tiktokScraper.js:
   this.maxRetries = 5;  // Increase from 3
   ```

---

## Getting Help

### Information to Provide

When asking for help, provide:

1. **Error message** (complete text)
2. **Command used**
3. **Operating system** (Mac/Windows/Linux)
4. **Node version** (`node -v`)
5. **Relevant logs** (`server.log`)

### Where to Get Help

1. Check this file first ✅
2. Check `README.md`
3. Check `WEB_GUIDE.md`
4. Review browser console (F12)
5. Check server logs

---

## Quick Fixes Summary

| Error | Quick Fix |
|-------|-----------|
| Session closed | ✅ Already fixed in code |
| Timeout | Increase PAGE_TIMEOUT to 90000 |
| No videos | Verify account is public |
| Rate limited | Increase DELAY_BETWEEN_REQUESTS |
| Server not starting | Kill process or change PORT |
| Results not saving | Check output folder permissions |

---

**Note:** Most common errors sudah ditangani oleh code update terbaru. Coba restart server dan try lagi!
