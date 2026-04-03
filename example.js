import { TikTokScraper } from './src/tiktokScraper.js';
import { saveJSON, ensureDir } from './src/helpers.js';
import path from 'path';

async function exampleUsage() {
  const scraper = new TikTokScraper();

  try {
    console.log('🚀 Contoh Penggunaan TikTok Scraper\n');

    await scraper.init();

    // Contoh 1: Scraping single video
    console.log('📹 Contoh 1: Scraping Single Video');
    console.log('=' .repeat(50));

    const videoUrl = 'https://www.tiktok.com/@user/video/1234567890'; // Ganti dengan URL video asli

    try {
      const videoData = await scraper.scrapeVideoByUrl(videoUrl);
      console.log('✓ Video data:');
      console.log(JSON.stringify(videoData, null, 2));
    } catch (error) {
      console.log('❌ Error:', error.message);
      console.log('💡 Ganti dengan URL video TikTok yang valid');
    }

    console.log('\n');

    // Contoh 2: Scraping user
    console.log('👤 Contoh 2: Scraping User Profile');
    console.log('=' .repeat(50));

    const username = 'justinbieber'; // Ganti dengan username yang diinginkan

    try {
      const userData = await scraper.scrapeUser(username, {
        maxVideos: 5,
        scrollCount: 3
      });

      console.log(`✓ Berhasil scrape ${userData.totalVideosScraped} video dari @${username}`);
      console.log('📊 Profile info:');
      console.log(JSON.stringify(userData.userInfo, null, 2));

      // Save hasil
      const outputDir = './output';
      await ensureDir(outputDir);
      const filename = path.join(outputDir, `example_${username}_${Date.now()}.json`);
      await saveJSON(userData, filename);
      console.log(`💾 Data disimpan: ${filename}`);

    } catch (error) {
      console.log('❌ Error:', error.message);
    }

  } catch (error) {
    console.error('Fatal error:', error.message);
  } finally {
    await scraper.close();
  }
}

// Jalankan example
exampleUsage();
