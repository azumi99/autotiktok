import { TikTokScraper } from './tiktokScraper.js';
import { saveJSON, ensureDir } from './helpers.js';
import path from 'path';

async function main() {
  const scraper = new TikTokScraper();

  try {
    // Ambil username dari command line argument
    const username = process.argv[2];

    if (!username) {
      console.error('Usage: node scrapeUser.js <username> [maxVideos]');
      console.error('Example: node scrapeUser.js justinbieber 20');
      process.exit(1);
    }

    const maxVideos = parseInt(process.argv[3]) || 10;

    console.log('='.repeat(50));
    console.log(`TikTok User Scraper`);
    console.log('='.repeat(50));
    console.log(`Username: ${username}`);
    console.log(`Max Videos: ${maxVideos}`);
    console.log('='.repeat(50));

    await scraper.init();

    const result = await scraper.scrapeUser(username, {
      maxVideos,
      scrollCount: 10
    });

    // Save results
    const outputDir = path.join(process.cwd(), 'output');
    await ensureDir(outputDir);

    const filename = path.join(outputDir, `${username}_${Date.now()}.json`);
    await saveJSON(result, filename);

    console.log('\n' + '='.repeat(50));
    console.log('✓ Scraping selesai!');
    console.log('='.repeat(50));
    console.log(`Total video discraping: ${result.totalVideosScraped}`);
    console.log(`File disimpan: ${filename}`);
    console.log('\nPreview data:');
    console.log(JSON.stringify(result.videos[0], null, 2));

  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  } finally {
    await scraper.close();
  }
}

main();
