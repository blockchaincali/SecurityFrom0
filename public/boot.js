// Runs before the page is drawn: applies the saved colour choice and forwards old # links to their new pages.
try { document.documentElement.dataset.theme = localStorage.getItem('sf0-theme') || 'dark'; } catch (e) { document.documentElement.dataset.theme = 'dark'; }
if (location.pathname === '/') {
  const to = { lessons: '/lessons', case: '/case', detector: '/detector', score: '/score', 'contact-page': '/contact', 'privacy-page': '/privacy' }[location.hash.slice(1)];
  if (to) location.replace(to);
}
