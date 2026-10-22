// Página web que el ESP32 le manda al celular: es la "app" de control.
// Funciona en Android y iPhone desde el navegador, sin instalar nada.
#pragma once

const char PAGINA[] PROGMEM = R"pagina(<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="theme-color" content="#111827">
<title>Control RoboChamp</title>
<style>
*{box-sizing:border-box;margin:0}
html,body{height:100%;background:#111827;color:#f3f4f6;font-family:system-ui,sans-serif;overflow:hidden;
  user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
body{display:flex;flex-direction:column;padding:12px 16px;gap:10px}
header{display:flex;justify-content:space-between;align-items:center;gap:8px;font-weight:600}
#estado{font-size:14px;padding:4px 12px;border-radius:999px;background:#991b1b;white-space:nowrap}
#estado.ok{background:#166534}
main{flex:1;display:flex;gap:20px;min-height:0}
#panel{display:flex;flex-direction:column;justify-content:center;gap:12px;width:40%;max-width:320px}
label{display:flex;justify-content:space-between;font-size:15px}
input[type=range]{width:100%;height:32px;accent-color:#22c55e}
#lectura{font-family:ui-monospace,monospace;font-size:16px;text-align:center;padding:8px;background:#1f2937;border-radius:8px}
#paro{height:60px;font-size:22px;font-weight:700;border:0;border-radius:12px;background:#dc2626;color:#fff}
#paro:active{background:#7f1d1d}
#zona{flex:1;display:flex;align-items:center;justify-content:center;min-width:0}
#base{position:relative;width:min(72vmin,340px);aspect-ratio:1;border-radius:50%;touch-action:none;
  background:radial-gradient(circle,#374151 0%,#1f2937 70%);border:3px solid #4b5563}
#base::before,#base::after{content:"";position:absolute;background:#4b5563;left:50%;top:50%;transform:translate(-50%,-50%)}
#base::before{width:2px;height:80%}
#base::after{width:80%;height:2px}
#palanca{position:absolute;left:50%;top:50%;width:38%;aspect-ratio:1;border-radius:50%;z-index:1;
  transform:translate(-50%,-50%);background:radial-gradient(circle at 35% 35%,#4ade80,#15803d);
  box-shadow:0 4px 14px #0008;pointer-events:none}
@media (orientation:portrait){
  main{flex-direction:column}
  #panel{width:100%;max-width:none}
}
</style>
</head>
<body>
<header>
  <span>RoboChamp 2026</span>
  <span id="estado">● Conectando…</span>
</header>
<main>
  <section id="panel">
    <label>Velocidad máxima <output id="velTxt"></output></label>
    <input type="range" id="vel" min="20" max="100" step="5" value="70">
    <label>Giro <output id="giroTxt"></output></label>
    <input type="range" id="giro" min="20" max="100" step="5" value="60">
    <div id="lectura">Izq 0% · Der 0%</div>
    <button id="paro">PARO</button>
  </section>
  <section id="zona">
    <div id="base"><div id="palanca"></div></div>
  </section>
</main>
<script>
const $ = id => document.getElementById(id);
const base = $('base'), palanca = $('palanca'), estado = $('estado'), lectura = $('lectura');
const vel = $('vel'), giro = $('giro');
let x = 0, y = 0, izq = 0, der = 0, dedo = null, despertar = null;

// --- Ajustes (se recuerdan en el celular) ---
for (const s of [vel, giro]) {
  try { const v = localStorage.getItem(s.id); if (v) s.value = v; } catch (_) {}
  s.addEventListener('input', () => {
    try { localStorage.setItem(s.id, s.value); } catch (_) {}
    ajustes();
  });
}
function ajustes() {
  $('velTxt').textContent = vel.value + '%';
  $('giroTxt').textContent = giro.value + '%';
  calcular();
}

// --- Joystick -> velocidad de cada lado (-100 a 100) ---
function calcular() {
  const t = x * giro.value / 100;
  let i = y + t, d = y - t;
  const m = Math.max(1, Math.abs(i), Math.abs(d));
  izq = Math.round(i / m * vel.value) || 0;
  der = Math.round(d / m * vel.value) || 0;
  lectura.textContent = `Izq ${izq}% · Der ${der}%`;
  if (despertar) despertar();
}

function mover(e) {
  const r = base.getBoundingClientRect();
  const R = (r.width - palanca.offsetWidth) / 2;
  let dx = (e.clientX - (r.left + r.width / 2)) / R;
  let dy = (r.top + r.height / 2 - e.clientY) / R;
  const h = Math.hypot(dx, dy);
  if (h > 1) { dx /= h; dy /= h; }
  palanca.style.transform = `translate(calc(-50% + ${dx * R}px), calc(-50% + ${-dy * R}px))`;
  const centro = h < 0.12;  // zona muerta
  x = centro ? 0 : dx;
  y = centro ? 0 : dy;
  calcular();
}

function soltar() {
  dedo = null;
  x = y = 0;
  palanca.style.transform = 'translate(-50%,-50%)';
  calcular();
}

base.addEventListener('pointerdown', e => {
  e.preventDefault();
  dedo = e.pointerId;
  base.setPointerCapture(dedo);
  mover(e);
});
base.addEventListener('pointermove', e => { if (e.pointerId === dedo) mover(e); });
for (const tipo of ['pointerup', 'pointercancel', 'lostpointercapture'])
  base.addEventListener(tipo, e => { if (e.pointerId === dedo) soltar(); });
base.addEventListener('contextmenu', e => e.preventDefault());

$('paro').addEventListener('pointerdown', e => {
  e.preventDefault();
  soltar();
  if (navigator.vibrate) navigator.vibrate(80);
});
// Si la página se oculta (llamada, notificación, cambio de app) el carrito se detiene.
document.addEventListener('visibilitychange', () => { if (document.hidden) soltar(); });
window.addEventListener('blur', soltar);

// --- Envío al ESP32 ---
// Se manda la orden en cuanto cambia y, si no cambia, cada 100 ms para que el
// ESP32 sepa que seguimos conectados (si deja de recibir, detiene el carrito).
const esperar = ms => new Promise(r => setTimeout(r, ms));
function cambioOTiempo(ms) {
  return new Promise(r => {
    const t = setTimeout(fin, ms);
    function fin() { clearTimeout(t); despertar = null; r(); }
    despertar = fin;
  });
}
function ponerEstado(ok, ms) {
  estado.className = ok ? 'ok' : '';
  estado.textContent = ok ? `● Conectado · ${ms} ms` : '● Sin conexión';
}

async function enviar() {
  for (;;) {
    const orden = `i=${izq}&d=${der}`;
    const inicio = performance.now();
    const ctrl = new AbortController();
    const limite = setTimeout(() => ctrl.abort(), 600);
    let ok = false;
    try {
      const r = await fetch('/m?' + orden, { cache: 'no-store', signal: ctrl.signal });
      await r.text();
      ok = r.ok;
    } catch (_) {}
    clearTimeout(limite);
    ponerEstado(ok, Math.round(performance.now() - inicio));
    await esperar(ok ? 40 : 300);
    if (`i=${izq}&d=${der}` === orden) await cambioOTiempo(100);
  }
}

ajustes();
enviar();
</script>
</body>
</html>
)pagina";
