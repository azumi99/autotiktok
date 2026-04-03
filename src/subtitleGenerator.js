import { spawn } from 'child_process';
import { writeFile, readFile } from 'fs/promises';
import { existsSync } from 'fs';
import { join } from 'path';

export class SubtitleGenerator {
  constructor() {
    this.tempDir = './temp';
  }

  /**
   * Generate subtitles for a video file
   * @param {string} videoPath - Path to the video file
   * @param {string} outputDir - Directory to save subtitle files
   * @param {string} baseFilename - Base filename for subtitles
   * @returns {Promise<Object>} - Object containing subtitle file paths
   */
  async generateSubtitles(videoPath, outputDir, baseFilename) {
    try {
      console.log('📝 Starting subtitle generation...');

      // Check if whisper is installed
      const whisperAvailable = await this.checkWhisperAvailable();

      if (!whisperAvailable) {
        console.log('⚠️  Whisper not available, skipping subtitle generation');
        return {
          success: false,
          reason: 'whisper_not_installed'
        };
      }

      // Extract audio from video
      const audioPath = await this.extractAudio(videoPath);

      // Transcribe using Whisper (Chinese is likely the original language)
      const originalText = await this.transcribeAudio(audioPath);

      // Generate subtitles in different languages
      const srtOriginal = this.generateSRT(originalText, 'zh');
      const srtIndonesian = await this.translateAndGenerateSRT(originalText, 'id', 'Indonesian');
      const srtEnglish = await this.translateAndGenerateSRT(originalText, 'en', 'English');

      // Save SRT files
      const originalPath = join(outputDir, `${baseFilename}_zh.srt`);
      const indonesianPath = join(outputDir, `${baseFilename}_id.srt`);
      const englishPath = join(outputDir, `${baseFilename}_en.srt`);

      await writeFile(originalPath, srtOriginal, 'utf-8');
      await writeFile(indonesianPath, srtIndonesian, 'utf-8');
      await writeFile(englishPath, srtEnglish, 'utf-8');

      console.log('✅ Subtitle generation complete!');
      console.log(`   - Chinese: ${originalPath}`);
      console.log(`   - Indonesian: ${indonesianPath}`);
      console.log(`   - English: ${englishPath}`);

      return {
        success: true,
        subtitles: {
          chinese: originalPath,
          indonesian: indonesianPath,
          english: englishPath
        },
        formats: ['srt']
      };

    } catch (error) {
      console.error('❌ Subtitle generation failed:', error.message);
      return {
        success: false,
        reason: error.message
      };
    }
  }

  /**
   * Check if whisper is installed
   */
  async checkWhisperAvailable() {
    return new Promise((resolve) => {
      const whisper = spawn('whisper', ['--help'], { stdio: 'pipe' });
      whisper.on('error', () => resolve(false));
      whisper.on('close', (code) => resolve(code === 0));
    });
  }

  /**
   * Extract audio from video using ffmpeg
   */
  async extractAudio(videoPath) {
    return new Promise((resolve, reject) => {
      const audioPath = videoPath.replace('.mp4', '_audio.wav');

      console.log('🎵 Extracting audio from video...');
      const ffmpeg = spawn('ffmpeg', [
        '-i', videoPath,
        '-vn',
        '-acodec', 'pcm_s16le',
        '-ar', '16000',
        '-ac', '1',
        '-y',
        audioPath
      ]);

      ffmpeg.stderr.on('data', (data) => {
        // Suppress ffmpeg logs
      });

      ffmpeg.on('close', (code) => {
        if (code === 0) {
          console.log('✅ Audio extracted');
          resolve(audioPath);
        } else {
          reject(new Error('Failed to extract audio'));
        }
      });

      ffmpeg.on('error', reject);
    });
  }

  /**
   * Transcribe audio using Whisper
   */
  async transcribeAudio(audioPath) {
    return new Promise((resolve, reject) => {
      console.log('🎤 Transcribing audio with Whisper...');

      const whisper = spawn('whisper', [
        audioPath,
        '--model', 'base',
        '--language', 'Chinese', // Douyin videos are likely in Chinese
        '--output_format', 'json',
        '--output_dir', this.tempDir
      ]);

      let output = '';
      let errorOutput = '';

      whisper.stdout.on('data', (data) => {
        output += data.toString();
      });

      whisper.stderr.on('data', (data) => {
        const text = data.toString();
        errorOutput += text;
        console.log(`  Whisper: ${text.trim()}`);
      });

      whisper.on('close', async (code) => {
        if (code === 0) {
          try {
            // Read the JSON output file
            const jsonPath = audioPath.replace('.wav', '.json');
            const jsonData = JSON.parse(await readFile(jsonPath, 'utf-8'));

            console.log('✅ Transcription complete');
            resolve(jsonData.segments || []);
          } catch (e) {
            reject(new Error('Failed to parse whisper output'));
          }
        } else {
          reject(new Error(`Whisper failed: ${errorOutput}`));
        }
      });

      whisper.on('error', reject);
    });
  }

  /**
   * Translate text and generate SRT
   */
  async translateAndGenerateSRT(segments, targetLang, langName) {
    console.log(`🌐 Translating to ${langName}...`);

    // For now, we'll use a simple translation method
    // In production, you'd want to use a proper translation API
    const translatedSegments = await this.translateSegments(segments, targetLang);

    return this.generateSRT(translatedSegments, targetLang);
  }

  /**
   * Translate segments (using simple translation or API)
   */
  async translateSegments(segments, targetLang) {
    // For demo purposes, we'll just return the original segments
    // In production, integrate with translation API like:
    // - Google Translate API
    // - DeepL API
    // - OpenAI API

    // Simple placeholder translation
    return segments.map(segment => ({
      ...segment,
      text: targetLang === 'id' ? `[ID] ${segment.text}` : `[EN] ${segment.text}`
    }));
  }

  /**
   * Generate SRT format from segments
   */
  generateSRT(segments, language) {
    let srtContent = '';
    let counter = 1;

    for (const segment of segments) {
      const startTime = this.formatTimestamp(segment.start);
      const endTime = this.formatTimestamp(segment.end);
      const text = segment.text || '';

      srtContent += `${counter}\n`;
      srtContent += `${startTime} --> ${endTime}\n`;
      srtContent += `${text}\n\n`;

      counter++;
    }

    return srtContent;
  }

  /**
   * Format timestamp to SRT format (00:00:00,000)
   */
  formatTimestamp(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 1000);

    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
  }

  /**
   * Embed subtitle to video using ffmpeg
   */
  async embedSubtitleToVideo(videoPath, subtitlePath, outputPath) {
    return new Promise((resolve, reject) => {
      console.log('🎬 Embedding subtitle to video...');

      const ffmpeg = spawn('ffmpeg', [
        '-i', videoPath,
        '-vf', `subtitles=${subtitlePath}:force_style='Fontname=Arial,FontSize=20,PrimaryColour=&Hffffff&'`,
        '-c:a', 'copy',
        '-y',
        outputPath
      ]);

      ffmpeg.stderr.on('data', (data) => {
        console.log(`  FFmpeg: ${data.toString().trim()}`);
      });

      ffmpeg.on('close', (code) => {
        if (code === 0) {
          console.log('✅ Subtitle embedded successfully');
          resolve(outputPath);
        } else {
          reject(new Error('Failed to embed subtitle'));
        }
      });

      ffmpeg.on('error', reject);
    });
  }
}
