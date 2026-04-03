import { TikTokScraper } from './tiktokScraper.js';
import { saveJSON, ensureDir } from './helpers.js';
import path from 'path';

async function main() {
  const scraper = new TikTokScraper();

  try {
    // Ambil URL video dari command line argument
    const videoUrl = process.argv[2];

    if (!videoUrl) {
      console.error('Usage: node scrapeVideo.js <tiktok_video_url>');
      console.error('Example: node scrapeVideo.js https://www.tiktok.com/@username/video/1234567890');
      process.exit(1);
    }

    console.log('='.repeat(50));
    console.log(`TikTok Video Scraper`);
    console.log('='.repeat(50));
    console.log(`URL: ${videoUrl}`);
    console.log('='.repeat(50));

    await scraper.init();

    const result = await scraper.scrapeVideoByUrl(videoUrl);

    // Save results
    const outputDir = path.join(process.cwd(), 'output');
    await ensureDir(outputDir);

    const filename = path.join(outputDir, `video_${Date.now()}.json`);
    await saveJSON(result, filename);

    console.log('\n' + '='.repeat(50));
    console.log('✓ Scraping selesai!');
    console.log('='.repeat(50));
    console.log(`File disimpan: ${filename}`);
    console.log('\nData video:');
    console.log(JSON.stringify(result, null, 2));

  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  } finally {
    await scraper.close();
  }
}

main();
