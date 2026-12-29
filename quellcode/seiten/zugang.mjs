import { DEMO, LOGO, pruefsumme } from '../vorlage.mjs';

/** Eingang zur Demo: Hier landet, wer den Link ohne Code öffnet (demoTor in vorlage.mjs). Ein richtiger Code führt weiter zu der Seite, die jemand öffnen wollte. */
export default () => ({
  pfad: 'zugang.html', titel: 'Zugang zur Demo', text: 'Diese Seite ist noch nicht eröffnet.', verborgen: true, nackt: true, klasse: 'zugangsseite',
  inhalt: () => `<div class="zugang"><span class="marke">${LOGO()}</span>
<h1>Noch nicht eröffnet</h1>
<p class="vorspann">Hier entsteht ein Shop. Zum Ausprobieren brauchen Sie einen Code.</p>
<form id="tor" novalidate><label class="feld"><span>Code</span><input class="eingabe" id="code" type="text" maxlength="60" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" autofocus></label>
<p class="fehler" id="falsch" role="alert" hidden></p>
<button class="knopf voll" type="submit">Demo ansehen</button></form>
<noscript><p class="meldung warnung">Dafür braucht Ihr Browser JavaScript.</p></noscript></div>
<script>(() => {
const P = ${pruefsumme}, q = new URLSearchParams(location.search), f = document.getElementById('falsch'), e = document.getElementById('code');
const falsch = (t) => { f.textContent = t; f.hidden = !t; if (t) e.setAttribute('aria-invalid', 'true'); else e.removeAttribute('aria-invalid'); };
if (q.has('falsch')) falsch('Der Code in Ihrem Link stimmt nicht mehr.');
e.addEventListener('input', () => falsch(''));
document.getElementById('tor').addEventListener('submit', (x) => {
  x.preventDefault();
  if (P(e.value) !== ${JSON.stringify(DEMO.zugang)}) { falsch(e.value.trim() ? 'Der Code stimmt nicht.' : 'Bitte geben Sie den Code ein.'); e.focus(); return; }
  const hier = new URL('./', location.href), start = new URL('index.html', hier); let z = start;
  try { z = new URL(q.get('weiter') || 'index.html', hier); } catch { /* Startseite */ }
  if (z.origin !== hier.origin || !z.pathname.startsWith(hier.pathname) || z.pathname.endsWith('/zugang.html')) z = start;
  z.searchParams.set('code', e.value.trim());
  location.replace(z);
});
})()</script>`,
});
