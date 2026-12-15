/* Start the desktop-only reflection before parsing the rest of the page. */
(() => {
  if (!window.SiteLayout?.isDesktop()) return;
  const artHeight = Math.min(innerWidth >= 1440 ? 1007 : 721, Math.max(0, innerHeight - 100));
  const hint = document.createElement('link');
  hint.rel = 'preload';
  hint.as = 'image';
  hint.type = 'image/webp';
  hint.href = 'assets/dify-cloud/reflection-1080.webp';
  hint.imageSrcset = 'assets/dify-cloud/reflection-540.webp 540w, assets/dify-cloud/reflection-1080.webp 1080w, assets/dify-cloud/reflection.webp 1964w';
  hint.imageSizes = `${Math.ceil(artHeight * 1.2 * 1964 / 4436)}px`;
  hint.fetchPriority = 'low';
  document.head.append(hint);
})();
