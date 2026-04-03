import puppeteer from 'puppeteer';
import { config } from './config.js';
import { delay } from './helpers.js';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export class RobustScraper {
  constructor() {
    this.browser = null;
    this.page = null;
    this.browserPool = [];
    this.maxPoolSize = 2;
    this.executablePath = null;
  }

  async findChromeExecutable() {
    // Try to find Chrome executable
    const possiblePaths = [
      // Puppeteer installed Chrome
      '/Users/ilhambintang/.cache/puppeteer/chrome/mac_arm-121.0.6167.85/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',
      // System Chrome
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Google Chrome Beta.app/Contents/MacOS/Google Chrome Beta',
      '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary',
      // Chromium
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
    ];

    for (const path of possiblePaths) {
      try {
        const { stdout } = await execAsync(`test -f "${path}" && echo "exists"`);
        if (stdout.trim() === 'exists') {
          console.log(`✅ Found Chrome at: ${path}`);
          return path;
        }
      } catch (error) {
        // Path doesn't exist, try next
      }
    }

    // Fallback: try to find using 'which' or 'where'
    try {
      const { stdout } = await execAsync('which google-chrome-stable || which google-chrome || which chromium');
      if (stdout.trim()) {
        console.log(`✅ Found Chrome via 'which': ${stdout.trim()}`);
        return stdout.trim();
      }
    } catch (error) {
      // No Chrome found
    }

    return null;
  }

  async init() {
    console.log('🔄 Initializing RobustScraper...');

    try {
      // Find Chrome executable
      if (!this.executablePath) {
        this.executablePath = await this.findChromeExecutable();
      }

      // Launch main browser
      console.log('🚀 Launching main browser...');

      const launchOptions = {
        headless: 'new',
        protocolTimeout: 300000, // 5 minutes
        defaultViewport: null,
        ignoreHTTPSErrors: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage'
        ]
      };

      // Add executable path if found
      if (this.executablePath) {
        launchOptions.executablePath = this.executablePath;
        console.log(`📌 Using Chrome: ${this.executablePath}`);
      } else {
        console.log('⚠️  No explicit Chrome path, using Puppeteer default');
      }

      this.browser = await puppeteer.launch(launchOptions);

      console.log('✅ Main browser launched');

      // Create page
      console.log('📄 Creating page...');
      this.page = await this.browser.newPage();
      await this.page.setDefaultTimeout(config.pageTimeout);
      await this.page.setUserAgent(config.userAgent);

      console.log('✅ Page created');

      // Add to pool
      this.browserPool.push(this.browser);

      console.log(`✅ Initialization complete. Browser pool size: ${this.browserPool.length}`);

    } catch (error) {
      console.error('❌ Initialization failed:', error.message);
      throw new Error(`Failed to initialize scraper: ${error.message}`);
    }
  }

  async scrapeVideoByUrl(videoUrl) {
    let lastError = null;
    const maxAttempts = 5; // Increased attempts

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      let page = null;
      let browser = null;

      try {
        console.log(`🔄 Attempt ${attempt}/${maxAttempts}: ${videoUrl}`);

        // Use main browser and page for all attempts (simpler strategy)
        browser = this.browser;
        page = this.page;

        if (!browser || !page) {
          throw new Error('Browser or page not initialized');
        }

        // Navigate with extreme patience
        console.log('⏳ Navigating to URL...');

        try {
          await page.goto(videoUrl, {
            waitUntil: 'networkidle0',
            timeout: 60000 // 60 seconds
          });
        } catch (navError) {
          console.log(`Primary navigation failed: ${navError.message}`);
          // Try domcontentloaded
          await page.goto(videoUrl, {
            waitUntil: 'domcontentloaded',
            timeout: 60000
          });
        }

        // Wait extensively for content
        console.log('⏳ Waiting for content...');
        await delay(10000); // 10 seconds

        // Wait for video with very long timeout
        try {
          await page.waitForSelector('video', { timeout: 30000 });
          console.log('✅ Video found');
        } catch (e) {
          console.log('⚠️  Video not found, continuing anyway...');
        }

        // Wait for dynamic content
        await delay(8000); // 8 seconds

        // Wait for page ready
        try {
          await page.waitForFunction(() => {
            return document.readyState === 'complete';
          }, { timeout: 20000 });
          console.log('✅ Page ready');
        } catch (e) {
          console.log('⚠️  Page ready check timeout');
        }

        // Final wait
        await delay(5000);

        // Extract data with timeout protection
        console.log('📊 Extracting data...');

        let videoData;
        try {
          videoData = await Promise.race([
            page.evaluate(() => {
              // Extraction code
              const getText = (selectors) => {
                for (const selector of selectors) {
                  try {
                    const el = document.querySelector(selector);
                    if (el && el.textContent && el.textContent.trim()) {
                      return el.textContent.trim();
                    }
                  } catch (e) {}
                }
                return '0';
              };

              const stats = {
                likes: getText([
                  '[data-e2e="browse-like-icon"] + span',
                  '[data-e2e="video-like-count"]',
                  'strong[data-e2e="like-count"]',
                  '.like-count'
                ]),
                comments: getText([
                  '[data-e2e="browse-comment-icon"] + span',
                  '[data-e2e="video-comment-count"]',
                  'strong[data-e2e="comment-count"]',
                  '.comment-count'
                ]),
                shares: getText([
                  '[data-e2e="browse-share-icon"] + span',
                  '[data-e2e="video-share-count"]',
                  'strong[data-e2e="share-count"]',
                  '.share-count'
                ])
              };

              const description = getText([
                '[data-e2e="browse-video-desc"]',
                '.video-desc',
                'h1',
                'h2'
              ]);

              let author = { username: '', profileUrl: '' };
              const authorSelectors = [
                '[data-e2e="browse-video-username"] a',
                'h3 a',
                '.username',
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
                } catch (e) {}
              }

              const music = getText([
                '[data-e2e="browse-music"]',
                '.music-name',
                '[class*="music"]'
              ]);

              let videoUrl = '';
              try {
                const videoEl = document.querySelector('video');
                if (videoEl) {
                  videoUrl = videoEl.src || '';
                }
              } catch (e) {}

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
              setTimeout(() => reject(new Error('Evaluate timeout')), 45000)
            )
          ]);

          console.log('✅ Data extracted successfully');
          return videoData;

        } catch (evalError) {
          throw new Error(`Evaluation failed: ${evalError.message}`);
        }

      } catch (error) {
        lastError = error;
        console.error(`❌ Attempt ${attempt} failed: ${error.message}`);

        if (attempt < maxAttempts) {
          const waitTime = attempt * 4000; // 4s, 8s, 12s, 16s
          console.log(`⏳ Waiting ${waitTime/1000}s before retry...`);
          await delay(waitTime);

          // Reset page state
          try {
            await page.goto('about:blank', { timeout: 10000 });
            await delay(2000);
          } catch (e) {
            console.log('Could not reset page state');
          }
        }
      }
    }

    throw new Error(`Failed after ${maxAttempts} attempts: ${lastError?.message}`);
  }

  async close() {
    // Close all browsers in pool
    for (const browser of this.browserPool) {
      try {
        await browser.close();
      } catch (e) {
        console.log('Error closing browser:', e.message);
      }
    }
    this.browserPool = [];
  }
}
