// Applies the chosen theme before the first paint. Light is the default, as on the site (ADR-064).
document.documentElement.className = localStorage.getItem('theme') ?? 'light';
