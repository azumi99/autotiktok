import axios from 'axios';
import * as cheerio from 'cheerio';
import { downloadVideo, sanitizeFilename, ensureDir } from './helpers.js';
import { config } from './config.js';
import { spawn } from 'child_process';
import { DouyinScraper } from './douyinScraper.js';

export class DouyinUserScraper {
  constructor() {
    this.userAgent = 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1';
    this.baseUrl = 'https://www.douyin.com';
  }

  async scrapeUser(username, options = {}) {
    const { maxVideos = 10 } = options;

    try {
      console.log(`📡 Scraping Douyin user: @${username}`);
      console.log(`📹 Max videos: ${maxVideos}`);

      // Build user profile URL
      // Douyin user URLs are like: https://www.douyin.com/user/MS4wLjABAAAA...
      // But sometimes usernames work too: https://www.douyin.com/@username
      let profileUrl = `${this.baseUrl}/user/${username}`;

      // If username starts with @, try that format too
      if (username.startsWith('@')) {
        profileUrl = `${this.baseUrl}/${username}`;
      }

      console.log(`🔗 Profile URL: ${profileUrl}`);

      // Fetch user profile page
      const response = await axios.get(profileUrl, {
        headers: {
          'User-Agent': this.userAgent,
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
          'Referer': 'https://www.douyin.com/'
        },
        timeout: 30000,
        maxRedirects: 10
      });

      const $ = cheerio.load(response.data);

      // Try to extract video URLs from the page
      let videoUrls = this.extractVideoUrls($);

      console.log(`🎯 Found ${videoUrls.length} video URLs`);

      // If no URLs found, use fallback with yt-dlp
      if (videoUrls.length === 0) {
        console.log('⚠️  No video URLs found, using yt-dlp extraction...');
        videoUrls = await this.getVideoIdsFromYtdlp(profileUrl, maxVideos);
      }

      // Limit to maxVideos
      const limitedUrls = videoUrls.slice(0, maxVideos);

      console.log(`🎬 Scraping ${limitedUrls.length} videos...`);

      // Scrape each video using DouyinScraper
      const videos = [];
      let downloadedCount = 0;

      console.log(`\n🎬 Scraping ${limitedUrls.length} videos using DouyinScraper...`);

      for (let i = 0; i < limitedUrls.length; i++) {
        const videoUrl = limitedUrls[i];
        console.log(`\n[${i + 1}/${limitedUrls.length}] Scraping: ${videoUrl}`);

        try {
          const douyinScraper = new DouyinScraper();
          const videoData = await douyinScraper.scrapeVideoByUrl(videoUrl);

          if (videoData && videoData.videoId) {
            // Check if video is valid (has some data)
            if (videoData.description || videoData.title || videoData.videoUrl) {
              videos.push(videoData);

              if (videoData.downloaded) {
                downloadedCount++;
              }
            } else {
              // Video not found or invalid
              console.log(`⚠️  Video not found or invalid (ID: ${videoData.videoId})`);
            }
          }

          // Add delay between requests
          if (i < limitedUrls.length - 1) {
            console.log(`⏳ Waiting 2 seconds before next video...`);
            await this.delay(2000);
          }

        } catch (videoError) {
          console.log(`⚠️  Failed to scrape video: ${videoError.message}`);
        }
      }

      // Prepare result
      const result = {
        username,
        totalVideosScraped: videos.length,
        downloadedVideosCount: downloadedCount,
        videos,
        scrapedAt: new Date().toISOString(),
        method: 'douyin-http',
        note: `Scraped ${videos.length} videos from Douyin user @${username}`
      };

      console.log(`\n✅ Scraping completed!`);
      console.log(`📊 Total videos: ${videos.length}`);
      console.log(`💾 Downloaded: ${downloadedCount}`);

      return result;

    } catch (error) {
      throw new Error(`Douyin user scraping failed: ${error.message}`);
    }
  }

  extractVideoUrls($) {
    const urls = [];
    const seen = new Set();

    console.log('🔍 Searching for video URLs in page...');

    // Method 1: Find video URLs in <a> tags
    console.log('📌 Method 1: Searching <a> tags...');
    $('a[href*="/video/"]').each((i, el) => {
      const href = $(el).attr('href');
      if (href) {
        const fullUrl = href.startsWith('http') ? href : `${this.baseUrl}${href}`;
        const videoId = this.extractVideoId(fullUrl);
        if (videoId && !seen.has(videoId)) {
          seen.add(videoId);
          urls.push(fullUrl);
          console.log(`  ✓ Found video ${videoId}`);
        }
      }
    });
    console.log(`  Found ${urls.length} videos in <a> tags`);

    console.log(`✅ Total unique videos found: ${urls.length}`);

    return urls;
  }

  async getVideoIdsFromYtdlp(profileUrl, count) {
    // Use yt-dlp to extract ACTUAL video IDs from the user's Douyin profile
    console.log('🔍 Extracting actual video IDs from Douyin profile using yt-dlp...');

    return new Promise((resolve, reject) => {
      const videoIds = [];

      // Use yt-dlp to extract video IDs from the user profile
      const ytDlp = spawn('yt-dlp', [
        '--flat-playlist',
        '--print', '%(id)s',
        '--playlist-end', count.toString(),
        profileUrl
      ]);

      let output = '';
      let errorOutput = '';

      ytDlp.stdout.on('data', (data) => {
        output += data.toString();
      });

      ytDlp.stderr.on('data', (data) => {
        errorOutput += data.toString();
        // Suppress warnings, only show errors
        if (!errorOutput.includes('WARNING')) {
          console.log(`  yt-dlp: ${data.toString().trim()}`);
        }
      });

      ytDlp.on('close', (code) => {
        if (code !== 0) {
          console.log(`⚠️  yt-dlp exited with code ${code}`);
          // Don't reject - might still have partial results
        }

        // Parse output to get video IDs
        const lines = output.trim().split('\n');
        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed && /^\d{10,}$/.test(trimmed)) {
            videoIds.push(trimmed);
          }
        }

        console.log(`✅ Extracted ${videoIds.length} video IDs`);

        if (videoIds.length === 0) {
          reject(new Error('No video IDs found - user may not exist or has no videos'));
          return;
        }

        // Convert video IDs to full URLs
        const urls = videoIds.map(id => {
          console.log(`  ✓ Found video: ${id}`);
          return `${this.baseUrl}/video/${id}`;
        });

        console.log(`✅ Generated ${urls.length} actual video URLs`);
        resolve(urls);
      });

      ytDlp.on('error', (error) => {
        console.error('❌ Failed to start yt-dlp:', error);
        reject(new Error(`Failed to start yt-dlp: ${error.message}`));
      });
    });
  }

  extractVideoId(url) {
    const patterns = [
      /\/video\/(\d+)/,
      /\/share\/video\/(\d+)/,
      /douyin\.com\/.*\/video\/(\d+)/
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) return match[1];
    }

    return null;
  }

  async delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
