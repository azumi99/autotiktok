import puppeteer from 'puppeteer';
import { config } from './config.js';
import { delay, extractVideoId } from './helpers.js';

export class TikTokScraper {
  constructor() {
    this.browser = null;
    this.page = null;
    this.retryCount = 0;
    this.maxRetries = 3;
  }

  async init() {
    this.browser = await puppeteer.launch({
      headless: config.headless ? 'new' : false,
      protocolTimeout: 240000, // 4 minutes
      defaultViewport: null,
      ignoreHTTPSErrors: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-blink-features=AutomationControlled',
        '--disable-infobars',
        '--disable-extensions',
        '--disable-gpu',
        '--disable-dev-tools',
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-default-apps',
        '--disable-popup-blocking',
        '--disable-push-state',
        '--disable-background-timer-throttling',
        '--disable-backgrounding-occluded-windows',
        '--disable-renderer-backgrounding',
        '--disable-component-extensions-with-background-pages'
      ]
    });

    this.page = await this.browser.newPage();
    await this.page.setDefaultTimeout(config.pageTimeout);
    await this.page.setUserAgent(config.userAgent);

    // MORE IMPORTANT: Don't block resources for TikTok - it needs them!
    await this.page.setRequestInterception(false);
  }

  async scrapeUser(username, options = {}) {
    const {
      maxVideos = 10,
      scrollCount = 5
    } = options;

    try {
      const url = `https://www.tiktok.com/@${username}`;
      console.log(`Mengunjungi profil: ${url}`);

      // Use more conservative wait strategy
      await this.page.goto(url, {
        waitUntil: 'domcontentloaded',
        timeout: config.pageTimeout
      });

      await delay(5000);

      // Scroll untuk load lebih banyak video
      for (let i = 0; i < scrollCount; i++) {
        try {
          await this.page.evaluate(() => {
            window.scrollBy(0, window.innerHeight);
          });
        } catch (e) {
          console.log('Scroll warning:', e.message);
        }
        await delay(2000);
      }

      // Extract data dari page
      const userData = await this.page.evaluate(() => {
        const getDataFromScript = () => {
          const scripts = document.querySelectorAll('script');
          for (const script of scripts) {
            const text = script.textContent;
            if (text.includes('__DEFAULT_SCOPE__')) {
              try {
                const match = text.match(/<script id="__NEXT_DATA__" type="application\/json">(.+?)<\/script>/);
                if (match) {
                  return JSON.parse(match[1]);
                }
              } catch (e) {
                // Continue to next script
              }
            }
          }
          return null;
        };

        const extractBasicInfo = () => {
          const titleEl = document.querySelector('h1');
          const descriptionEl = document.querySelector('[data-e2e="user-desc"]');
          const stats = document.querySelectorAll('[data-e2e="user-post-count"], [data-e2e="user-fans-count"], [data-e2e="user-following-count"]');

          return {
            username: titleEl?.textContent || '',
            description: descriptionEl?.textContent || '',
            stats: Array.from(stats).map(el => el.textContent)
          };
        };

        // Try to get data from __NEXT_DATA__
        const nextData = getDataFromScript();

        // Fallback to basic extraction
        const basicInfo = extractBasicInfo();

        // Get video links
        const videoLinks = Array.from(document.querySelectorAll('a[href*="/video/"]'))
          .map(a => a.href)
          .filter((link, index, self) => self.indexOf(link) === index)
          .slice(0, 50); // Max 50 videos

        return {
          ...basicInfo,
          nextData: nextData ? 'found' : 'not found',
          videoUrls: videoLinks
        };
      });

      console.log(`Ditemukan ${userData.videoUrls.length} video`);

      // Scrape detail setiap video
      const videos = [];
      const limit = Math.min(maxVideos, userData.videoUrls.length);

      for (let i = 0; i < limit; i++) {
        console.log(`Scraping video ${i + 1}/${limit}`);

        try {
          const videoData = await this.scrapeVideoByUrl(userData.videoUrls[i]);
          videos.push(videoData);
          await delay(config.delayBetweenRequests);
        } catch (error) {
          console.error(`Error scraping video ${i + 1}:`, error.message);
        }
      }

      return {
        username,
        profileUrl: url,
        userInfo: userData,
        videos,
        totalVideosScraped: videos.length,
        scrapedAt: new Date().toISOString()
      };

    } catch (error) {
      throw new Error(`Gagal scraping user ${username}: ${error.message}`);
    }
  }

  async scrapeVideoByUrl(videoUrl) {
    let lastError = null;

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      let page = null;

      try {
        console.log(`Scraping video: ${videoUrl} (Attempt ${attempt}/${this.maxRetries})`);

        // For first attempt, reuse existing page. For retries, create new page.
        if (attempt === 1) {
          page = this.page;
        } else {
          console.log('Creating new page for retry...');
          try {
            page = await this.browser.newPage();
            await page.setDefaultTimeout(config.pageTimeout);
            await page.setUserAgent(config.userAgent);
          } catch (createError) {
            console.log('Failed to create new page, reusing main page');
            page = this.page;
          }
        }

        // Navigate with extended timeout and multiple strategies
        let gotoSuccess = false;
        let gotoError = null;

        // Strategy 1: Try domcontentloaded first
        try {
          await page.goto(videoUrl, {
            waitUntil: 'domcontentloaded',
            timeout: config.pageTimeout
          });
          gotoSuccess = true;
        } catch (err) {
          console.log(`domcontentloaded failed: ${err.message}`);
          gotoError = err;
        }

        // Strategy 2: If domcontentloaded failed, try networkidle0
        if (!gotoSuccess) {
          try {
            await page.goto(videoUrl, {
              waitUntil: 'networkidle0',
              timeout: config.pageTimeout
            });
            gotoSuccess = true;
          } catch (err) {
            console.log(`networkidle0 failed: ${err.message}`);
            gotoError = err;
          }
        }

        // Strategy 3: Last resort - just load without waiting
        if (!gotoSuccess) {
          try {
            await page.goto(videoUrl, {
              waitUntil: 'load',
              timeout: config.pageTimeout
            });
            gotoSuccess = true;
          } catch (err) {
            console.log(`load failed: ${err.message}`);
            throw gotoError || err;
          }
        }

        // Wait for content with progressive delays
        console.log('Waiting for content to load...');
        await delay(8000);

        // Wait for video element with extended timeout
        try {
          await page.waitForSelector('video', { timeout: 25000 });
          console.log('✅ Video element found');
        } catch (e) {
          console.log('⚠️  Video element not found, attempting to continue...');
          // Don't throw, try to extract anyway
        }

        // Additional wait for dynamic content and JavaScript execution
        await delay(5000);

        // Wait for page to be fully loaded and stable
        try {
          await page.waitForFunction(() => {
            return document.readyState === 'complete' || document.readyState === 'interactive';
          }, { timeout: 12000 });
          console.log('✅ Page is ready');
        } catch (e) {
          console.log('⚠️  Page ready check timeout, continuing...');
        }

        // Final wait before evaluation
        await delay(3000);

        // Extract data with comprehensive error handling
        let videoData;
        try {
          // Wrap evaluate in a try-catch with timeout
          videoData = await Promise.race([
            page.evaluate(() => {
            // Helper function to extract text with multiple selectors
            const getText = (selectors) => {
              for (const selector of selectors) {
                try {
                  const el = document.querySelector(selector);
                  if (el && el.textContent && el.textContent.trim()) {
                    return el.textContent.trim();
                  }
                } catch (e) {
                  // Continue to next selector
                }
              }
              return '0';
            };

            // Get stats with multiple selector strategies
            const stats = {
              likes: getText([
                '[data-e2e="browse-like-icon"] + span',
                '[data-e2e="video-like-count"]',
                'strong[data-e2e="like-count"]',
                '.like-count',
                '[class*="like"] span',
                'span[data-e2e="like"]'
              ]),
              comments: getText([
                '[data-e2e="browse-comment-icon"] + span',
                '[data-e2e="video-comment-count"]',
                'strong[data-e2e="comment-count"]',
                '.comment-count',
                '[class*="comment"] span',
                'span[data-e2e="comment"]'
              ]),
              shares: getText([
                '[data-e2e="browse-share-icon"] + span',
                '[data-e2e="video-share-count"]',
                'strong[data-e2e="share-count"]',
                '.share-count',
                '[class*="share"] span',
                'span[data-e2e="share"]'
              ])
            };

            // Get description
            const description = getText([
              '[data-e2e="browse-video-desc"]',
              '.video-desc',
              'h1',
              '[class*="video-desc"]',
              'h2',
              '.desc'
            ]);

            // Get author info
            let author = { username: '', profileUrl: '' };
            const authorSelectors = [
              '[data-e2e="browse-video-username"] a',
              'h3 a',
              '.username',
              '[class*="username"] a',
              'a[href*="/@"]'
            ];

            for (const selector of authorSelectors) {
              try {
                const el = document.querySelector(selector);
                if (el) {
                  author = {
                    username: el.textContent.trim(),
                    profileUrl: el.href || ''
                  };
                  break;
                }
              } catch (e) {
                // Continue
              }
            }

            // Get music info
            const music = getText([
              '[data-e2e="browse-music"]',
              '.music-name',
              '[class*="music"]',
              'a[href*="music"]'
            ]);

            // Get video URL
            let videoUrl = '';
            try {
              const videoEl = document.querySelector('video');
              if (videoEl) {
                videoUrl = videoEl.src || (videoEl.querySelector('source')?.src) || '';
              }
            } catch (e) {
              videoUrl = '';
            }

            return {
              videoUrl,
              description,
              author,
              music,
              stats,
              scrapedAt: new Date().toISOString()
            };
          }),
            new Promise((_, reject) =>
              setTimeout(() => reject(new Error('Evaluate timeout after 30s')), 30000)
            )
          ]);

          console.log('✅ Data extracted successfully');
        } catch (evalError) {
          console.log(`❌ Evaluate error: ${evalError.message}`);
          throw new Error(`Failed to extract data: ${evalError.message}`);
        }

        console.log('✅ Successfully scraped video');

        // Close the page if it was created for retry
        if (attempt > 1 && page !== this.page) {
          try {
            await page.close();
          } catch (e) {
            console.log('Could not close page');
          }
        }

        return videoData;

      } catch (error) {
        lastError = error;
        console.error(`❌ Attempt ${attempt} failed: ${error.message}`);

        // Close the page if it was created and failed
        if (page && page !== this.page) {
          try {
            await page.close();
          } catch (e) {
            console.log('Could not close page after error');
          }
        }

        if (attempt < this.maxRetries) {
          const waitTime = attempt * 3000; // Progressive backoff: 3s, 6s, 9s
          console.log(`⏳ Waiting ${waitTime/1000}s before retry...`);
          await delay(waitTime);

          // Try to refresh page state by navigating to blank
          try {
            await this.page.goto('about:blank', { timeout: 10000 });
            await delay(2000);
          } catch (e) {
            console.log('Could not reset page state, browser may need restart');
          }
        }
      }
    }

    throw new Error(`Gagal scraping video ${videoUrl} after ${this.maxRetries} attempts: ${lastError?.message}`);
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
    }
  }
}
