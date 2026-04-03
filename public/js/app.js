// Socket.IO Connection
const socket = io();

// DOM Elements
const mobileMenuBtn = document.getElementById('mobileMenuBtn');
const mainNav = document.getElementById('mainNav');
const navList = mainNav?.querySelector('.nav-list');
const loadingOverlay = document.getElementById('loadingOverlay');

// Navigation
const navBtns = document.querySelectorAll('.nav-btn');
const tabContents = document.querySelectorAll('.tab-content');

// Mode Selection
const modeBtns = document.querySelectorAll('.mode-btn');
const platformBtns = document.querySelectorAll('.platform-btn');
const userForm = document.getElementById('userForm');
const videoForm = document.getElementById('videoForm');

// Forms
const forms = {
  user: userForm,
  video: videoForm
};

// Progress & Results
const progressCard = document.getElementById('progressCard');
const resultsCard = document.getElementById('resultsCard');
const progressFill = document.getElementById('progressFill');
const progressPercentage = document.getElementById('progressPercentage');
const progressStatus = document.getElementById('progressStatus');
const progressDetails = document.getElementById('progressDetails');
const scrapingResults = document.getElementById('scrapingResults');

// History & Details
const historyList = document.getElementById('historyList');
const detailCard = document.getElementById('detailCard');
const detailContent = document.getElementById('detailContent');
const refreshResultsBtn = document.getElementById('refreshResults');
const closeDetailBtn = document.getElementById('closeDetail');
const clearResultsBtn = document.getElementById('clearResults');
const modalOverlay = document.getElementById('modalOverlay');

// State
let currentPlatform = 'tiktok'; // Always TikTok (Douyin hidden)
let currentMode = 'user';
let isScraping = false;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  initializeEventListeners();
  loadHistory();
  hideLoading();
});

// Event Listeners
function initializeEventListeners() {
  // Mobile Menu
  if (mobileMenuBtn && navList) {
    mobileMenuBtn.addEventListener('click', () => {
      navList.classList.toggle('active');
    });
  }

  // Navigation
  navBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      switchTab(tab);
    });
  });

  // Mode Selection
  modeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.mode;
      switchMode(mode);
    });
  });

  // Platform Selection (DISABLED - Douyin hidden)
  // platformBtns.forEach(btn => {
  //   btn.addEventListener('click', () => {
  //     const platform = btn.dataset.platform;
  //     switchPlatform(platform);
  //   });
  // });

  // Form Submissions
  if (userForm) {
    userForm.addEventListener('submit', handleUserSubmit);
  }

  if (videoForm) {
    videoForm.addEventListener('submit', handleVideoSubmit);
  }

  // Results & History
  if (refreshResultsBtn) {
    refreshResultsBtn.addEventListener('click', loadHistory);
  }

  if (closeDetailBtn) {
    closeDetailBtn.addEventListener('click', closeDetail);
  }

  if (modalOverlay) {
    modalOverlay.addEventListener('click', closeDetail);
  }

  if (clearResultsBtn) {
    clearResultsBtn.addEventListener('click', clearResults);
  }

  // Keyboard shortcut to close detail
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && detailCard.style.display === 'block') {
      closeDetail();
    }
  });

  // Facebook button event delegation
  document.addEventListener('click', (e) => {
    const fbBtn = e.target.closest('.facebook-btn');
    if (fbBtn) {
      const filename = fbBtn.getAttribute('data-facebook-post');
      const caption = fbBtn.getAttribute('data-facebook-caption');
      if (filename) {
        console.log('Facebook button clicked! Filename:', filename);
        openFacebookModal(filename, caption ? decodeURIComponent(caption) : '');
        e.preventDefault();
        e.stopPropagation();
      }
    }
  });

  // Close Facebook modal button
  const closeFbModalBtn = document.getElementById('closeFacebookModalBtn');
  if (closeFbModalBtn) {
    closeFbModalBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeFacebookModal();
    });
  }

  // Post to Facebook button
  const postToFbBtn = document.getElementById('postToFacebookBtn');
  if (postToFbBtn) {
    postToFbBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      postToFacebook();
    });
  }

  // Cancel Facebook button
  const cancelFbBtn = document.getElementById('cancelFacebookBtn');
  if (cancelFbBtn) {
    cancelFbBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeFacebookModal();
    });
  }

  // Generate AI Caption button
  const generateAIBtn = document.getElementById('generateAICaptionBtn');
  if (generateAIBtn) {
    generateAIBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      generateAICaption();
    });
  }
}

// Tab Navigation
function switchTab(tabName) {
  // Update nav buttons
  navBtns.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });

  // Update tab contents
  tabContents.forEach(content => {
    content.classList.toggle('active', content.id === `${tabName}Tab`);
  });

  // Load history if results tab
  if (tabName === 'results') {
    loadHistory();
  }

  // Close mobile menu
  if (navList) {
    navList.classList.remove('active');
  }
}

// Mode Selection
function switchMode(mode) {
  currentMode = mode;

  // Update mode buttons
  modeBtns.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mode === mode);
  });

  // Update forms
  Object.entries(forms).forEach(([formMode, form]) => {
    if (form) {
      form.classList.toggle('active', formMode === mode);
    }
  });
}

// Platform Selection
function switchPlatform(platform) {
  currentPlatform = platform;

  // Update platform buttons
  platformBtns.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.platform === platform);
  });

  // Update labels and placeholders
  const tiktokLabels = document.querySelectorAll('.tiktok-label');
  const douyinLabels = document.querySelectorAll('.douyin-label');
  const tiktokInputs = document.querySelectorAll('.tiktok-input');
  const douyinInputs = document.querySelectorAll('.douyin-input');
  const tiktokSmalls = document.querySelectorAll('.tiktok-small');
  const douyinSmalls = document.querySelectorAll('.douyin-small');

  // Toggle visibility based on platform
  if (platform === 'tiktok') {
    tiktokLabels.forEach(el => el.style.display = '');
    douyinLabels.forEach(el => el.style.display = 'none');
    tiktokInputs.forEach(el => el.style.display = '');
    douyinInputs.forEach(el => el.style.display = 'none');
    tiktokSmalls.forEach(el => el.style.display = '');
    douyinSmalls.forEach(el => el.style.display = 'none');
  } else {
    tiktokLabels.forEach(el => el.style.display = 'none');
    douyinLabels.forEach(el => el.style.display = '');
    tiktokInputs.forEach(el => el.style.display = 'none');
    douyinInputs.forEach(el => el.style.display = '');
    tiktokSmalls.forEach(el => el.style.display = 'none');
    douyinSmalls.forEach(el => el.style.display = '');
  }
}

// Form Handlers
async function handleUserSubmit(e) {
  e.preventDefault();

  if (isScraping) {
    showToast('Sedang scraping, tunggu sebentar...', 'warning');
    return;
  }

  const username = document.getElementById('username').value.trim();
  const maxVideos = parseInt(document.getElementById('maxVideos').value) || 10;

  if (!username) {
    showToast('Username harus diisi!', 'error');
    return;
  }

  try {
    isScraping = true;
    showProgress();
    updateProgress(0, `Memulai scraping user @${username}...`);

    // Always use TikTok API (Douyin hidden)
    const response = await fetch('/api/scrape/user', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        username,
        maxVideos,
        socketId: socket.id
      })
    });

    const data = await response.json();

    if (data.success) {
      showResults(data.result);
      showToast('Scraping berhasil!', 'success');
    } else {
      showToast(`Error: ${data.error}`, 'error');
      hideProgress();
    }

  } catch (error) {
    console.error('Error:', error);
    showToast('Terjadi kesalahan saat scraping', 'error');
    hideProgress();
  } finally {
    isScraping = false;
  }
}

async function handleVideoSubmit(e) {
  e.preventDefault();

  if (isScraping) {
    showToast('Sedang scraping, tunggu sebentar...', 'warning');
    return;
  }

  // Always use TikTok video URL input
  const videoUrl = document.getElementById('videoUrl').value.trim();

  if (!videoUrl) {
    showToast('URL video harus diisi!', 'error');
    return;
  }

  try {
    isScraping = true;
    showProgress();
    updateProgress(0, 'Memulai scraping video...');

    // Always use TikTok API (Douyin hidden)
    const response = await fetch('/api/scrape/video', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        videoUrl,
        socketId: socket.id
      })
    });

    const data = await response.json();

    if (data.success) {
      showResults(data.result);
      showToast('Scraping berhasil!', 'success');
    } else {
      showToast(`Error: ${data.error}`, 'error');
      hideProgress();
    }

  } catch (error) {
    console.error('Error:', error);
    showToast('Terjadi kesalahan saat scraping', 'error');
    hideProgress();
  } finally {
    isScraping = false;
  }
}

// Socket Events
socket.on('scraping:start', (data) => {
  showProgress();

  const { current, total, username, videoUrl } = data;

  if (username) {
    // User scraping
    const totalVideos = total || maxVideos || 10;
    updateProgress(
      0,
      `Memulai scraping user @${username}...`
    );
  } else if (videoUrl) {
    // Video scraping
    updateProgress(
      0,
      'Memulai scraping video...'
    );
  } else {
    updateProgress(0, 'Memulai scraping...');
  }
});

socket.on('scraping:progress', (data) => {
  const { current, total, message, video } = data;

  let percentage = 0;
  let statusText = '';

  if (current !== undefined && total !== undefined && total > 0) {
    percentage = Math.round((current / total) * 100);

    if (message) {
      statusText = message;
    } else if (current === 1 && total === 1) {
      statusText = 'Scraping video...';
    } else {
      statusText = `Scraping video ${current} dari ${total}...`;
    }
  } else if (message) {
    statusText = message;
    percentage = 0;
  } else {
    statusText = 'Scraping...';
    percentage = 0;
  }

  updateProgress(percentage, statusText);

  // Add video to results preview
  if (video) {
    addResultPreview(video);
  }
});

socket.on('scraping:complete', (data) => {
  hideProgress();
  showResults(data.result);
  showToast('Scraping selesai!', 'success');
  loadHistory();
});

socket.on('scraping:error', (data) => {
  hideProgress();
  showToast(`Error: ${data.error}`, 'error');
});

// Progress Functions
function showProgress() {
  if (progressCard) {
    progressCard.style.display = 'block';
  }
  if (resultsCard) {
    resultsCard.style.display = 'none';
  }
}

function hideProgress() {
  if (progressCard) {
    progressCard.style.display = 'none';
  }
}

function updateProgress(percentage, status) {
  if (progressFill) {
    progressFill.style.width = `${percentage}%`;
  }

  if (progressPercentage) {
    progressPercentage.textContent = `${percentage}%`;
  }

  if (progressStatus) {
    progressStatus.textContent = status;
  }

  if (progressDetails) {
    progressDetails.textContent = status;
  }
}

// Results Functions
function showResults(result) {
  hideProgress();

  if (resultsCard) {
    resultsCard.style.display = 'block';
  }

  if (scrapingResults) {
    if (result.videos && result.videos.length > 0) {
      // User scraping result
      scrapingResults.innerHTML = `
        <div class="result-item">
          <div class="result-header">
            <div>
              <div class="result-title">@${result.username}</div>
              <div class="result-meta">
                ${result.totalVideosScraped} video discrape • ${formatDate(result.scrapedAt)}
              </div>
            </div>
          </div>

          ${result.videos.slice(0, 5).map(video => `
            <div class="result-item" style="margin-top: 0.5rem;">
              <div style="font-size: 0.875rem; color: var(--dark); margin-bottom: 0.5rem;">
                ${video.description || 'No description'}
              </div>
              <div class="result-stats">
                <div class="stat-item">
                  <div class="stat-value">${formatNumber(video.stats?.likes || '0')}</div>
                  <div class="stat-label">Likes</div>
                </div>
                <div class="stat-item">
                  <div class="stat-value">${formatNumber(video.stats?.comments || '0')}</div>
                  <div class="stat-label">Comments</div>
                </div>
                <div class="stat-item">
                  <div class="stat-value">${formatNumber(video.stats?.shares || '0')}</div>
                  <div class="stat-label">Shares</div>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    } else {
      // Single video result
      const downloadBadge = result.downloaded
        ? `<span class="download-badge success">✅ Video Didownload</span>`
        : `<span class="download-badge failed">⚠️ ${result.downloadError || 'Video tidak didownload'}</span>`;

      const downloadInfo = result.downloaded
        ? `<div class="download-info">
            <strong>📁 Lokasi:</strong> ${result.downloadPath}
            <br>
            <strong>📄 File:</strong> ${result.downloadFilename}
           </div>`
        : '';

      scrapingResults.innerHTML = `
        <div class="result-item">
          <div class="result-header">
            <div>
              <div class="result-title">${result.description || 'No description'}</div>
              <div class="result-meta">
                @${result.author?.username} • ${formatDate(result.scrapedAt)}
              </div>
            </div>
            ${downloadBadge}
          </div>

          ${downloadInfo}

          <div class="result-stats">
            <div class="stat-item">
              <div class="stat-value">${formatNumber(result.stats?.likes || '0')}</div>
              <div class="stat-label">Likes</div>
            </div>
            <div class="stat-item">
              <div class="stat-value">${formatNumber(result.stats?.comments || '0')}</div>
              <div class="stat-label">Comments</div>
            </div>
            <div class="stat-item">
              <div class="stat-value">${formatNumber(result.stats?.shares || '0')}</div>
              <div class="stat-label">Shares</div>
            </div>
          </div>
        </div>
      `;
    }
  }
}

function addResultPreview(video) {
  if (!scrapingResults) return;

  const preview = document.createElement('div');
  preview.className = 'result-item';
  preview.innerHTML = `
    <div class="result-header">
      <div>
        <div class="result-title">${video.description || 'No description'}</div>
        <div class="result-meta">@${video.author?.username || 'Unknown'}</div>
      </div>
    </div>
    <div class="result-stats">
      <div class="stat-item">
        <div class="stat-value">${formatNumber(video.stats?.likes || '0')}</div>
        <div class="stat-label">Likes</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">${formatNumber(video.stats?.comments || '0')}</div>
        <div class="stat-label">Comments</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">${formatNumber(video.stats?.shares || '0')}</div>
        <div class="stat-label">Shares</div>
      </div>
    </div>
  `;

  scrapingResults.insertBefore(preview, scrapingResults.firstChild);
}

function clearResults() {
  if (scrapingResults) {
    scrapingResults.innerHTML = '';
  }

  if (resultsCard) {
    resultsCard.style.display = 'none';
  }
}

// History Functions
async function loadHistory() {
  if (!historyList) return;

  historyList.innerHTML = `
    <div class="loading">
      <i class="fas fa-spinner fa-spin"></i>
      <p>Memuat riwayat...</p>
    </div>
  `;

  try {
    const response = await fetch('/api/results');
    const results = await response.json();

    if (results.length === 0) {
      historyList.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <div class="empty-state-icon">
            <i class="fas fa-video-slash"></i>
          </div>
          <div class="empty-state-title">Belum ada riwayat scraping</div>
          <div class="empty-state-description">
            Mulai scrape video TikTok untuk melihat hasilnya di sini. Video yang didownload akan otomatis muncul.
          </div>
        </div>
      `;
      return;
    }

    historyList.innerHTML = results.map(item => {
      if (item.type === 'video' && item.data.downloaded) {
        // Video card with player
        return `
          <div class="video-card" data-filename="${item.filename}">
            <button
              class="btn-icon delete"
              style="position: absolute; top: 0.5rem; right: 0.5rem; z-index: 10;"
              onclick="deleteVideo('${item.data.downloadFilename}', event)"
              title="Hapus Video">
              <i class="fas fa-trash"></i>
            </button>

            <div class="video-card-thumbnail" style="position: relative;">
              <video
                controls
                preload="metadata"
                playsinline
                style="width: 100%; height: 100%; object-fit: cover; display: block;"
                onerror="console.error('Video error:', this.error)">
                <source src="${item.data.videoUrl}" type="video/mp4">
                Browser Anda tidak mendukung video player.
              </video>
            </div>

            <div class="video-card-body">
              <div class="video-card-title">
                ${item.data.description || 'TikTok Video'}
              </div>

              <div class="video-card-meta">
                <span>
                  <i class="fas fa-user"></i>
                  @${item.data.author?.username || 'unknown'}
                </span>
                <span>
                  <i class="fas fa-clock"></i>
                  ${formatDate(item.createdAt)}
                </span>
              </div>

              <div class="video-card-stats">
                <div class="video-card-stat">
                  <div class="video-card-stat-value">${formatNumber(item.data.stats?.likes || '0')}</div>
                  <div class="video-card-stat-label">Likes</div>
                </div>
                <div class="video-card-stat">
                  <div class="video-card-stat-value">${formatNumber(item.data.stats?.comments || '0')}</div>
                  <div class="video-card-stat-label">Comments</div>
                </div>
                <div class="video-card-stat">
                  <div class="video-card-stat-value">${formatNumber(item.data.stats?.shares || '0')}</div>
                  <div class="video-card-stat-label">Shares</div>
                </div>
              </div>

              <div class="video-card-actions">
                <a href="${item.data.videoUrl}" download class="btn btn-primary btn-sm">
                  <i class="fas fa-download"></i>
                  Download
                </a>
                <button
                  class="btn btn-sm facebook-btn"
                  style="background: linear-gradient(135deg, #1877f2 0%, #0d65d9 100%); color: white; border: none;"
                  data-facebook-post="${item.data.downloadFilename}"
                  data-facebook-caption="${encodeURIComponent(item.data.description || 'TikTok Video')}"
                  title="Post to Facebook">
                  <i class="fab fa-facebook-f"></i>
                  Facebook
                </button>
                <button class="btn btn-secondary btn-sm" onclick="loadDetail('${item.filename}')">
                  <i class="fas fa-info-circle"></i>
                  Detail
                </button>
              </div>
            </div>
          </div>
        `;
      } else if (item.type === 'user') {
        // User scraping result
        const downloadedCount = item.data.downloadedVideosCount || 0;
        return `
          <div class="video-card" data-filename="${item.filename}">
            <div class="video-card-body">
              <div class="video-card-title">
                <i class="fas fa-user"></i>
                @${item.data.username}
              </div>

              <div class="video-card-meta">
                <span>
                  <i class="fas fa-video"></i>
                  ${item.data.totalVideosScraped} videos scraped
                </span>
                <span>
                  <i class="fas fa-download"></i>
                  ${downloadedCount} videos downloaded
                </span>
                <span>
                  <i class="fas fa-clock"></i>
                  ${formatDate(item.createdAt)}
                </span>
              </div>

              <div class="video-card-actions">
                <button class="btn btn-primary btn-sm" onclick="loadDetail('${item.filename}')">
                  <i class="fas fa-eye"></i>
                  Lihat Videos
                </button>
              </div>
            </div>
          </div>
        `;
      } else {
        // Video without download
        return `
          <div class="video-card" data-filename="${item.filename}" style="opacity: 0.7;">
            <div class="video-card-body">
              <div class="video-card-title">
                <i class="fas fa-video-slash"></i>
                Video tidak didownload
              </div>

              <div class="video-card-meta">
                <span>
                  <i class="fas fa-clock"></i>
                  ${formatDate(item.createdAt)}
                </span>
              </div>

              <div class="video-card-actions">
                <button class="btn btn-secondary btn-sm" onclick="loadDetail('${item.filename}')">
                  <i class="fas fa-info-circle"></i>
                  Detail
                </button>
              </div>
            </div>
          </div>
        `;
      }
    }).join('');

    // Add click handlers
    document.querySelectorAll('.history-item').forEach(item => {
      item.addEventListener('click', () => {
        loadDetail(item.dataset.filename);
      });
    });

  } catch (error) {
    console.error('Error loading history:', error);
    historyList.innerHTML = `
      <div style="text-align: center; padding: 2rem; color: var(--error);">
        <i class="fas fa-exclamation-circle" style="font-size: 2rem; margin-bottom: 1rem;"></i>
        <p>Gagal memuat riwayat</p>
      </div>
    `;
  }
}

async function loadDetail(filename) {
  if (!detailCard || !detailContent) return;

  detailContent.innerHTML = `
    <div class="loading">
      <i class="fas fa-spinner fa-spin"></i>
      <p>Memuat detail...</p>
    </div>
  `;

  detailCard.style.display = 'block';
  if (modalOverlay) {
    modalOverlay.style.display = 'block';
  }

  try {
    const response = await fetch(`/api/results/${filename}`);
    const data = await response.json();

    // Check if it's a video result with download
    if (data.downloaded && data.downloadFilename) {
      detailContent.innerHTML = `
        <div class="video-card" style="max-width: 600px; margin: 0 auto;">
          <div class="video-card-thumbnail" style="aspect-ratio: 16/9;">
            <video
              controls
              preload="metadata"
              playsinline
              style="width: 100%; height: 100%; object-fit: contain; display: block;">
              <source src="/downloads/${data.downloadFilename}" type="video/mp4">
              Browser Anda tidak mendukung video player.
            </video>
          </div>

          <div class="video-card-body">
            <h3 class="video-card-title" style="font-size: 1.125rem; margin-bottom: 1rem;">
              ${data.description || 'TikTok Video'}
            </h3>

            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.75rem; margin-bottom: 1rem;">
              <div style="padding: 0.75rem; background: var(--light); border-radius: var(--radius);">
                <div style="font-size: 0.75rem; color: var(--gray); margin-bottom: 0.25rem;">Author</div>
                <div style="font-weight: 600; color: var(--dark);">@${data.author?.username || 'Unknown'}</div>
              </div>

              <div style="padding: 0.75rem; background: var(--light); border-radius: var(--radius);">
                <div style="font-size: 0.75rem; color: var(--gray); margin-bottom: 0.25rem;">Video ID</div>
                <div style="font-weight: 600; color: var(--dark); font-size: 0.875rem;">${data.videoId}</div>
              </div>

              <div style="padding: 0.75rem; background: var(--light); border-radius: var(--radius);">
                <div style="font-size: 0.75rem; color: var(--gray); margin-bottom: 0.25rem;">Likes</div>
                <div style="font-weight: 600; color: var(--primary);">${formatNumber(data.stats?.likes || '0')}</div>
              </div>

              <div style="padding: 0.75rem; background: var(--light); border-radius: var(--radius);">
                <div style="font-size: 0.75rem; color: var(--gray); margin-bottom: 0.25rem;">Comments</div>
                <div style="font-weight: 600; color: var(--primary);">${formatNumber(data.stats?.comments || '0')}</div>
              </div>
            </div>

            <div style="display: flex; gap: 0.5rem;">
              <a href="/downloads/${data.downloadFilename}" download class="btn btn-primary" style="flex: 1;">
                <i class="fas fa-download"></i>
                Download Video
              </a>
              <a href="${data.originalUrl}" target="_blank" class="btn btn-secondary" style="flex: 1;">
                <i class="fas fa-external-link-alt"></i>
                Open in TikTok
              </a>
            </div>

            <div style="margin-top: 1rem;">
              <button
                class="btn btn-danger"
                style="width: 100%;"
                onclick="deleteVideo('${data.downloadFilename}'); setTimeout(() => closeDetail(), 500);">
                <i class="fas fa-trash"></i>
                Hapus Video
              </button>
            </div>
          </div>
        </div>

        <div style="margin-top: 2rem;">
          <h4 style="color: var(--primary); margin-bottom: 1rem; font-size: 1rem;">
            <i class="fas fa-code"></i> Full Data
          </h4>
          <pre style="background: var(--light); padding: 1rem; border-radius: var(--radius); overflow-x: auto; font-size: 0.75rem; max-height: 300px; overflow-y: auto;">${JSON.stringify(data, null, 2)}</pre>
        </div>
      `;
    } else if (data.videos && data.videos.length > 0) {
      // User scraping result - show all videos with downloads
      const videosWithDownloads = data.videos.filter(v => v.downloaded);

      detailContent.innerHTML = `
        <div style="margin-bottom: 2rem;">
          <h3 style="color: var(--primary); margin-bottom: 1rem;">
            <i class="fas fa-user"></i> @${data.username}
          </h3>
          <div style="display: flex; gap: 1rem; margin-bottom: 1rem;">
            <div style="flex: 1; padding: 1rem; background: var(--light); border-radius: var(--radius); text-align: center;">
              <div style="font-size: 1.5rem; font-weight: 700; color: var(--primary);">${data.totalVideosScraped}</div>
              <div style="font-size: 0.75rem; color: var(--gray);">Total Videos</div>
            </div>
            <div style="flex: 1; padding: 1rem; background: var(--light); border-radius: var(--radius); text-align: center;">
              <div style="font-size: 1.5rem; font-weight: 700; color: var(--success);">${videosWithDownloads.length}</div>
              <div style="font-size: 0.75rem; color: var(--gray);">Downloaded</div>
            </div>
          </div>
        </div>

        ${videosWithDownloads.length > 0 ? `
          <div class="video-grid">
            ${videosWithDownloads.map(video => `
              <div class="video-card" style="position: relative;">
                <div class="video-card-thumbnail" style="position: relative;">
                  <video
                    controls
                    preload="metadata"
                    playsinline
                    style="width: 100%; height: 100%; object-fit: cover; display: block;">
                    <source src="/downloads/${video.downloadFilename}" type="video/mp4">
                    Browser Anda tidak mendukung video player.
                  </video>
                </div>

                <div class="video-card-body">
                  <div class="video-card-title">
                    ${video.description || 'No description'}
                  </div>

                  <div class="video-card-stats">
                    <div class="video-card-stat">
                      <div class="video-card-stat-value">${formatNumber(video.stats?.likes || '0')}</div>
                      <div class="video-card-stat-label">Likes</div>
                    </div>
                    <div class="video-card-stat">
                      <div class="video-card-stat-value">${formatNumber(video.stats?.comments || '0')}</div>
                      <div class="video-card-stat-label">Comments</div>
                    </div>
                    <div class="video-card-stat">
                      <div class="video-card-stat-value">${formatNumber(video.stats?.shares || '0')}</div>
                      <div class="video-card-stat-label">Shares</div>
                    </div>
                  </div>

                  <div class="video-card-actions">
                    <a href="/downloads/${video.downloadFilename}" download class="btn btn-primary btn-sm">
                      <i class="fas fa-download"></i>
                      Download
                    </a>
                    <button
                      class="btn btn-sm facebook-btn"
                      style="background: linear-gradient(135deg, #1877f2 0%, #0d65d9 100%); color: white; border: none;"
                      data-facebook-post="${video.downloadFilename}"
                      data-facebook-caption="${encodeURIComponent(video.description || 'TikTok Video')}"
                      title="Post to Facebook">
                      <i class="fab fa-facebook-f"></i>
                      Facebook
                    </button>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        ` : `
          <div class="empty-state">
            <div class="empty-state-icon">
              <i class="fas fa-video-slash"></i>
            </div>
            <div class="empty-state-title">Tidak ada video yang didownload</div>
            <div class="empty-state-description">
              Video dari user ini belum didownload. Coba scrape video lagi.
            </div>
          </div>
        `}

        <div style="margin-top: 2rem;">
          <h4 style="color: var(--primary); margin-bottom: 1rem; font-size: 1rem;">
            <i class="fas fa-code"></i> Full Data
          </h4>
          <pre style="background: var(--light); padding: 1rem; border-radius: var(--radius); overflow-x: auto; font-size: 0.75rem; max-height: 300px; overflow-y: auto;">${JSON.stringify(data, null, 2)}</pre>
        </div>
      `;
    } else {
      // No video downloads, show raw JSON
      detailContent.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">
            <i class="fas fa-exclamation-triangle"></i>
          </div>
          <div class="empty-state-title">Video tidak didownload</div>
          <div class="empty-state-description">
            Video ini tidak berhasil didownload. Coba scrape lagi.
          </div>
        </div>

        <div style="margin-top: 2rem;">
          <h4 style="color: var(--primary); margin-bottom: 1rem; font-size: 1rem;">
            <i class="fas fa-code"></i> Raw Data
          </h4>
          <pre style="background: var(--light); padding: 1rem; border-radius: var(--radius); overflow-x: auto; font-size: 0.75rem; max-height: 300px; overflow-y: auto;">${JSON.stringify(data, null, 2)}</pre>
        </div>
      `;
    }

  } catch (error) {
    console.error('Error loading detail:', error);
    detailContent.innerHTML = `
      <div style="text-align: center; padding: 2rem; color: var(--error);">
        <i class="fas fa-exclamation-circle" style="font-size: 2rem; margin-bottom: 1rem;"></i>
        <p>Gagal memuat detail</p>
      </div>
    `;
  }
}

function closeDetail() {
  if (detailCard) {
    detailCard.style.display = 'none';
  }
  if (modalOverlay) {
    modalOverlay.style.display = 'none';
  }
  // Stop any playing videos
  const videos = detailContent?.querySelectorAll('video');
  videos?.forEach(video => {
    video.pause();
    video.currentTime = 0;
  });
}

// Helper Functions
async function deleteVideo(filename, event) {
  if (event) {
    event.stopPropagation();
  }

  if (!confirm('Apakah Anda yakin ingin menghapus video ini?')) {
    return;
  }

  try {
    const response = await fetch(`/api/videos/${filename}`, {
      method: 'DELETE'
    });

    const result = await response.json();

    if (result.success) {
      showToast('Video berhasil dihapus', 'success');
      loadHistory(); // Reload history to update UI
    } else {
      showToast(`Gagal menghapus: ${result.error}`, 'error');
    }
  } catch (error) {
    console.error('Error deleting video:', error);
    showToast('Terjadi kesalahan saat menghapus video', 'error');
  }
}

function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  const toastMessage = document.getElementById('toastMessage');
  const toastIcon = document.getElementById('toastIcon');

  if (toast && toastMessage) {
    toastMessage.textContent = message;

    // Set icon and style based on type
    toast.className = `toast ${type}`;
    if (toastIcon) {
      toastIcon.className = `fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'times-circle' : 'exclamation-circle'}`;
    }

    // Show toast
    setTimeout(() => toast.classList.add('active'), 10);

    // Hide after 3 seconds
    setTimeout(() => {
      toast.classList.remove('active');
    }, 3000);
  }
}

function formatDate(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diff = now - date;

  if (diff < 60000) { // Less than 1 minute
    return 'Baru saja';
  } else if (diff < 3600000) { // Less than 1 hour
    return `${Math.floor(diff / 60000)} menit lalu`;
  } else if (diff < 86400000) { // Less than 1 day
    return `${Math.floor(diff / 3600000)} jam lalu`;
  } else {
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  }
}

function formatNumber(num) {
  if (!num) return '0';

  const numStr = num.toString();

  if (numStr.includes('M')) {
    return numStr;
  } else if (numStr.includes('K')) {
    return numStr;
  } else {
    const number = parseInt(numStr);
    if (number >= 1000000) {
      return (number / 1000000).toFixed(1) + 'M';
    } else if (number >= 1000) {
      return (number / 1000).toFixed(1) + 'K';
    }
    return numStr;
  }
}

function showLoading() {
  if (loadingOverlay) {
    loadingOverlay.classList.add('active');
  }
}

function hideLoading() {
  if (loadingOverlay) {
    loadingOverlay.classList.remove('active');
  }
}

// Facebook posting functions
let facebookPages = [];
let currentVideoFilename = '';

function openFacebookModal(filename, caption = '') {
  console.log('Opening Facebook modal for:', filename);
  currentVideoFilename = filename;

  const modal = document.getElementById('facebookModal');
  const videoName = document.getElementById('facebookVideoName');
  const captionInput = document.getElementById('facebookCaption');
  const pageSelect = document.getElementById('facebookPage');

  if (!modal) {
    console.error('Facebook modal not found!');
    return;
  }

  // Set video info
  if (videoName) videoName.textContent = filename;

  // Store original description for AI caption generation
  currentVideoDescription = caption || '';
  currentVideoUsername = filename.split('_')[0] || '';

  // Decode caption if it's URL encoded
  try {
    if (caption) {
      const decoded = decodeURIComponent(caption);
      captionInput.value = decoded;
      console.log('📝 Original description set as caption:', decoded.substring(0, 50));
    }
  } catch (e) {
    captionInput.value = caption;
  }

  // Show modal with animation
  modal.style.display = 'block';
  // Trigger reflow untuk restart animasi
  modal.offsetHeight;
  modal.classList.add('show');
  console.log('Modal display set to block with animation');

  const overlay = document.getElementById('modalOverlay');
  if (overlay) {
    overlay.style.display = 'block';
    // Also make overlay click close the Facebook modal
    overlay.onclick = () => {
      closeFacebookModal();
      // Reset overlay click to closeDetail
      overlay.onclick = closeDetail;
    };
  }

  // Load Facebook pages
  loadFacebookPages();
}

function closeFacebookModal() {
  const modal = document.getElementById('facebookModal');
  modal.classList.remove('show');
  modal.style.display = 'none';

  const overlay = document.getElementById('modalOverlay');
  if (overlay) {
    overlay.style.display = 'none';
  }

  // Reset form
  const captionInput = document.getElementById('facebookCaption');
  const pageSelect = document.getElementById('facebookPage');
  if (captionInput) captionInput.value = '';
  if (pageSelect) pageSelect.innerHTML = '<option value="">Loading pages...</option>';
}

async function loadFacebookPages() {
  const pageSelect = document.getElementById('facebookPage');

  try {
    const response = await fetch('/api/facebook/pages');
    const data = await response.json();

    if (data.error) {
      console.error('Error loading Facebook pages:', data.error);
      pageSelect.innerHTML = '<option value="">Error loading pages</option>';
      return;
    }

    if (data.data && data.data.length > 0) {
      facebookPages = data.data;
      pageSelect.innerHTML = '<option value="">Select a page</option>';

      data.data.forEach((page, index) => {
        const option = document.createElement('option');
        option.value = page.id;
        option.textContent = `${page.name} (${page.category || 'Page'})`;
        option.setAttribute('data-access-token', page.access_token);
        pageSelect.appendChild(option);

        console.log(`✅ Page ${index}:`, {
          id: page.id,
          name: page.name,
          tokenLength: page.access_token ? page.access_token.length : 0,
          tokenPreview: page.access_token ? page.access_token.substring(0, 20) : 'NONE'
        });
      });

      console.log('📋 Total pages loaded:', data.data.length);
    } else {
      pageSelect.innerHTML = '<option value="">No pages available</option>';
    }
  } catch (error) {
    console.error('Error loading Facebook pages:', error);
    pageSelect.innerHTML = '<option value="">Error loading pages</option>';
  }
}

async function postToFacebook() {
  const pageSelect = document.getElementById('facebookPage');
  const captionInput = document.getElementById('facebookCaption');
  const progressDiv = document.getElementById('facebookPostProgress');
  const statusText = document.getElementById('facebookPostStatus');
  const progressBar = progressDiv.querySelector('.progress-fill');

  const selectedOption = pageSelect.options[pageSelect.selectedIndex];

  if (!pageSelect.value || pageSelect.value === '') {
    alert('Silakan pilih halaman Facebook terlebih dahulu');
    return;
  }

  const pageId = pageSelect.value;
  const pageAccessToken = selectedOption.getAttribute('data-access-token');
  const caption = captionInput.value;

  console.log('🔍 Debug postToFacebook:', {
    pageId,
    pageAccessToken: pageAccessToken ? `${pageAccessToken.substring(0, 20)}...` : 'MISSING',
    caption,
    selectedOptionHTML: selectedOption.outerHTML.substring(0, 200)
  });

  if (!pageAccessToken) {
    console.error('❌ Page access token is missing!');
    alert('Error: Page access token not found. Please select a page again.');
    return;
  }

  // Show progress
  progressDiv.style.display = 'block';
  statusText.textContent = 'Posting to Facebook...';
  progressBar.style.width = '30%';

  try {
    const response = await fetch('/api/facebook/post-video', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        pageId: pageId,
        pageAccessToken: pageAccessToken,
        videoPath: `./downloads/${currentVideoFilename}`,
        caption: caption
      })
    });

    progressBar.style.width = '70%';

    const result = await response.json();

    if (result.success) {
      progressBar.style.width = '100%';
      statusText.textContent = '✅ Video berhasil di-post ke Facebook!';

      setTimeout(() => {
        closeFacebookModal();
        showToast('Video berhasil di-post ke Facebook!', 'success');
      }, 2000);
    } else {
      throw new Error(result.error || 'Gagal memposting video');
    }
  } catch (error) {
    console.error('Error posting to Facebook:', error);
    statusText.textContent = `❌ Error: ${error.message}`;
    progressBar.style.backgroundColor = '#ef4444';

    setTimeout(() => {
      progressDiv.style.display = 'none';
      progressBar.style.backgroundColor = 'var(--primary)';
    }, 3000);
  }
}

// AI Caption generation
let currentVideoDescription = '';
let currentVideoUsername = '';

async function generateAICaption() {
  const captionInput = document.getElementById('facebookCaption');
  const statusSmall = document.getElementById('aiCaptionStatus');
  const generateBtn = document.getElementById('generateAICaptionBtn');

  if (!currentVideoDescription) {
    alert('Video description tidak tersedia. Tidak bisa generate caption.');
    return;
  }

  // Show loading state
  statusSmall.style.display = 'inline';
  generateBtn.disabled = true;
  generateBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Generating...';

  try {
    console.log('🤖 Generating AI caption...');
    console.log(`📝 Description: ${currentVideoDescription.substring(0, 50)}...`);

    const response = await fetch('/api/generate-caption', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        videoDescription: currentVideoDescription,
        videoUsername: currentVideoUsername
      })
    });

    const result = await response.json();

    if (result.success) {
      console.log('✅ AI caption generated successfully');
      console.log(`📝 Generated caption: ${result.caption}`);

      // Set caption to textarea
      captionInput.value = result.caption;

      // Show success message
      showToast('Caption berhasil di-generate oleh AI! ✨', 'success');
    } else {
      throw new Error(result.error || 'Gagal generate caption');
    }

  } catch (error) {
    console.error('❌ Error generating caption:', error);
    showToast(`Gagal generate caption: ${error.message}`, 'error');
  } finally {
    // Hide loading state
    statusSmall.style.display = 'none';
    generateBtn.disabled = false;
    generateBtn.innerHTML = '<i class="fas fa-magic"></i> Generate AI Caption';
  }
}

