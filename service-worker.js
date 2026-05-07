// Empty or auto-update Service Worker to replace the old one
self.addEventListener('install', () => {
  self.skipWaiting(); // Force the waiting service worker to become the active service worker
});
self.addEventListener('activate', () => {
  // Delete all old caches to force browser to load new files
  self.caches.keys().then(keys => {
    keys.forEach(key => self.caches.delete(key));
  });
});
