import { TikTokScraper } from './tiktokScraper.js';
import { saveJSON, ensureDir } from './helpers.js';
import readline from 'readline';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

async function main() {
  const scraper = new TikTokScraper();

  try {
    console.log('╔════════════════════════════════════════════════╗');
    console.log('║     TikTok Scraper - Interactive Mode         ║');
    console.log('╚════════════════════════════════════════════════╝');

    const mode = await question('\nPilih mode:\n1. Scraping berdasarkan username\n2. Scraping single video URL\nPilihan (1/2): ');

    await scraper.init();

    if (mode === '1') {
      const username = await question('Masukkan username (tanpa @): ');
      const maxVideos = await question('Jumlah video yang di-scrape (default 10): ');

      const count = parseInt(maxVideos) || 10;

      console.log(`\nMemulai scraping dari @${username}...`);

      const result = await scraper.scrapeUser(username, {
        maxVideos: count,
        scrollCount: 10
      });

      const outputDir = './output';
      await ensureDir(outputDir);
      const filename = `${outputDir}/${username}_${Date.now()}.json`;
      await saveJSON(result, filename);

      console.log(`\n✓ Selesai! Total ${result.totalVideosScraped} video discrape`);
      console.log(`✓ Data disimpan di: ${filename}`);

    } else if (mode === '2') {
      const videoUrl = await question('Masukkan URL video TikTok: ');

      console.log('\nMemulai scraping video...');

      const result = await scraper.scrapeVideoByUrl(videoUrl);

      const outputDir = './output';
      await ensureDir(outputDir);
      const filename = `${outputDir}/video_${Date.now()}.json`;
      await saveJSON(result, filename);

      console.log('\n✓ Selesai!');
      console.log(`✓ Data disimpan di: ${filename}`);
      console.log('\nDetail video:');
      console.log(JSON.stringify(result, null, 2));

    } else {
      console.log('Pilihan tidak valid!');
    }

  } catch (error) {
    console.error('\n❌ Error:', error.message);
  } finally {
    await scraper.close();
    rl.close();
  }
}

main();
