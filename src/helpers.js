import fs from 'fs/promises';
import path from 'path';
import axios from 'axios';
import { createWriteStream } from 'fs';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function ensureDir(dirPath) {
  try {
    await fs.access(dirPath);
  } catch {
    await fs.mkdir(dirPath, { recursive: true });
  }
}

export async function saveJSON(data, filename) {
  await fs.writeFile(filename, JSON.stringify(data, null, 2), 'utf-8');
}

export async function appendToJSON(data, filename) {
  let existingData = [];
  try {
    const content = await fs.readFile(filename, 'utf-8');
    existingData = JSON.parse(content);
  } catch {
    // File doesn't exist or is empty
  }

  if (Array.isArray(existingData)) {
    existingData.push(data);
  } else {
    existingData = [data];
  }

  await fs.writeFile(filename, JSON.stringify(existingData, null, 2), 'utf-8');
}

export function formatNumber(num) {
  if (!num) return '0';
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  } else if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num.toString();
}

export function extractVideoId(url) {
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

export async function downloadVideo(videoUrl, filename, downloadDir = './downloads') {
  try {
    // Ensure download directory exists
    await ensureDir(downloadDir);

    const filepath = path.join(downloadDir, filename);

    console.log(`📥 Downloading video to: ${filepath}`);

    // Try using yt-dlp first (most reliable)
    try {
      console.log('🔄 Attempting download with yt-dlp...');

      return new Promise((resolve, reject) => {
        const yt_dlp = spawn('yt-dlp', [
          '-o', filepath,
          '--no-warnings',
          '--newline',
          videoUrl
        ]);

        let output = '';
        let errorOutput = '';

        yt_dlp.stdout.on('data', (data) => {
          const text = data.toString();
          output += text;
          // Log progress
          if (text.includes('[download]')) {
            console.log(text.trim());
          }
        });

        yt_dlp.stderr.on('data', (data) => {
          const text = data.toString();
          errorOutput += text;
          // Log progress
          if (text.includes('[TikTok]') || text.includes('[download]')) {
            console.log(text.trim());
          }
        });

        yt_dlp.on('close', (code) => {
          if (code === 0) {
            console.log('✅ Downloaded with yt-dlp:', filepath);
            resolve(filepath);
          } else {
            console.log('⚠️  yt-dlp failed with code:', code);
            console.log('Error output:', errorOutput);
            reject(new Error(`yt-dlp failed with exit code ${code}`));
          }
        });

        yt_dlp.on('error', (err) => {
          console.log('⚠️  yt-dlp error:', err.message);
          reject(err);
        });
      });

    } catch (ytdlpError) {
      console.log('⚠️  yt-dlp failed:', ytdlpError.message);
      throw ytdlpError;
    }

  } catch (error) {
    throw new Error(`Failed to download video: ${error.message}`);
  }
}

export function sanitizeFilename(filename) {
  // Remove invalid characters from filename
  return filename
    .replace(/[<>:"/\\|?*]/g, '') // Remove invalid chars
    .replace(/\s+/g, '_')           // Replace spaces with underscores
    .substring(0, 200);             // Limit length
}
