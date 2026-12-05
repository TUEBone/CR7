// Home-screen installations use their own storage on some iOS versions.
(async () => {
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
  // The Android TV wrapper augments the game module in its native request handler.
  if (/; wv\)|Version\/4\.0.*Chrome.*Mobile Safari/i.test(navigator.userAgent) && /Android/i.test(navigator.userAgent)) return;
  const note = document.createElement('p');
  note.className = 'storage-note';
  note.setAttribute('role', 'status');
  document.querySelector('header').after(note);
  let registration = await navigator.serviceWorker.getRegistration('./');
  const ready = () => { note.textContent = 'Offline spielbereit'; };
  const working = () => { note.textContent = 'Offline-Download läuft · Spiel geöffnet lassen'; };
  function watch(worker) {
    if (!worker) return;
    if (!registration?.active) working();
    worker.addEventListener('statechange', () => {
      if (worker.state === 'activated') ready();
      if (worker.state === 'installed' && registration?.active)
        note.textContent = 'Update geladen · nach dem Schließen des Spiels verfügbar';
      if (worker.state === 'redundant' && !registration?.active) {
        note.textContent = 'Offline-Download unvollständig · bei Verbindung erneut öffnen';
        if (navigator.onLine && !worker.scriptURL.endsWith('rev=bundled'))
          register('bundled').catch(() => {});
      }
    });
  }
  async function register(revision) {
    const reg = await navigator.serviceWorker.register('./sw.js?rev=' + revision, {updateViaCache:'none'});
    registration = reg;
    reg.addEventListener('updatefound', () => watch(reg.installing));
    watch(reg.installing);
    if (reg.active) ready();
    if (reg.waiting) note.textContent = 'Update geladen · nach dem Schließen des Spiels verfügbar';
  }
  let lastCheck = 0;
  async function check() {
    lastCheck = Date.now();
    if (!navigator.onLine && registration?.active) { ready(); return; }
    try {
      const response = await fetch('https://api.github.com/repos/TUEBone/CR7/git/trees/main', {cache:'no-cache'});
      if (!response.ok) throw Error();
      const {sha} = await response.json();
      if (!/^[0-9a-f]{40}$/.test(sha)) throw Error();
      await register(sha);
    } catch {
      if (!registration?.active) await register('bundled');
    }
  }
  if (registration?.active) ready(); else working();
  navigator.serviceWorker.addEventListener('controllerchange', ready);
  window.addEventListener('online', check);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && Date.now() - lastCheck > 3600000) check();
  });
  await check();
})().catch(() => {
  const note=document.querySelector('header + [role=status]');
  if(note) note.textContent='Offline-Speicherung ist hier gerade nicht verfügbar.';
});
