try {
  if (localStorage.getItem('moa.appearance') === '"dark"') document.documentElement.dataset.theme = 'dark';
} catch {}
