import axios from 'axios';
import * as cheerio from 'cheerio';
import { downloadVideo, sanitizeFilename, ensureDir } from './helpers.js';
import { config } from './config.js';
import { SubtitleGenerator } from './subtitleGenerator.js';
import { spawn } from 'child_process';
import { readFile } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';

export class DouyinScraper {
  constructor() {
    this.userAgent = 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1';
    this.baseUrl = 'https://www.douyin.com';
  }

  async scrapeVideoByUrl(videoUrl, downloadDir = config.downloadDir) {
    try {
      console.log(`📡 Scraping Douyin video: ${videoUrl}`);

      // Extract video ID from URL
      const videoId = this.extractVideoId(videoUrl);

      // Try to scrape using yt-dlp (more reliable for Douyin)
      try {
        console.log('🔄 Using yt-dlp for metadata extraction...');
        const ytdlpData = await this.extractMetadataFromYtdlp(videoUrl);

        if (ytdlpData && ytdlpData.title) {
          console.log('✅ Metadata extracted from yt-dlp');

          // Download video if enabled
          let downloaded = false;
          let downloadPath = null;
          let downloadFilename = null;
          let subtitles = null;

          if (config.downloadVideos) {
            try {
              const cleanTitle = sanitizeFilename(ytdlpData.title || videoId);
              downloadFilename = `douyin_${videoId}_${cleanTitle}.mp4`;

              console.log(`📥 Downloading video with yt-dlp...`);
              downloadPath = await this.downloadWithYtdlp(videoUrl, downloadFilename, downloadDir);

              downloaded = true;
              console.log(`✅ Downloaded: ${downloadFilename}`);

              // Generate subtitles if enabled
              if (config.generateSubtitles) {
                console.log('📝 Generating subtitles...');
                try {
                  const subtitleGenerator = new SubtitleGenerator();
                  const baseFilename = downloadFilename.replace('.mp4', '');

                  const subtitleResult = await subtitleGenerator.generateSubtitles(
                    downloadPath,
                    downloadDir,
                    baseFilename
                  );

                  if (subtitleResult.success) {
                    subtitles = subtitleResult.subtitles;
                    console.log('✅ Subtitles generated!');
                  }
                } catch (subtitleError) {
                  console.log(`⚠️  Subtitle generation failed: ${subtitleError.message}`);
                }
              }

            } catch (downloadError) {
              console.log(`⚠️  Download failed: ${downloadError.message}`);
            }
          }

          return {
            videoId,
            originalUrl: videoUrl,
            videoUrl: videoUrl,
            description: ytdlpData.description || '',
            title: ytdlpData.title,
            author: {
              username: ytdlpData.uploader || '',
              profileUrl: ytdlpData.uploader_url || ''
            },
            image: ytdlpData.thumbnail || '',
            siteName: 'Douyin',
            stats: {
              likes: ytdlpData.like_count?.toString() || '0',
              comments: ytdlpData.comment_count?.toString() || '0',
              shares: '0',
              plays: ytdlpData.view_count?.toString() || '0'
            },
            scrapedAt: new Date().toISOString(),
            method: 'douyin-ytdlp',
            note: 'Scraped using yt-dlp',
            downloaded,
            downloadPath,
            downloadFilename,
            subtitles
          };
        }
      } catch (ytdlpError) {
        console.log(`⚠️  yt-dlp extraction failed: ${ytdlpError.message}`);

        // Check if error is about cookies
        if (ytdlpError.message.includes('cookies') || ytdlpError.message.includes('logged in')) {
          throw new Error('DOUYIN_LOGIN_REQUIRED: Anda harus login ke Douyin di Chrome browser terlebih dahulu. Lihat panduan di DOUYIN_LOGIN_GUIDE.md');
        }
      }

      // Fallback to HTTP scraping
      console.log('🔄 Falling back to HTTP scraping...');

      const response = await axios.get(videoUrl, {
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

      // Extract metadata
      const getMetaContent = (name) => {
        return $(`meta[property="${name}"]`).attr('content') ||
               $(`meta[name="${name}"]`).attr('content') ||
               $(`meta[itemprop="${name}"]`).attr('content') || '';
      };

      const title = getMetaContent('og:title') || getMetaContent('twitter:title');
      const description = getMetaContent('og:description') || getMetaContent('twitter:description');
      const image = getMetaContent('og:image') || getMetaContent('twitter:image');

      // Extract author info
      let author = { username: '', profileUrl: '' };
      const ogTitle = getMetaContent('og:title');
      if (ogTitle) {
        const match = ogTitle.match(/^([^—|-]+)/);
        if (match) {
          author.username = match[1].trim();
        }
      }

      const authorEl = $('[data-e2e="browse-video-username"] a, .username, a[href*="/user/"]').first();
      if (authorEl.length) {
        author.username = authorEl.text().trim() || author.username;
        author.profileUrl = authorEl.attr('href') || '';
      }

      // Extract stats
      const stats = {
        likes: '0',
        comments: '0',
        shares: '0',
        plays: '0'
      };

      const extractStat = (selectors) => {
        for (const selector of selectors) {
          try {
            const el = $(selector).first();
            if (el.length && el.textContent) {
              const text = el.textContent.trim();
              if (text && text !== '0' && text !== '0.0') {
                return text;
              }
            }
          } catch (e) {}
        }
        return '0';
      };

      stats.likes = extractStat([
        '[data-e2e="browse-like-icon"] + span',
        '.like-count',
        'span[class*="like"]'
      ]);

      stats.comments = extractStat([
        '[data-e2e="browse-comment-icon"] + span',
        '.comment-count',
        'span[class*="comment"]'
      ]);

      stats.shares = extractStat([
        '[data-e2e="browse-share-icon"] + span',
        '.share-count',
        'span[class*="share"]'
      ]);

      // Try to find direct video URL
      let directVideoUrl = '';
      const videoEl = $('video').first();
      if (videoEl.length) {
        directVideoUrl = videoEl.attr('src') || videoEl.find('source').attr('src') || '';
      }

      // Download video
      let downloaded = false;
      let downloadPath = null;
      let downloadFilename = null;
      let subtitles = null;

      if (config.downloadVideos) {
        try {
          // Simple filename: username_videoId.mp4 (no description/title in filename)
          downloadFilename = `${author.username || 'douyin'}_${videoId}.mp4`;

          console.log(`📥 Attempting download...`);
          downloadPath = await downloadVideo(videoUrl, downloadFilename, downloadDir);

          downloaded = true;
          console.log(`✅ Downloaded: ${downloadFilename}`);

          // Generate subtitles for Douyin videos
          if (config.generateSubtitles) {
            console.log('📝 Generating subtitles (Indonesian & English)...');
            try {
              const subtitleGenerator = new SubtitleGenerator();
              const baseFilename = downloadFilename.replace('.mp4', '');

              const subtitleResult = await subtitleGenerator.generateSubtitles(
                downloadPath,
                downloadDir,
                baseFilename
              );

              if (subtitleResult.success) {
                subtitles = subtitleResult.subtitles;
                console.log('✅ Subtitles generated successfully!');

                // Optionally embed subtitles to video
                if (config.embedSubtitles) {
                  console.log('🎬 Embedding subtitles to video...');
                  const embeddedPath = await subtitleGenerator.embedSubtitleToVideo(
                    downloadPath,
                    subtitles.english, // Default to English subtitles
                    downloadPath.replace('.mp4', '_with_subs.mp4')
                  );
                  console.log(`✅ Embedded subtitles saved to: ${embeddedPath}`);
                }
              } else {
                console.log(`⚠️  Subtitle generation failed: ${subtitleResult.reason}`);
              }
            } catch (subtitleError) {
              console.log(`⚠️  Subtitle generation error: ${subtitleError.message}`);
            }
          }

        } catch (downloadError) {
          console.log(`⚠️  Download failed: ${downloadError.message}`);
        }
      }

      return {
        videoId,
        originalUrl: videoUrl,
        videoUrl: directVideoUrl || videoUrl,
        description: description || title,
        title: title || description,
        author,
        image,
        siteName: 'Douyin',
        stats,
        scrapedAt: new Date().toISOString(),
        method: 'douyin-http',
        note: 'Basic scraping - limited data available',
        downloaded,
        downloadPath,
        downloadFilename,
        subtitles
      };

    } catch (error) {
      throw new Error(`Douyin scraping failed: ${error.message}`);
    }
  }

  async extractMetadataFromYtdlp(videoUrl) {
    return new Promise((resolve, reject) => {
      const args = [
        '--dump-json',
        '--no-playlist'
      ];

      // Add cookies if available
      const cookiesFile = process.env.DOUYIN_COOKIES_FILE;
      const cookiesBrowser = process.env.DOUYIN_COOKIES_BROWSER;

      if (cookiesFile && existsSync(cookiesFile)) {
        console.log(`🍪 Using cookies file: ${cookiesFile}`);
        args.push('--cookies', cookiesFile);
      } else if (cookiesBrowser) {
        console.log(`🍪 Using cookies from browser: ${cookiesBrowser}`);
        args.push('--cookies-from-browser', cookiesBrowser);
      }

      args.push(videoUrl);

      const ytDlp = spawn('yt-dlp', args);

      let output = '';
      let errorOutput = '';

      ytDlp.stdout.on('data', (data) => {
        output += data.toString();
      });

      ytDlp.stderr.on('data', (data) => {
        errorOutput += data.toString();
      });

      ytDlp.on('close', async (code) => {
        if (code !== 0) {
          reject(new Error(`yt-dlp failed: ${errorOutput}`));
          return;
        }

        try {
          const metadata = JSON.parse(output);
          resolve(metadata);
        } catch (e) {
          reject(new Error('Failed to parse yt-dlp JSON output'));
        }
      });

      ytDlp.on('error', reject);
    });
  }

  async downloadWithYtdlp(videoUrl, filename, downloadDir) {
    return new Promise((resolve, reject) => {
      const filepath = join(downloadDir, filename);

      const args = [
        '-o', filepath,
        '--no-warnings',
        '--newline'
      ];

      // Add cookies if available
      const cookiesFile = process.env.DOUYIN_COOKIES_FILE;
      const cookiesBrowser = process.env.DOUYIN_COOKIES_BROWSER;

      if (cookiesFile && existsSync(cookiesFile)) {
        console.log(`🍪 Using cookies file: ${cookiesFile}`);
        args.push('--cookies', cookiesFile);
      } else if (cookiesBrowser) {
        console.log(`🍪 Using cookies from browser: ${cookiesBrowser}`);
        args.push('--cookies-from-browser', cookiesBrowser);
      }

      args.push(videoUrl);

      const ytDlp = spawn('yt-dlp', args);

      let output = '';

      ytDlp.stdout.on('data', (data) => {
        output += data.toString();
      });

      ytDlp.stderr.on('data', (data) => {
        output += data.toString();
      });

      ytDlp.on('close', (code) => {
        if (code === 0) {
          console.log(`✅ Downloaded with yt-dlp: ${filename}`);
          resolve(filepath);
        } else {
          reject(new Error(`yt-dlp download failed: ${output}`));
        }
      });

      ytDlp.on('error', reject);
    });
  }

  extractVideoId(url) {
    // Douyin video ID patterns:
    // /video/123456789
    // share/video/123456789
    const patterns = [
      /\/video\/(\d+)/,
      /\/share\/video\/(\d+)/,
      /douyin\.com\/.*\/video\/(\d+)/
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) return match[1];
    }

    // If no ID found, generate one from URL
    return Buffer.from(url).toString('base64').substring(0, 12);
  }

  async delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
