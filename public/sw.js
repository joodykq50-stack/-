self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  // Network-first passthrough so AI API calls and dev server stay fresh
  if (event.request.method !== "GET" || event.request.url.includes("/api/")) {
    return;
  }
});
