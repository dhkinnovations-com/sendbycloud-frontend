import fs from 'fs';
import path from 'path';

const sourceFile = path.resolve('src/features/info/pages/SendLargeVideoFiles.jsx');
let content = fs.readFileSync(sourceFile, 'utf8');

// Replace specific parts for each page
function createPage(filename, componentName, title, canonical, h1) {
  let newContent = content.replace(/SendLargeVideoFiles/g, componentName);
  newContent = newContent.replace(/Send Large Video Files Online \| SendByCloud/g, `${title} | SendByCloud`);
  newContent = newContent.replace(/https:\/\/www\.sendbycloud\.com\/send-large-video-files/g, canonical);
  newContent = newContent.replace(/Send Large Video Files/g, title);
  newContent = newContent.replace(/<title>.*?<\/title>/, `<title>${title} | SendByCloud</title>`);
  newContent = newContent.replace(/<h1.*?>.*?<\/h1>/s, `<h1 className="text-[clamp(42px,7vw,72px)] font-bold tracking-tight leading-[1.05] text-slate-900 dark:text-white mb-6">${h1}</h1>`);
  
  // Ensure product claims are correct
  newContent = newContent.replace(/Guests can upload up to 7 GB with three-day retention, while registered free users receive 30 GB of usable account storage with seven-day retention\./g, 'Guest free transfer: up to 7GB with 3-day expiry. Registered free transfer: up to 30GB with 7-day expiry.');
  
  // Also add SendByCloud positioning string somewhere in intro
  const positioning = "SendByCloud is a professional file-delivery platform supporting uploading, previewing or streaming, sharing, tracking, passwords, expiration, one-time downloads and analytics.";
  newContent = newContent.replace(/Upload and deliver large video files through a clean share link.*?<\/motion\.p>/s, `${positioning} Guest free transfer: up to 7GB with 3-day expiry. Registered free transfer: up to 30GB with 7-day expiry.</motion.p>`);

  fs.writeFileSync(path.resolve(`src/features/info/pages/${filename}.jsx`), newContent);
  console.log(`Created ${filename}.jsx`);
}

createPage('VideoFileSharing', 'VideoFileSharing', 'Video File Sharing', 'https://www.sendbycloud.com/video-file-sharing', 'Video File Sharing');
createPage('PasswordProtectedFileSharing', 'PasswordProtectedFileSharing', 'Password Protected File Sharing', 'https://www.sendbycloud.com/password-protected-file-sharing', 'Password Protected File Sharing');
createPage('ExpireAndOneTimeDownload', 'ExpireAndOneTimeDownload', 'Expire and One Time Download', 'https://www.sendbycloud.com/expire-and-one-time-download', 'Expire and One Time Download');

