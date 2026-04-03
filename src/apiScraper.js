import axios from 'axios';
import * as cheerio from 'cheerio';
import { delay } from './helpers.js';

export class APIScraper {
  constructor() {
    this.userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
  }

  async scrapeVideoByUrl(videoUrl) {
    try {
      console.log(`📡 Scraping video via API: ${videoUrl}`);

      // Extract video ID from URL
      const videoId = this.extractVideoId(videoUrl);
      if (!videoId) {
        throw new Error('Invalid TikTok video URL');
      }

      console.log(`📹 Video ID: ${videoId}`);

      // Try multiple methods to get data
      let videoData = null;

      // Method 1: Direct page scraping
      try {
        console.log('🔄 Method 1: Direct page scraping...');
        videoData = await this.scrapeFromPage(videoUrl);
      } catch (error) {
        console.log(`❌ Method 1 failed: ${error.message}`);

        // Method 2: Try with embed URL
        try {
          console.log('🔄 Method 2: Embed URL...');
          const embedUrl = `https://www.tiktok.com/embed/v2/${videoId}`;
          videoData = await this.scrapeFromPage(embedUrl);
        } catch (error2) {
          console.log(`❌ Method 2 failed: ${error2.message}`);

          // Method 3: Minimal data extraction
          console.log('🔄 Method 3: Minimal extraction...');
          videoData = await this.extractMinimalData(videoUrl, videoId);
        }
      }

      return videoData;

    } catch (error) {
      throw new Error(`API scraping failed: ${error.message}`);
    }
  }

  async scrapeFromPage(url) {
    const response = await axios.get(url, {
      headers: {
        'User-Agent': this.userAgent,
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Accept-Encoding': 'gzip, deflate',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1'
      },
      timeout: 30000,
      maxRedirects: 5
    });

    const $ = cheerio.load(response.data);

    // Extract data using multiple selectors
    const getStats = () => {
      const selectors = {
        likes: [
          '[data-e2e="browse-like-icon"] + span',
          '[data-e2e="video-like-count"]',
          'strong[data-e2e="like-count"]',
          '.like-count',
          'span[class*="like"]'
        ],
        comments: [
          '[data-e2e="browse-comment-icon"] + span',
          '[data-e2e="video-comment-count"]',
          'strong[data-e2e="comment-count"]',
          '.comment-count',
          'span[class*="comment"]'
        ],
        shares: [
          '[data-e2e="browse-share-icon"] + span',
          '[data-e2e="video-share-count"]',
          'strong[data-e2e="share-count"]',
          '.share-count',
          'span[class*="share"]'
        ]
      };

      const getText = (selectorList) => {
        for (const selector of selectorList) {
          const el = $(selector).first();
          if (el.length && el.text()) {
            return el.text().trim();
          }
        }
        return '0';
      };

      return {
        likes: getText(selectors.likes),
        comments: getText(selectors.comments),
        shares: getText(selectors.shares)
      };
    };

    const getDescription = () => {
      const selectors = [
        '[data-e2e="browse-video-desc"]',
        '.video-desc',
        'h1',
        'h2',
        '[class*="video-desc"]',
        'div[class*="desc"]'
      ];

      for (const selector of selectors) {
        const el = $(selector).first();
        if (el.length && el.text()) {
          return el.text().trim();
        }
      }
      return '';
    };

    const getAuthor = () => {
      const selectors = [
        '[data-e2e="browse-video-username"] a',
        'h3 a',
        '.username',
        '[class*="username"] a',
        'a[href*="/@"]'
      ];

      for (const selector of selectors) {
        const el = $(selector).first();
        if (el.length) {
          return {
            username: el.text().trim(),
            profileUrl: el.attr('href') || ''
          };
        }
      }
      return { username: '', profileUrl: '' };
    };

    const getMusic = () => {
      const selectors = [
        '[data-e2e="browse-music"]',
        '.music-name',
        '[class*="music"]',
        'a[href*="music"]'
      ];

      for (const selector of selectors) {
        const el = $(selector).first();
        if (el.length && el.text()) {
          return el.text().trim();
        }
      }
      return '';
    };

    const getVideoUrl = () => {
      const videoEl = $('video').first();
      if (videoEl.length) {
        return videoEl.attr('src') || videoEl.find('source').attr('src') || '';
      }
      return '';
    };

    // Try to extract from script tags (JSON data)
    const getScriptData = () => {
      const scripts = $('script').toArray();
      for (const script of scripts) {
        const text = $(script).html();
        if (text && (text.includes('__DEFAULT_SCOPE__') || text.includes('videoData'))) {
          try {
            // Try to extract JSON
            const matches = text.match(/<script id="__NEXT_DATA__" type="application\/json">(.+?)<\/script>/);
            if (matches) {
              const data = JSON.parse(matches[1]);
              return data;
            }
          } catch (e) {
            // Continue
          }
        }
      }
      return null;
    };

    const scriptData = getScriptData();

    return {
      videoUrl: getVideoUrl(),
      description: getDescription(),
      author: getAuthor(),
      music: getMusic(),
      stats: getStats(),
      scriptData: scriptData ? 'found' : 'not found',
      scrapedAt: new Date().toISOString(),
      method: 'api'
    };
  }

  async extractMinimalData(videoUrl, videoId) {
    // Extract minimal data from URL
    const usernameMatch = videoUrl.match(/@([^/]+)/);
    const username = usernameMatch ? usernameMatch[1] : '';

    return {
      videoUrl: videoUrl,
      videoId: videoId,
      description: '',
      author: {
        username: username,
        profileUrl: `https://www.tiktok.com/@${username}`
      },
      music: '',
      stats: {
        likes: 'N/A',
        comments: 'N/A',
        shares: 'N/A'
      },
      scrapedAt: new Date().toISOString(),
      method: 'minimal',
      note: 'Limited data due to scraping restrictions'
    };
  }

  extractVideoId(url) {
    const patterns = [
      /\/video\/(\d+)/,
      /\/v\/(\d+)/,
      /tiktok\.com\/@.*\/video\/(\d+)/
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) return match[1];
    }

    return null;
  }

  async scrapeUser(username, options = {}) {
    const { maxVideos = 10 } = options;

    try {
      console.log(`📡 Scraping user via API: @${username}`);

      const url = `https://www.tiktok.com/@${username}`;

      const response = await axios.get(url, {
        headers: {
          'User-Agent': this.userAgent,
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
        },
        timeout: 30000
      });

      const $ = cheerio.load(response.data);

      // Get video links
      const videoLinks = [];
      $('a[href*="/video/"]').each((i, el) => {
        const href = $(el).attr('href');
        if (href && videoLinks.length < maxVideos) {
          const fullUrl = href.startsWith('http') ? href : `https://www.tiktok.com${href}`;
          if (!videoLinks.includes(fullUrl)) {
            videoLinks.push(fullUrl);
          }
        }
      });

      console.log(`📹 Found ${videoLinks.length} video links`);

      // Scrape each video (with delay to avoid rate limiting)
      const videos = [];
      for (let i = 0; i < Math.min(maxVideos, videoLinks.length); i++) {
        console.log(`🔄 Scraping video ${i + 1}/${Math.min(maxVideos, videoLinks.length)}`);

        try {
          const videoData = await this.scrapeVideoByUrl(videoLinks[i]);
          videos.push(videoData);
          await delay(2000); // 2 second delay
        } catch (error) {
          console.error(`❌ Error scraping video ${i + 1}: ${error.message}`);
        }
      }

      return {
        username,
        profileUrl: url,
        videos,
        totalVideosScraped: videos.length,
        scrapedAt: new Date().toISOString(),
        method: 'api'
      };

    } catch (error) {
      throw new Error(`API user scraping failed: ${error.message}`);
    }
  }
}
