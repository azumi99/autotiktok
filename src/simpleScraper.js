import axios from 'axios';
import * as cheerio from 'cheerio';
import { downloadVideo, sanitizeFilename, ensureDir } from './helpers.js';
import path from 'path';
import { config } from './config.js';

export class SimpleScraper {
  constructor() {
    this.userAgent = 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1';
  }

  async scrapeVideoByUrl(videoUrl, downloadDir = config.downloadDir) {
    try {
      console.log(`📡 Simple HTTP scraping: ${videoUrl}`);

      // Extract video ID
      const videoId = this.extractVideoId(videoUrl);
      if (!videoId) {
        throw new Error('Invalid TikTok video URL');
      }

      console.log(`📹 Video ID: ${videoId}`);

      // Try to scrape using mobile user agent
      const response = await axios.get(videoUrl, {
        headers: {
          'User-Agent': this.userAgent,
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          'Accept-Encoding': 'gzip, deflate, br',
          'Connection': 'keep-alive',
          'Upgrade-Insecure-Requests': '1'
        },
        timeout: 30000,
        maxRedirects: 10
      });

      const $ = cheerio.load(response.data);

      // Extract data with better selectors
      const getMetaContent = (name) => {
        return $(`meta[property="${name}"]`).attr('content') ||
               $(`meta[name="${name}"]`).attr('content') ||
               $(`meta[itemprop="${name}"]`).attr('content') || '';
      };

      // Try to get data from meta tags
      const title = getMetaContent('og:title') || getMetaContent('twitter:title');
      let description = getMetaContent('og:description') || getMetaContent('twitter:description') || getMetaContent('description');
      const image = getMetaContent('og:image') || getMetaContent('twitter:image');

      // Try to get description from JSON data in script tags
      if (!description) {
        try {
          // Method 1: Look for __NEXT_DATA__ or similar JSON
          $('script').each((i, el) => {
            const scriptContent = $(el).html();
            if (scriptContent && (scriptContent.includes('"desc"') || scriptContent.includes('"description"'))) {
              try {
                // Try to extract JSON data
                const jsonMatch = scriptContent.match(/"desc"\s*:\s*"([^"]+)"/);
                if (jsonMatch) {
                  description = jsonMatch[1];
                  return false;
                }
              } catch (e) {}
            }
          });
        } catch (e) {}
      }

      // Method 2: Try to get description from DOM elements
      if (!description) {
        const descSelectors = [
          '[data-e2e="browse-video-desc"]',
          '.video-desc',
          '.tiktok-1s7wxwn-Anchor',
          'h1',
          'h2',
          '.title'
        ];

        for (const selector of descSelectors) {
          try {
            const el = $(selector).first();
            if (el.length && el.text() && el.text().trim().length > 0) {
              const text = el.text().trim();
              // Filter out CSS or code-like content
              if (!text.includes('.css-') && !text.includes('{') && text.length < 500) {
                description = text;
                break;
              }
            }
          } catch (e) {}
        }
      }

      // Method 3: Last resort - use part of title as description
      if (!description && title) {
        description = title;
      }

      // Extract direct video URL from page
      let directVideoUrl = '';

      // Try multiple methods to find video URL
      // Method 1: Check <video> tag
      const videoEl = $('video').first();
      if (videoEl.length) {
        directVideoUrl = videoEl.attr('src') || videoEl.find('source').attr('src') || '';
      }

      // Method 2: Check meta tags
      if (!directVideoUrl) {
        directVideoUrl = getMetaContent('og:video') || getMetaContent('twitter:player:stream') || '';
      }

      // Method 3: Try to find in scripts
      if (!directVideoUrl) {
        $('script').each((i, el) => {
          const scriptContent = $(el).html();
          if (scriptContent && scriptContent.includes('playAddr')) {
            const match = scriptContent.match(/"playAddr":"([^"]+)"/);
            if (match) {
              directVideoUrl = match[1].replace(/\\u002F/g, '/');
              return false; // Break loop
            }
          }
        });
      }

      const siteName = getMetaContent('og:site_name') || 'TikTok';

      // Extract author from URL or page
      const usernameMatch = videoUrl.match(/@([^/]+)/);
      const username = usernameMatch ? usernameMatch[1] : '';

      // Extract stats from page content
      const stats = {
        likes: 'N/A',
        comments: 'N/A',
        shares: 'N/A',
        plays: 'N/A'
      };

      // Try to find stats in various places
      const likeText = $('body').text().match(/(\d+[KMB]?)\s*likes?/i);
      if (likeText) stats.likes = likeText[1];

      const commentText = $('body').text().match(/(\d+[KMB]?)\s*comments?/i);
      if (commentText) stats.comments = commentText[1];

      const shareText = $('body').text().match(/(\d+[KMB]?)\s*shares?/i);
      if (shareText) stats.shares = shareText[1];

      const playText = $('body').text().match(/(\d+[KMB]?)\s*views?/i);
      if (playText) stats.plays = playText[1];

      // Extract music
      let music = '';

      // Method 1: Try from JSON data
      try {
        $('script').each((i, el) => {
          const scriptContent = $(el).html();
          if (scriptContent && scriptContent.includes('"musicName"')) {
            const match = scriptContent.match(/"musicName"\s*:\s*"([^"]+)"/);
            if (match) {
              music = match[1];
              return false;
            }
          }
        });
      } catch (e) {}

      // Method 2: Try from DOM elements if not found
      if (!music) {
        const musicSelectors = [
          '[data-e2e="browse-music"]',
          '.music-name',
          'span:contains("original sound")',
          'a[href*="music"]'
        ];

        for (const selector of musicSelectors) {
          try {
            const el = $(selector).first();
            if (el.length && el.text()) {
              const text = el.text().trim();
              // Filter out CSS or code-like content
              if (!text.includes('.css-') && !text.includes('{') && text.length < 200 && text.includes(' - ')) {
                music = text;
                break;
              }
            }
          } catch (e) {}
        }
      }

      // Prepare result object
      const result = {
        videoId,
        originalUrl: videoUrl,
        videoUrl: directVideoUrl,
        description: description || title,
        title: title || description,
        author: {
          username: username,
          profileUrl: username ? `https://www.tiktok.com/@${username}` : ''
        },
        music: music,
        image: image,
        siteName: siteName,
        stats: stats,
        scrapedAt: new Date().toISOString(),
        method: 'simple-http',
        note: 'Basic scraping - limited data available'
      };

      // Download video if enabled
      if (config.downloadVideos) {
        try {
          console.log('📥 Downloading video...');

          // Simple filename: username_videoId.mp4 (no description/title in filename)
          const filename = `${username}_${videoId}.mp4`;

          // Download video using original TikTok URL (yt-dlp needs the page URL, not direct video URL)
          const downloadedPath = await downloadVideo(videoUrl, filename, downloadDir);

          result.downloaded = true;
          result.downloadPath = downloadedPath;
          result.downloadFilename = filename;

          console.log(`✅ Video saved: ${downloadedPath}`);

        } catch (downloadError) {
          console.log(`⚠️  Download failed: ${downloadError.message}`);
          result.downloaded = false;
          result.downloadError = downloadError.message;
        }
      } else {
        result.downloaded = false;
        result.note += ' | Video download disabled in config';
      }

      return result;

    } catch (error) {
      throw new Error(`Simple scraping failed: ${error.message}`);
    }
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
}
