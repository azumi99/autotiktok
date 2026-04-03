// Fix for Facebook posting
// This file will replace the problematic onclick handlers with event delegation

document.addEventListener('DOMContentLoaded', () => {
  // Event delegation for Facebook buttons
  document.addEventListener('click', (e) => {
    const fbBtn = e.target.closest('.facebook-btn');
    if (fbBtn) {
      const filename = fbBtn.getAttribute('data-facebook-post');
      const caption = fbBtn.getAttribute('data-facebook-caption');
      if (filename) {
        openFacebookModal(filename, caption ? decodeURIComponent(caption) : '');
        e.preventDefault();
        e.stopPropagation();
      }
    }
  });
});
