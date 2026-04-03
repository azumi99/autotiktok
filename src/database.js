import sqlite3 from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

class Database {
  constructor(dbPath = './data/automation.db') {
    // Ensure data directory exists
    const dataDir = dirname(dbPath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    this.db = new sqlite3(dbPath);
    this.db.pragma('journal_mode = WAL');
    this.initTables();
  }

  initTables() {
    // Facebook Pages configuration
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS facebook_pages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        page_id TEXT UNIQUE NOT NULL,
        page_name TEXT NOT NULL,
        page_access_token TEXT NOT NULL,
        is_active INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Niche/Topic configuration
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS niche_config (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE NOT NULL,
        category TEXT NOT NULL,
        target_audience TEXT,
        preferred_hashtags TEXT,
        search_keywords TEXT,
        avoid_topics TEXT,
        language TEXT DEFAULT 'id',
        min_engagement INTEGER DEFAULT 1000,
        is_active INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // TikTok sources (accounts to scrape)
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS tiktok_sources (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        niche_id INTEGER,
        source_type TEXT CHECK(source_type IN ('hashtag', 'keyword', 'account')),
        source_value TEXT NOT NULL,
        priority INTEGER DEFAULT 5,
        is_active INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (niche_id) REFERENCES niche_config(id)
      )
    `);

    // Posting schedules
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS posting_schedules (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        page_id INTEGER,
        niche_id INTEGER,
        schedule_name TEXT,
        posting_times TEXT NOT NULL,
        timezone TEXT DEFAULT 'Asia/Jakarta',
        posts_per_day INTEGER DEFAULT 3,
        is_active INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (page_id) REFERENCES facebook_pages(id),
        FOREIGN KEY (niche_id) REFERENCES niche_config(id)
      )
    `);

    // Content queue
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS content_queue (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        tiktok_video_id TEXT UNIQUE NOT NULL,
        tiktok_url TEXT NOT NULL,
        tiktok_author TEXT,
        description TEXT,
        hashtags TEXT,
        music TEXT,
        stats TEXT,
        duration INTEGER,
        thumbnail_url TEXT,
        niche_id INTEGER,
        niche_score INTEGER,
        engagement_score INTEGER,
        total_score INTEGER,
        status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected', 'posted', 'failed')),
        video_path TEXT,
        discovered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        scheduled_at TIMESTAMP,
        posted_at TIMESTAMP,
        error_message TEXT,
        FOREIGN KEY (niche_id) REFERENCES niche_config(id)
      )
    `);

    // Posted content history
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS posted_content (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        tiktok_video_id TEXT,
        tiktok_url TEXT,
        facebook_page_id TEXT,
        facebook_post_id TEXT UNIQUE,
        facebook_post_url TEXT,
        caption TEXT,
        posted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        performance_data TEXT,
        FOREIGN KEY (tiktok_video_id) REFERENCES content_queue(tiktok_video_id)
      )
    `);

    // Content fingerprints (for duplicate detection)
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS content_fingerprints (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        tiktok_video_id TEXT UNIQUE NOT NULL,
        video_hash TEXT,
        description_hash TEXT,
        thumbnail_hash TEXT,
        checked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        is_duplicate INTEGER DEFAULT 0,
        reference_post_id TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Performance tracking
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS performance_metrics (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        content_id INTEGER,
        facebook_post_id TEXT,
        predicted_score INTEGER,
        actual_views INTEGER DEFAULT 0,
        actual_likes INTEGER DEFAULT 0,
        actual_comments INTEGER DEFAULT 0,
        actual_shares INTEGER DEFAULT 0,
        measured_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (content_id) REFERENCES content_queue(id)
      )
    `);

    // Automation logs
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS automation_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        log_type TEXT CHECK(log_type IN ('info', 'warning', 'error', 'success')),
        action TEXT,
        message TEXT,
        details TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create indexes for better performance
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_content_queue_status ON content_queue(status);
      CREATE INDEX IF NOT EXISTS idx_content_queue_score ON content_queue(total_score DESC);
      CREATE INDEX IF NOT EXISTS idx_content_queue_scheduled ON content_queue(scheduled_at);
      CREATE INDEX IF NOT EXISTS idx_posted_content_facebook ON posted_content(facebook_post_id);
      CREATE INDEX IF NOT EXISTS idx_fingerprints_video ON content_fingerprints(video_hash);
      CREATE INDEX IF NOT EXISTS idx_logs_created ON automation_logs(created_at);
    `);

    console.log('✅ Database tables initialized');
  }

  // Facebook Pages Management
  addFacebookPage(pageData) {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO facebook_pages
      (page_id, page_name, page_access_token, is_active, updated_at)
      VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
    `);
    return stmt.run(pageData.pageId, pageData.pageName, pageData.accessToken, pageData.isActive ? 1 : 0);
  }

  getFacebookPages(activeOnly = true) {
    let query = 'SELECT * FROM facebook_pages';
    if (activeOnly) {
      query += ' WHERE is_active = 1';
    }
    const stmt = this.db.prepare(query);
    return stmt.all();
  }

  getFacebookPage(pageId) {
    const stmt = this.db.prepare('SELECT * FROM facebook_pages WHERE page_id = ?');
    return stmt.get(pageId);
  }

  // Niche Configuration
  addNicheConfig(nicheData) {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO niche_config
      (name, category, target_audience, preferred_hashtags, search_keywords,
       avoid_topics, language, min_engagement, is_active, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `);
    return stmt.run(
      nicheData.name,
      nicheData.category,
      nicheData.targetAudience,
      JSON.stringify(nicheData.preferredHashtags || []),
      JSON.stringify(nicheData.searchKeywords || []),
      JSON.stringify(nicheData.avoidTopics || []),
      nicheData.language || 'id',
      nicheData.minEngagement || 1000,
      nicheData.isActive ? 1 : 0
    );
  }

  getNicheConfigs(activeOnly = true) {
    let query = 'SELECT * FROM niche_config';
    if (activeOnly) {
      query += ' WHERE is_active = 1';
    }
    const stmt = this.db.prepare(query);
    return stmt.all();
  }

  getNicheConfig(nicheId) {
    const stmt = this.db.prepare('SELECT * FROM niche_config WHERE id = ?');
    const niche = stmt.get(nicheId);
    if (niche) {
      niche.preferred_hashtags = JSON.parse(niche.preferred_hashtags || '[]');
      niche.search_keywords = JSON.parse(niche.search_keywords || '[]');
      niche.avoid_topics = JSON.parse(niche.avoid_topics || '[]');
    }
    return niche;
  }

  // TikTok Sources
  addTikTokSource(sourceData) {
    const stmt = this.db.prepare(`
      INSERT INTO tiktok_sources (niche_id, source_type, source_value, priority, is_active)
      VALUES (?, ?, ?, ?, ?)
    `);
    return stmt.run(
      sourceData.nicheId,
      sourceData.sourceType,
      sourceData.sourceValue,
      sourceData.priority || 5,
      sourceData.isActive ? 1 : 0
    );
  }

  getTikTokSources(nicheId) {
    const stmt = this.db.prepare(`
      SELECT * FROM tiktok_sources
      WHERE niche_id = ? AND is_active = 1
      ORDER BY priority DESC
    `);
    return stmt.all(nicheId);
  }

  // Content Queue Management
  addToQueue(contentData) {
    const stmt = this.db.prepare(`
      INSERT OR IGNORE INTO content_queue
      (tiktok_video_id, tiktok_url, tiktok_author, description, hashtags, music,
       stats, duration, thumbnail_url, niche_id, niche_score, engagement_score,
       total_score, video_path, status, scheduled_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(
      contentData.tiktokVideoId,
      contentData.tiktokUrl,
      contentData.tiktokAuthor,
      contentData.description,
      JSON.stringify(contentData.hashtags || []),
      contentData.music,
      JSON.stringify(contentData.stats || {}),
      contentData.duration,
      contentData.thumbnailUrl,
      contentData.nicheId,
      contentData.nicheScore || 0,
      contentData.engagementScore || 0,
      contentData.totalScore || 0,
      contentData.videoPath || null,
      contentData.status || 'pending',
      contentData.scheduledAt || null
    );
  }

  getContentQueue(filters = {}) {
    let query = 'SELECT * FROM content_queue WHERE 1=1';
    const params = [];

    if (filters.status) {
      query += ' AND status = ?';
      params.push(filters.status);
    }

    if (filters.nicheId) {
      query += ' AND niche_id = ?';
      params.push(filters.nicheId);
    }

    if (filters.limit) {
      query += ' LIMIT ?';
      params.push(filters.limit);
    }

    query += ' ORDER BY total_score DESC, discovered_at DESC';

    const stmt = this.db.prepare(query);
    return stmt.all(...params);
  }

  updateContentStatus(contentId, status, additionalData = {}) {
    const updates = ['status = ?', 'updated_at = CURRENT_TIMESTAMP'];
    const params = [status];

    if (additionalData.videoPath !== undefined) {
      updates.push('video_path = ?');
      params.push(additionalData.videoPath);
    }

    if (additionalData.errorMessage !== undefined) {
      updates.push('error_message = ?');
      params.push(additionalData.errorMessage);
    }

    if (additionalData.postedAt !== undefined) {
      updates.push('posted_at = ?');
      params.push(additionalData.postedAt);
    }

    params.push(contentId);

    const stmt = this.db.prepare(`
      UPDATE content_queue
      SET ${updates.join(', ')}
      WHERE id = ?
    `);
    return stmt.run(...params);
  }

  // Posting Schedules
  addSchedule(scheduleData) {
    const stmt = this.db.prepare(`
      INSERT INTO posting_schedules
      (page_id, niche_id, schedule_name, posting_times, posts_per_day, is_active)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(
      scheduleData.pageId,
      scheduleData.nicheId,
      scheduleData.scheduleName,
      JSON.stringify(scheduleData.postingTimes),
      scheduleData.postsPerDay || 3,
      scheduleData.isActive ? 1 : 0
    );
  }

  getSchedules(activeOnly = true) {
    let query = `
      SELECT s.*, p.page_name, n.name as niche_name
      FROM posting_schedules s
      JOIN facebook_pages p ON s.page_id = p.id
      JOIN niche_config n ON s.niche_id = n.id
    `;
    if (activeOnly) {
      query += ' WHERE s.is_active = 1';
    }
    const stmt = this.db.prepare(query);
    return stmt.all();
  }

  // Posted Content
  savePostedContent(postData) {
    const stmt = this.db.prepare(`
      INSERT INTO posted_content
      (tiktok_video_id, tiktok_url, facebook_page_id, facebook_post_id,
       facebook_post_url, caption, performance_data)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(
      postData.tiktokVideoId,
      postData.tiktokUrl,
      postData.facebookPageId,
      postData.facebookPostId,
      postData.facebookPostUrl,
      postData.caption,
      JSON.stringify(postData.performanceData || {})
    );
  }

  isVideoPosted(tiktokVideoId) {
    const stmt = this.db.prepare(`
      SELECT COUNT(*) as count FROM posted_content WHERE tiktok_video_id = ?
    `);
    const result = stmt.get(tiktokVideoId);
    return result.count > 0;
  }

  // Duplicate Detection
  saveContentFingerprint(fingerprintData) {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO content_fingerprints
      (tiktok_video_id, video_hash, description_hash, thumbnail_hash, is_duplicate, reference_post_id)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(
      fingerprintData.tiktokVideoId,
      fingerprintData.videoHash,
      fingerprintData.descriptionHash,
      fingerprintData.thumbnailHash,
      fingerprintData.isDuplicate ? 1 : 0,
      fingerprintData.referencePostId || null
    );
  }

  checkDuplicate(videoHash, descriptionHash) {
    const stmt = this.db.prepare(`
      SELECT * FROM content_fingerprints
      WHERE video_hash = ? OR description_hash = ?
      LIMIT 1
    `);
    return stmt.get(videoHash, descriptionHash);
  }

  // Performance Metrics
  savePerformanceMetric(metricData) {
    const stmt = this.db.prepare(`
      INSERT INTO performance_metrics
      (content_id, facebook_post_id, predicted_score,
       actual_views, actual_likes, actual_comments, actual_shares)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(
      metricData.contentId,
      metricData.facebookPostId,
      metricData.predictedScore,
      metricData.actualViews,
      metricData.actualLikes,
      metricData.actualComments,
      metricData.actualShares
    );
  }

  // Logging
  log(logData) {
    const stmt = this.db.prepare(`
      INSERT INTO automation_logs (log_type, action, message, details)
      VALUES (?, ?, ?, ?)
    `);
    return stmt.run(
      logData.type || 'info',
      logData.action,
      logData.message,
      logData.details ? JSON.stringify(logData.details) : null
    );
  }

  getLogs(limit = 100, logType = null) {
    let query = 'SELECT * FROM automation_logs';
    const params = [];

    if (logType) {
      query += ' WHERE log_type = ?';
      params.push(logType);
    }

    query += ' ORDER BY created_at DESC LIMIT ?';
    params.push(limit);

    const stmt = this.db.prepare(query);
    return stmt.all(...params);
  }

  // Utility methods
  getStats() {
    const stats = {};

    const queueStmt = this.db.prepare(`
      SELECT status, COUNT(*) as count
      FROM content_queue
      GROUP BY status
    `);
    stats.queue = queueStmt.all();

    const postedStmt = this.db.prepare('SELECT COUNT(*) as count FROM posted_content');
    stats.totalPosted = postedStmt.get().count;

    const pagesStmt = this.db.prepare('SELECT COUNT(*) as count FROM facebook_pages WHERE is_active = 1');
    stats.activePages = pagesStmt.get().count;

    const schedulesStmt = this.db.prepare('SELECT COUNT(*) as count FROM posting_schedules WHERE is_active = 1');
    stats.activeSchedules = schedulesStmt.get().count;

    return stats;
  }

  close() {
    this.db.close();
  }
}

export default Database;
