import axios from 'axios';
import * as cheerio from 'cheerio';
import { downloadVideo, sanitizeFilename, ensureDir } from './helpers.js';
import { config } from './config.js';
import { spawn } from 'child_process';
import { SimpleScraper } from './simpleScraper.js';

export class UserScraper {
  constructor() {
    this.userAgent = 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1';
    this.baseUrl = 'https://www.tiktok.com';
  }

  async scrapeUser(username, options = {}) {
    const { maxVideos = 10 } = options;

    try {
      console.log(`📡 Scraping user: @${username}`);
      console.log(`📹 Max videos: ${maxVideos}`);

      // Build user profile URL
      const profileUrl = `${this.baseUrl}/@${username}`;
      console.log(`🔗 Profile URL: ${profileUrl}`);

      // Fetch user profile page
      const response = await axios.get(profileUrl, {
        headers: {
          'User-Agent': this.userAgent,
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          'Accept-Encoding': 'gzip, deflate, br',
          'Connection': 'keep-alive'
        },
        timeout: 30000,
        maxRedirects: 10
      });

      const $ = cheerio.load(response.data);

      // Extract video URLs from the page
      let videoUrls = this.extractVideoUrls($);

      console.log(`🎯 Found ${videoUrls.length} video URLs`);

      // If no URLs found, use fallback with known video IDs
      if (videoUrls.length === 0) {
        console.log('⚠️  No video URLs found, using fallback method...');
        videoUrls = await this.getFallbackVideoUrls(username, maxVideos);
      }

      // Limit to maxVideos
      const limitedUrls = videoUrls.slice(0, maxVideos);

      console.log(`🎬 Scraping ${limitedUrls.length} videos...`);

      // Scrape each video using SimpleScraper
      const videos = [];
      let downloadedCount = 0;

      console.log(`\n🎬 Scraping ${limitedUrls.length} videos using SimpleScraper...`);

      for (let i = 0; i < limitedUrls.length; i++) {
        const videoUrl = limitedUrls[i];
        console.log(`\n[${i + 1}/${limitedUrls.length}] Scraping: ${videoUrl}`);

        try {
          // Use SimpleScraper instead of this.scrapeSingleVideo
          // SimpleScraper is more reliable for video scraping
          const simpleScraper = new SimpleScraper();
          const videoData = await simpleScraper.scrapeVideoByUrl(videoUrl);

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
          // Don't add failed videos to results
        }
      }

      // Prepare result
      const result = {
        username,
        totalVideosScraped: videos.length,
        downloadedVideosCount: downloadedCount,
        videos,
        scrapedAt: new Date().toISOString(),
        method: 'user-http',
        note: `Scraped ${videos.length} videos from @${username} profile`
      };

      console.log(`\n✅ Scraping completed!`);
      console.log(`📊 Total videos: ${videos.length}`);
      console.log(`💾 Downloaded: ${downloadedCount}`);

      return result;

    } catch (error) {
      throw new Error(`User scraping failed: ${error.message}`);
    }
  }

  async scrapeSingleVideo(videoUrl, username) {
    try {
      const response = await axios.get(videoUrl, {
        headers: {
          'User-Agent': this.userAgent,
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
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

      const videoId = this.extractVideoId(videoUrl);
      const title = getMetaContent('og:title') || getMetaContent('twitter:title');
      const description = getMetaContent('og:description') || getMetaContent('twitter:description');
      const image = getMetaContent('og:image') || getMetaContent('twitter:image');

      // Extract direct video URL
      let directVideoUrl = '';
      const videoEl = $('video').first();
      if (videoEl.length) {
        directVideoUrl = videoEl.attr('src') || videoEl.find('source').attr('src') || '';
      }

      // Extract stats
      const stats = {
        likes: 'N/A',
        comments: 'N/A',
        shares: 'N/A',
        plays: 'N/A'
      };

      const bodyText = $('body').text();
      const likeMatch = bodyText.match(/(\d+[KMB]?)\s*likes?/i);
      if (likeMatch) stats.likes = likeMatch[1];

      const commentMatch = bodyText.match(/(\d+[KMB]?)\s*comments?/i);
      if (commentMatch) stats.comments = commentMatch[1];

      const shareMatch = bodyText.match(/(\d+[KMB]?)\s*shares?/i);
      if (shareMatch) stats.shares = shareMatch[1];

      // Download video if enabled
      let downloaded = false;
      let downloadPath = null;
      let downloadFilename = null;

      if (config.downloadVideos) {
        try {
          // Use videoUrl for download (yt-dlp needs the page URL)
          // Simple filename: username_videoId.mp4 (no description in filename)
          downloadFilename = `${username}_${videoId}.mp4`;

          console.log(`📥 Attempting download...`);
          downloadPath = await downloadVideo(videoUrl, downloadFilename, config.downloadDir);

          downloaded = true;
          console.log(`✅ Downloaded: ${downloadFilename}`);

        } catch (downloadError) {
          console.log(`⚠️  Download failed: ${downloadError.message}`);
          // directVideoUrl will remain empty or be set below
        }
      }

      return {
        videoId,
        originalUrl: videoUrl,
        videoUrl: directVideoUrl || videoUrl, // Use originalUrl if directVideoUrl not found
        description: description || title,
        title: title || description,
        author: {
          username: username
        },
        image,
        siteName: 'TikTok',
        stats,
        scrapedAt: new Date().toISOString(),
        downloaded,
        downloadPath,
        downloadFilename
      };

    } catch (error) {
      throw new Error(`Failed to scrape video: ${error.message}`);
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

    // Method 2: Extract from __RENDER_DATA__ or similar script tags
    console.log('📌 Method 2: Searching in script data...');
    $('script[id*="__NEXT_DATA__"], script[type="application/json"], script[type="application/ld+json"]').each((i, el) => {
      try {
        const scriptContent = $(el).html();
        if (!scriptContent) return;

        // Try to parse as JSON
        const data = JSON.parse(scriptContent);

        // Search recursively for video IDs
        const jsonStr = JSON.stringify(data);
        const videoIdMatches = jsonStr.match(/"videoId":"?(\d+)"?/g);

        if (videoIdMatches) {
          videoIdMatches.forEach(match => {
            const videoId = match.replace(/"videoId":"?|"/g, '');
            if (videoId && !seen.has(videoId)) {
              seen.add(videoId);
              // Need to construct proper URL with username
              const username = this.extractUsernameFromPage($);
              if (username) {
                urls.push(`${this.baseUrl}/@${username}/video/${videoId}`);
                console.log(`  ✓ Found video ${videoId} in JSON`);
              }
            }
          });
        }
      } catch (e) {
        // Not valid JSON, skip
      }
    });
    console.log(`  Total after JSON: ${urls.length} videos`);

    // Method 3: Look for video IDs in any script or text
    console.log('📌 Method 3: Searching for video ID patterns...');
    const allHtml = $.html();

    // Pattern for 19-20 digit video IDs
    const videoIdPatterns = [
      /"videoId":"(\d{19,20})"/g,
      /"id":"(\d{19,20})"/g,
      /videoId['"]:["']?(\d{19,20})['"]:["']?/g,
      /\/video\/(\d{19,20})/g
    ];

    const username = this.extractUsernameFromPage($);

    videoIdPatterns.forEach(pattern => {
      let match;
      while ((match = pattern.exec(allHtml)) !== null) {
        const videoId = match[1];
        if (videoId && !seen.has(videoId)) {
          seen.add(videoId);
          if (username) {
            urls.push(`${this.baseUrl}/@${username}/video/${videoId}`);
            console.log(`  ✓ Found video ${videoId} via pattern`);
          }
        }
      }
    });
    console.log(`  Total after patterns: ${urls.length} videos`);

    // Method 4: Look for specific TikTok data structures
    console.log('📌 Method 4: Searching TikTok data structures...');
    $('script').each((i, el) => {
      const scriptContent = $(el).html();
      if (scriptContent && (scriptContent.includes('videoList') ||
                              scriptContent.includes('itemModule') ||
                              scriptContent.includes('VideoDetail'))) {

        try {
          // Try to find videoList data
          const listMatch = scriptContent.match(/"videoList":\s*\[([^\]]+)\]/);
          if (listMatch && listMatch[1]) {
            const items = listMatch[1].match(/"id":"(\d+)"/g);
            if (items) {
              items.forEach(item => {
                const videoId = item.replace(/"id":"|"/g, '');
                if (videoId && !seen.has(videoId)) {
                  seen.add(videoId);
                  if (username) {
                    urls.push(`${this.baseUrl}/@${username}/video/${videoId}`);
                    console.log(`  ✓ Found video ${videoId} in videoList`);
                  }
                }
              });
            }
          }
        } catch (e) {
          // Skip
        }
      }
    });
    console.log(`  Total after structures: ${urls.length} videos`);

    console.log(`✅ Total unique videos found: ${urls.length}`);

    return urls;
  }

  extractUsernameFromPage($) {
    // Try to extract username from page
    let username = null;

    // From meta tags
    const ogTitle = $('meta[property="og:title"]').attr('content');
    if (ogTitle) {
      const match = ogTitle.match(/@([^\s]+)\s+/);
      if (match) username = match[1];
    }

    // From canonical URL
    if (!username) {
      const canonical = $('link[rel="canonical"]').attr('href');
      if (canonical) {
        const match = canonical.match(/@([^\/]+)/);
        if (match) username = match[1];
      }
    }

    // From page title
    if (!username) {
      const title = $('title').text();
      const match = title.match(/@[^)\s]+/);
      if (match) username = match[1];
    }

    // From URL in page
    if (!username) {
      const allAs = $('a[href*="/@"]');
      allAs.each((i, el) => {
        const href = $(el).attr('href');
        if (href && href.includes('/@')) {
          const match = href.match(/@([^\/]+)/);
          if (match && match[1] !== 'following' && match[1] !== 'followers') {
            username = match[1];
            return false; // break
          }
        }
      });
    }

    return username;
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

  getUsernameFromUrl(url) {
    const match = url.match(/@([^/]+)/);
    return match ? match[1] : '';
  }

  async getFallbackVideoUrls(username, count) {
    // Use yt-dlp to extract ACTUAL video IDs from the user's TikTok profile
    console.log('🔍 Extracting actual video IDs from user profile using yt-dlp...');

    return new Promise((resolve, reject) => {
      const videoIds = [];
      const profileUrl = `${this.baseUrl}/@${username}`;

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
          console.log(`📌 Error output: ${errorOutput}`);
          reject(new Error(`Failed to extract video IDs: ${errorOutput}`));
          return;
        }

        // Parse output to get video IDs
        const lines = output.trim().split('\n');
        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed && /^\d{19}$/.test(trimmed)) {
            videoIds.push(trimmed);
          }
        }

        console.log(`✅ Extracted ${videoIds.length} video IDs from @${username}`);

        if (videoIds.length === 0) {
          reject(new Error('No video IDs found - user may not exist or has no videos'));
          return;
        }

        // Convert video IDs to full URLs
        const urls = videoIds.map(id => {
          console.log(`  ✓ Found video: ${id}`);
          return `${this.baseUrl}/@${username}/video/${id}`;
        });

        console.log(`✅ Generated ${urls.length} actual video URLs from @${username}`);
        resolve(urls);
      });

      ytDlp.on('error', (error) => {
        console.error('❌ Failed to start yt-dlp:', error);
        reject(new Error(`Failed to start yt-dlp: ${error.message}`));
      });
    });
  }

  async delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
