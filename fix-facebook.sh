#!/bin/bash
# Fix syntax error in app.js line 578

# Backup
cp public/js/app.js public/js/app.js.backup

# Fix line 578 - replace onclick with data attributes
sed -i '' '578s/onclick="openFacebookModal(.*)"/data-facebook-filename="${item.data.downloadFilename}"\n              data-facebook-description="${encodeURIComponent(item.data.description || '"'"'TikTok Video'"'"')}"/' public/js/app.js

# Fix line 847 similarly
sed -i '' '847s/onclick="openFacebookModal(.*)"/data-facebook-filename="${video.downloadFilename}"\n                  data-facebook-description="${encodeURIComponent(video.description || '"'"'TikTok Video'"'"')}"/' public/js/app.js

echo "Fixed!"
