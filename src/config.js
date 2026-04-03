import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const config = {
  headless: process.env.HEADLESS !== 'false',
  pageTimeout: parseInt(process.env.PAGE_TIMEOUT) || 30000,
  downloadVideos: process.env.DOWNLOAD_VIDEOS === 'true',
  downloadDir: process.env.DOWNLOAD_DIR || path.join(process.cwd(), 'downloads'),
  delayBetweenRequests: parseInt(process.env.DELAY_BETWEEN_REQUESTS) || 1000,
  userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  generateSubtitles: process.env.GENERATE_SUBTITLES === 'true',
  subtitleLanguages: process.env.SUBTITLE_LANGUAGES ? process.env.SUBTITLE_LANGUAGES.split(',') : ['id', 'en'],
  embedSubtitles: process.env.EMBED_SUBTITLES === 'true'
};
