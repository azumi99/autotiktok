import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { createRequire } from 'module';
import axios from 'axios';
import { RobustScraper } from './src/robustScraper.js';
import { SimpleScraper } from './src/simpleScraper.js';
import { UserScraper } from './src/userScraper.js';
import { DouyinScraper } from './src/douyinScraper.js';
import { DouyinUserScraper } from './src/douyinUserScraper.js';
import { saveJSON, ensureDir } from './src/helpers.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const PORT = process.env.PORT || 3000;

// Import form-data using createRequire for CommonJS module
const require = createRequire(import.meta.url);
const FormData = require('form-data');

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));
app.use('/downloads', express.static('downloads')); // Serve downloaded videos
app.set('view engine', 'ejs');
app.set('views', join(__dirname, 'views'));

// Routes
app.get('/', (req, res) => {
  res.render('index', {
    title: 'TikTok Scraper - Web UI'
  });
});

// API: Scrape User
app.post('/api/scrape/user', async (req, res) => {
  const { username, maxVideos = 10 } = req.body;

  if (!username) {
    return res.status(400).json({ error: 'Username is required' });
  }

  const jobId = Date.now().toString();
  const socketId = req.body.socketId;

  try {
    // Emit start event
    if (socketId) {
      io.to(socketId).emit('scraping:start', {
        jobId,
        username,
        maxVideos,
        total: maxVideos
      });
    }

    let result;
    let useAPI = false;

    // Try Robust Puppeteer first, fallback to UserScraper (HTTP-based)
    try {
      console.log('🔄 Attempting Robust Puppeteer scraper...');
      const scraper = new RobustScraper();

      // Try to initialize with retries
      let initSuccess = false;
      let lastInitError = null;

      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          await scraper.init();
          initSuccess = true;
          console.log(`✅ Puppeteer initialized successfully on attempt ${attempt}`);
          break;
        } catch (initError) {
          lastInitError = initError;
          console.log(`⚠️  Puppeteer init attempt ${attempt} failed: ${initError.message}`);

          if (attempt < 2) {
            console.log(`🔄 Retrying in 2 seconds...`);
            await new Promise(resolve => setTimeout(resolve, 2000));
          }
        }
      }

      if (!initSuccess) {
        throw lastInitError || new Error('Failed to initialize Puppeteer');
      }

      result = await scraper.scrapeUser(username, {
        maxVideos,
        scrollCount: 10
      });

      // Emit progress for each video
      if (socketId && result.videos) {
        for (let i = 0; i < result.videos.length; i++) {
          io.to(socketId).emit('scraping:progress', {
            jobId,
            current: i + 1,
            total: result.videos.length,
            video: result.videos[i]
          });
        }
      }

      // Close scraper
      try {
        await scraper.close();
      } catch (closeError) {
        console.log('Warning: Could not close scraper gracefully:', closeError.message);
      }

      console.log('✅ Robust Puppeteer scraper successful');

    } catch (puppeteerError) {
      console.log(`❌ Puppeteer failed: ${puppeteerError.message}`);
      console.log('🔄 Falling back to UserScraper (HTTP-based)...');

      // Provide helpful message via socket
      if (socketId) {
        io.to(socketId).emit('scraping:progress', {
          jobId,
          current: 0,
          total: maxVideos,
          message: 'Puppeteer unavailable, using HTTP-based scraper (limited functionality)...'
        });
      }

      // Fallback to UserScraper (HTTP-based, no browser required)
      try {
        const userScraper = new UserScraper();
        result = await userScraper.scrapeUser(username, {
          maxVideos
        });

        // Emit progress for each video
        if (socketId && result.videos) {
          for (let i = 0; i < result.videos.length; i++) {
            io.to(socketId).emit('scraping:progress', {
              jobId,
              current: i + 1,
              total: result.videos.length,
              video: result.videos[i]
            });
          }
        }

        console.log('✅ UserScraper (HTTP-based) successful');

      } catch (userScraperError) {
        console.log(`❌ UserScraper also failed: ${userScraperError.message}`);

        // Provide helpful error message
        let errorMsg = 'User scraping failed. ';

        if (puppeteerError.message.includes('socket') ||
            puppeteerError.message.includes('ECONNRESET')) {
          errorMsg += 'Connection error. Please try again in a moment.';
        } else {
          errorMsg += userScraperError.message;
        }

        throw new Error(errorMsg);
      }
    }

    // Save result
    const outputDir = join(__dirname, 'output');
    await ensureDir(outputDir);
    const filename = join(outputDir, `${username}_${jobId}.json`);
    await saveJSON(result, filename);

    // Emit completion
    if (socketId) {
      io.to(socketId).emit('scraping:complete', {
        jobId,
        result,
        filename
      });
    }

    res.json({
      success: true,
      jobId,
      result,
      filename,
      method: useAPI ? 'simple-http' : 'robust-puppeteer'
    });

  } catch (error) {
    console.error('Error scraping user:', error);

    if (socketId) {
      io.to(socketId).emit('scraping:error', {
        jobId,
        error: error.message
      });
    }

    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// API: Scrape Single Video
app.post('/api/scrape/video', async (req, res) => {
  const { videoUrl } = req.body;

  if (!videoUrl) {
    return res.status(400).json({ error: 'Video URL is required' });
  }

  const jobId = Date.now().toString();
  const socketId = req.body.socketId;

  try {
    // Emit start event with proper data
    if (socketId) {
      io.to(socketId).emit('scraping:start', {
        jobId,
        videoUrl,
        current: 0,
        total: 1,
        username: 'Video',
        maxVideos: 1
      });
    }

    let result = null;
    let useAPI = false;

    // Emit progress for starting
    if (socketId) {
      io.to(socketId).emit('scraping:progress', {
        jobId,
        current: 0,
        total: 1,
        message: 'Memulai scraping video...'
      });
    }

    // Try Robust Puppeteer first, fallback to Simple HTTP
    try {
      console.log('🔄 Attempting Robust Puppeteer scraper...');
      const scraper = new RobustScraper();
      await scraper.init();

      result = await scraper.scrapeVideoByUrl(videoUrl);

      // Emit progress for completion
      if (socketId) {
        io.to(socketId).emit('scraping:progress', {
          jobId,
          current: 1,
          total: 1,
          message: 'Scraping selesai',
          video: result
        });
      }

      // Close scraper
      try {
        await scraper.close();
      } catch (closeError) {
        console.log('Warning: Could not close scraper gracefully:', closeError.message);
      }

      console.log('✅ Robust Puppeteer scraper successful');

    } catch (puppeteerError) {
      console.log(`❌ Puppeteer failed: ${puppeteerError.message}`);

      // Check if it's an initialization/connection error
      if (puppeteerError.message.includes('socket') ||
          puppeteerError.message.includes('initialize') ||
          puppeteerError.message.includes('ECONNRESET')) {

        console.log('🔄 Falling back to Simple HTTP scraper...');
        useAPI = true;

        if (socketId) {
          io.to(socketId).emit('scraping:progress', {
            jobId,
            current: 0,
            total: 1,
            message: 'Puppeteer unavailable, using Simple HTTP scraper...'
          });
        }

        const simpleScraper = new SimpleScraper();
        result = await simpleScraper.scrapeVideoByUrl(videoUrl);

        // Emit progress for completion
        if (socketId) {
          io.to(socketId).emit('scraping:progress', {
            jobId,
            current: 1,
            total: 1,
            message: 'Scraping selesai',
            video: result
          });
        }

        console.log('✅ Simple HTTP scraper successful');

      } else {
        // Re-throw if it's not a connection error
        throw puppeteerError;
      }
    }

    // Save result
    const outputDir = join(__dirname, 'output');
    await ensureDir(outputDir);
    const filename = join(outputDir, `video_${jobId}.json`);
    await saveJSON(result, filename);

    if (socketId) {
      io.to(socketId).emit('scraping:complete', {
        jobId,
        result,
        filename
      });
    }

    res.json({
      success: true,
      jobId,
      result,
      filename,
      method: useAPI ? 'simple-http' : 'robust-puppeteer'
    });

  } catch (error) {
    console.error('Error scraping video:', error);

    if (socketId) {
      io.to(socketId).emit('scraping:error', {
        jobId,
        error: error.message
      });
    }

    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// API: Get Results
app.get('/api/results', async (req, res) => {
  try {
    const fs = await import('fs/promises');
    const outputDir = join(__dirname, 'output');

    const files = await fs.readdir(outputDir);
    const jsonFiles = files.filter(f => f.endsWith('.json'));

    const results = await Promise.all(
      jsonFiles.map(async (file) => {
        const filePath = join(outputDir, file);
        const content = await fs.readFile(filePath, 'utf-8');
        const data = JSON.parse(content);

        // Extract timestamp from filename (format: username_1234567890.json or video_1234567890.json)
        const timestampMatch = file.match(/_(\d{13})\.json$/);
        const createdAt = timestampMatch ? new Date(parseInt(timestampMatch[1])).toISOString() : new Date().toISOString();

        // For video results, include download info
        if (file.startsWith('video_')) {
          return {
            filename: file,
            createdAt,
            type: 'video',
            data: {
              ...data,
              videoUrl: data.downloaded ? `/downloads/${data.downloadFilename}` : null,
              downloaded: data.downloaded,
              downloadFilename: data.downloadFilename
            }
          };
        } else {
          // For user results, check if videos have downloads
          const videosWithDownloads = data.videos ? data.videos.filter(v => v.downloaded) : [];
          return {
            filename: file,
            createdAt,
            type: 'user',
            data: {
              username: data.username,
              totalVideosScraped: data.totalVideosScraped,
              scrapedAt: data.scrapedAt,
              downloadedVideosCount: videosWithDownloads.length,
              videos: data.videos ? data.videos.map(v => ({
                ...v,
                videoUrl: v.downloaded ? `/downloads/${v.downloadFilename}` : null
              })) : []
            }
          };
        }
      })
    );

    res.json(results.reverse());
  } catch (error) {
    res.json([]);
  }
});

// API: Get Single Result
app.get('/api/results/:filename', async (req, res) => {
  try {
    const fs = await import('fs/promises');
    const filePath = join(__dirname, 'output', req.params.filename);

    const content = await fs.readFile(filePath, 'utf-8');
    const data = JSON.parse(content);

    res.json(data);
  } catch (error) {
    res.status(404).json({ error: 'File not found' });
  }
});

// API: Delete Video
app.delete('/api/videos/:filename', async (req, res) => {
  try {
    const fs = await import('fs/promises');
    const filename = req.params.filename;
    const videoPath = join(__dirname, 'downloads', filename);

    // Check if file exists
    try {
      await fs.access(videoPath);
    } catch {
      return res.status(404).json({ error: 'Video file not found' });
    }

    // Delete video file
    await fs.unlink(videoPath);
    console.log(`✅ Video file deleted: ${filename}`);

    // Find and update/delete JSON files
    const outputDir = join(__dirname, 'output');
    const files = await fs.readdir(outputDir);
    const jsonFiles = files.filter(f => f.endsWith('.json'));

    const jsonFilesToDelete = [];

    for (const file of jsonFiles) {
      const filePath = join(outputDir, file);
      const content = await fs.readFile(filePath, 'utf-8');
      const data = JSON.parse(content);

      let updated = false;
      let shouldDeleteJson = false;

      // Check if this is a single video result
      if (data.downloadFilename === filename) {
        // For single video results, delete the entire JSON file
        shouldDeleteJson = true;
      }

      // Check if this is a user result with videos
      if (data.videos && Array.isArray(data.videos)) {
        // For user results, update the specific video
        data.videos.forEach(video => {
          if (video.downloadFilename === filename) {
            video.downloaded = false;
            video.downloadError = 'Video deleted by user';
            delete video.downloadPath;
            delete video.downloadFilename;
            updated = true;
          }
        });

        // Check if all videos in this user scrape are not downloaded
        const anyDownloaded = data.videos.some(v => v.downloaded);
        if (!anyDownloaded) {
          // If no videos are downloaded, delete the entire JSON file
          shouldDeleteJson = true;
        }
      }

      // Either update or delete the JSON file
      if (shouldDeleteJson) {
        jsonFilesToDelete.push(filePath);
      } else if (updated) {
        await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
        console.log(`✅ JSON file updated: ${file}`);
      }
    }

    // Delete JSON files that should be removed
    for (const jsonPath of jsonFilesToDelete) {
      await fs.unlink(jsonPath);
      console.log(`✅ JSON file deleted: ${jsonPath.split('/').pop()}`);
    }

    res.json({
      success: true,
      message: 'Video and related JSON files deleted successfully',
      deletedJsonFiles: jsonFilesToDelete.length
    });
  } catch (error) {
    console.error('Error deleting video:', error);
    res.status(500).json({ error: error.message });
  }
});

// API: Scrape Douyin Single Video
app.post('/api/scrape/douyin/video', async (req, res) => {
  const { videoUrl } = req.body;

  if (!videoUrl) {
    return res.status(400).json({ error: 'Video URL is required' });
  }

  const jobId = Date.now().toString();
  const socketId = req.body.socketId;

  try {
    // Emit start event
    if (socketId) {
      io.to(socketId).emit('scraping:start', {
        jobId,
        videoUrl,
        current: 0,
        total: 1,
        username: 'Douyin Video',
        maxVideos: 1
      });
    }

    // Emit progress for starting
    if (socketId) {
      io.to(socketId).emit('scraping:progress', {
        jobId,
        current: 0,
        total: 1,
        message: 'Memulai scraping Douyin video...'
      });
    }

    console.log('🔄 Scraping Douyin video...');

    const douyinScraper = new DouyinScraper();
    const result = await douyinScraper.scrapeVideoByUrl(videoUrl);

    // Emit progress for completion
    if (socketId) {
      io.to(socketId).emit('scraping:progress', {
        jobId,
        current: 1,
        total: 1,
        message: 'Scraping selesai',
        video: result
      });
    }

    // Save result
    const outputDir = join(__dirname, 'output');
    await ensureDir(outputDir);
    const filename = join(outputDir, `douyin_video_${jobId}.json`);
    await saveJSON(result, filename);

    if (socketId) {
      io.to(socketId).emit('scraping:complete', {
        jobId,
        result,
        filename
      });
    }

    res.json({
      success: true,
      jobId,
      result,
      filename,
      method: 'douyin-http'
    });

  } catch (error) {
    console.error('Error scraping Douyin video:', error);

    if (socketId) {
      io.to(socketId).emit('scraping:error', {
        jobId,
        error: error.message
      });
    }

    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// API: Scrape Douyin User
app.post('/api/scrape/douyin/user', async (req, res) => {
  const { username, maxVideos = 10 } = req.body;

  if (!username) {
    return res.status(400).json({ error: 'Username is required' });
  }

  const jobId = Date.now().toString();
  const socketId = req.body.socketId;

  try {
    // Emit start event
    if (socketId) {
      io.to(socketId).emit('scraping:start', {
        jobId,
        username,
        maxVideos,
        total: maxVideos
      });
    }

    console.log('🔄 Scraping Douyin user...');

    const douyinUserScraper = new DouyinUserScraper();
    const result = await douyinUserScraper.scrapeUser(username, {
      maxVideos
    });

    // Emit progress for each video
    if (socketId && result.videos) {
      for (let i = 0; i < result.videos.length; i++) {
        io.to(socketId).emit('scraping:progress', {
          jobId,
          current: i + 1,
          total: result.videos.length,
          video: result.videos[i]
        });
      }
    }

    // Save result
    const outputDir = join(__dirname, 'output');
    await ensureDir(outputDir);
    const filename = join(outputDir, `douyin_${username}_${jobId}.json`);
    await saveJSON(result, filename);

    // Emit completion
    if (socketId) {
      io.to(socketId).emit('scraping:complete', {
        jobId,
        result,
        filename
      });
    }

    res.json({
      success: true,
      jobId,
      result,
      filename,
      method: 'douyin-http'
    });

  } catch (error) {
    console.error('Error scraping Douyin user:', error);

    if (socketId) {
      io.to(socketId).emit('scraping:error', {
        jobId,
        error: error.message
      });
    }

    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// API: Get Facebook Pages
app.get('/api/facebook/pages', async (req, res) => {
  try {
    const accessToken = process.env.FACEBOOK_ACCESS_TOKEN;

    if (!accessToken) {
      return res.status(400).json({ error: 'Facebook access token not configured' });
    }

    const response = await fetch(
      `https://graph.facebook.com/v24.0/me/accounts?access_token=${accessToken}`
    );

    const data = await response.json();

    if (data.error) {
      return res.status(500).json({ error: data.error.message });
    }

    res.json(data);
  } catch (error) {
    console.error('Error fetching Facebook pages:', error);
    res.status(500).json({ error: error.message });
  }
});

// API: Post Video to Facebook Page
app.post('/api/facebook/post-video', async (req, res) => {
  const { pageId, pageAccessToken, videoPath, caption } = req.body;

  console.log('📥 Received request:', {
    pageId,
    pageAccessToken: pageAccessToken ? `${pageAccessToken.substring(0, 20)}...` : 'MISSING',
    videoPath,
    caption
  });

  if (!pageId || !pageAccessToken || !videoPath) {
    console.error('❌ Missing required fields:', {
      hasPageId: !!pageId,
      hasPageAccessToken: !!pageAccessToken,
      hasVideoPath: !!videoPath
    });
    return res.status(400).json({
      error: 'pageId, pageAccessToken, and videoPath are required'
    });
  }

  try {
    const fs = await import('fs');
    const { createReadStream, statSync } = fs;

    // Check if video file exists and get size
    if (!fs.existsSync(videoPath)) {
      console.error('❌ Video file not found:', videoPath);
      return res.status(404).json({ error: 'Video file not found' });
    }

    // Get file size
    const stats = statSync(videoPath);
    const fileSizeInMB = stats.size / (1024 * 1024);
    console.log(`📹 Video size: ${fileSizeInMB.toFixed(2)} MB`);

    // Check file size (Facebook max is 4GB, but we'll warn for large files)
    if (fileSizeInMB > 500) {
      console.warn(`⚠️ Large video file (${fileSizeInMB.toFixed(2)} MB), upload may take time`);
    }

    // Create form data using form-data package
    const form = new FormData();
    form.append('access_token', pageAccessToken); // ← Add access token as form field!
    form.append('source', createReadStream(videoPath), {
      filename: videoPath.split('/').pop(),
      contentType: 'video/mp4'
    });
    form.append('description', caption || 'Video from TikTok');

    console.log(`📤 Posting video to Facebook page ${pageId}...`);
    console.log(`📁 Video path: ${videoPath}`);
    console.log(`🔑 Access token length: ${pageAccessToken.length}`);
    console.log(`🔑 Access token preview: ${pageAccessToken.substring(0, 30)}...`);

    // Use axios instead of fetch for better FormData handling
    const formHeaders = form.getHeaders();

    console.log('📋 Using axios for upload...');
    console.log('📋 Form headers:', formHeaders);

    try {
      const response = await axios.post(
        `https://graph.facebook.com/v24.0/${pageId}/videos`,
        form,
        {
          headers: formHeaders,
          maxBodyLength: Infinity,
          maxContentLength: Infinity,
          timeout: 10 * 60 * 1000 // 10 minutes
        }
      );

      const result = response.data;

      if (result.error) {
        console.error('❌ Facebook API error:', result.error);
        return res.status(500).json({ error: result.error.message });
      }

      console.log('✅ Video posted to Facebook:', result.id);

      res.json({
        success: true,
        postId: result.id,
        message: 'Video berhasil di-post ke Facebook!'
      });
    } catch (axiosError) {
      // Handle axios errors
      if (axiosError.code === 'ECONNABORTED') {
        console.error('❌ Upload timeout after 10 minutes');
        return res.status(504).json({
          error: 'Upload timeout. Video terlalu besar atau koneksi terlalu lambat. Coba video yang lebih kecil atau perbaiki koneksi internet.'
        });
      }

      if (axiosError.response) {
        // Facebook API returned error
        console.error('❌ Facebook API error:', axiosError.response.data);
        return res.status(axiosError.response.status).json({
          error: axiosError.response.data.error?.message || axiosError.response.data.error || 'Upload failed'
        });
      }

      console.error('❌ Upload error:', axiosError.message);
      return res.status(500).json({ error: axiosError.message });
    }

  } catch (error) {
    console.error('❌ Error posting to Facebook:', error);
    res.status(500).json({ error: error.message });
  }
});

// API: Generate AI Caption using Groq
app.post('/api/generate-caption', async (req, res) => {
  const { videoDescription, videoUsername } = req.body;

  if (!videoDescription) {
    return res.status(400).json({
      error: 'videoDescription is required'
    });
  }

  try {
    const groqApiKey = process.env.GROQ_API_KEY;
    const groqApiUrl = process.env.GROQ_API_URL || 'https://api.groq.com/openai/v1';
    const groqModel = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';

    // Debug logging
    console.log('🔑 API Key being used:', groqApiKey ? groqApiKey.substring(0, 15) + '...' : 'undefined');
    console.log('🌐 API URL:', groqApiUrl);
    console.log('🤖 Model:', groqModel);

    if (!groqApiKey) {
      return res.status(400).json({
        error: 'Groq API key not configured'
      });
    }

    console.log('🤖 Generating AI caption with Groq...');
    console.log(`📝 Input description: ${videoDescription.substring(0, 50)}...`);

    // Create prompt for caption generation
    const prompt = `You are a social media expert. Your task is to REWRITE the original TikTok caption to make it perfect for FACEBOOK REELS.

${videoUsername ? `Video from TikTok user: @${videoUsername}` : ''}

ORIGINAL CAPTION (from TikTok):
"${videoDescription}"

Your task: REWRITE this caption to make it viral-worthy for Facebook Reels!

Facebook Reels caption requirements:
- Keep the CORE MESSAGE from original caption but make it REELS-friendly
- SHORT & PUNCHY (under 130 characters preferred)
- HIGH ENERGY & EXCITING tone (Reels viewers expect excitement!)
- Add 2-3 relevant emojis (if original doesn't have enough)
- Include 3-5 trending Reels hashtags (replace generic tags with Reels-specific ones)
- Add call-to-action (Watch until end! Share! Duets!) if appropriate
- Language: ENGLISH ONLY (translate if original is not English)
- Make it viral-worthy & shareable
- Focus on ENTERTAINMENT value

Important Instructions:
- PRESERVE the main content/message from original caption
- ENHANCE it with Reels-style energy and excitement
- REMOVE generic hashtags like #fyp #foryoupage #xyzbca
- ADD trending Reels hashtags: #ReelsViral #FacebookReels #MustWatch #Share #Viral
- Make it feel URGENT and EXCITING

Reels hashtags to include:
#ReelsViral #FacebookReels #MustWatch #Share #Viral #FYP #Reels #Trending

Tone: High energy, exciting, FOMO-inducing

Generate ONLY the rewritten caption text, no explanation.`;

    const response = await axios.post(
      `${groqApiUrl}/chat/completions`,
      {
        model: groqModel,
        messages: [
          {
            role: 'system',
            content: 'You are an expert social media caption writer specializing in FACEBOOK REELS content. You write high-energy, exciting, and viral-worthy captions for short-form vertical videos (Reels). Your captions are designed to maximize engagement, shares, and viral potential on Facebook Reels. ALWAYS write in English, keep it short & punchy (under 130 characters), use exciting language, and include trending Reels hashtags. Focus on entertainment value and make viewers feel they MUST watch this!'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 200
      },
      {
        headers: {
          'Authorization': `Bearer ${groqApiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 30000 // 30 seconds
      }
    );

    const aiCaption = response.data.choices[0].message.content.trim();

    console.log('✅ AI caption generated successfully');
    console.log(`📝 Generated caption: ${aiCaption.substring(0, 50)}...`);

    res.json({
      success: true,
      caption: aiCaption,
      model: groqModel
    });

  } catch (error) {
    console.error('❌ Error generating caption:', error.message);

    if (error.response) {
      console.error('Groq API error:', error.response.data);
      return res.status(error.response.status || 500).json({
        error: error.response.data.error?.message || 'Failed to generate caption'
      });
    }

    res.status(500).json({
      error: error.message || 'Failed to generate caption'
    });
  }
});

// Socket.IO connection
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Start server
httpServer.listen(PORT, () => {
  console.log(`\n╔════════════════════════════════════════════════╗`);
  console.log(`║   🚀 TikTok Scraper Web Server Started      ║`);
  console.log(`╚════════════════════════════════════════════════╝`);
  console.log(`\n📡 Server running on: http://localhost:${PORT}`);
  console.log(`📱 Open URL above in your browser\n`);
});

export { app, httpServer };
