// Menü „Alle Rechner“ im Kopf. Öffnen und Schließen funktioniert ohne JavaScript (<details>);
// hier nur der Komfort: schließen bei Klick daneben, Escape und wenn der Fokus das Menü verlässt.
const menu = document.querySelector('.allnav');
if (menu) {
  const close = () => { menu.open = false; };
  document.addEventListener('click', (e) => { if (menu.open && !menu.contains(e.target)) close(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.open) { close(); menu.querySelector('summary').focus(); }
  });
  menu.addEventListener('focusout', (e) => { if (menu.open && e.relatedTarget && !menu.contains(e.relatedTarget)) close(); });
}
