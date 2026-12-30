// Age of Polan: ikony bez Gemini. Rysuje model z gry na nocnym tle (księżyc, puszcza, mgła, ciepłe światło z przodu) i oddaje obrazek JPG 160 × 160.
// Użycie w konsoli przeglądarki na stronie gry (serwer z głównego folderu repozytorium):
//   (0, eval)(await (await fetch('/narzedzia/polanie-ikona.js')).text());
//   await ikona(__polan.MOD.budynek('cud', 0), { ry: 0.5, odl: 1.75, wys: 0.22 })   // zwraca data:image/jpeg;base64,...
// ry: obrót modelu, odl: jak daleko kamera (razy wielkość modelu), wys: jak wysoko, dy: przesunięcie środka w górę
window.ikona = async (geo, o = {}) => {
  const T = await import('/survival/three.module.min.js'), P = __polan, W = 512, R = 160;
  if (!window.__ikonaR) { window.__ikonaR = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); window.__ikonaR.setSize(W, W); }
  const r = window.__ikonaR, s = new T.Scene(), cv = document.createElement('canvas'); cv.width = cv.height = W; const c = cv.getContext('2d');
  let g = c.createLinearGradient(0, 0, 0, W); g.addColorStop(0, '#0c1c2b'); g.addColorStop(0.55, '#1f4a55'); g.addColorStop(1, '#0d1a18'); c.fillStyle = g; c.fillRect(0, 0, W, W);
  g = c.createRadialGradient(370, 130, 10, 370, 130, 190); g.addColorStop(0, 'rgba(225,240,235,0.95)'); g.addColorStop(0.28, 'rgba(200,225,225,0.75)'); g.addColorStop(0.32, 'rgba(120,170,180,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(0, 0, W, W);
  let ziarno = 77; const los = () => (ziarno = (ziarno * 16807 + 11) % 2147483647) / 2147483647;
  for (let i = 0; i < 14; i++) { const x = i * 40 + los() * 20 - 10, h = 120 + los() * 120; c.fillStyle = 'rgba(8,20,22,0.75)'; c.beginPath(); c.moveTo(x - 28, 400); c.lineTo(x, 400 - h); c.lineTo(x + 28, 400); c.fill(); }
  for (let i = 0; i < 9; i++) { const y = 330 + los() * 160, x = los() * W, w = 120 + los() * 120; g = c.createRadialGradient(x, y, 0, x, y, w); g.addColorStop(0, 'rgba(120,170,165,0.20)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, W, W); }
  const tlo = new T.CanvasTexture(cv); tlo.colorSpace = T.SRGBColorSpace; s.background = tlo;
  s.add(new T.HemisphereLight('#a9c6d8', '#3a4a3a', 1.25));
  const przod = new T.DirectionalLight('#ffb46a', 2.4); przod.position.set(-3, 2.6, 4); const tyl = new T.DirectionalLight('#a8d4ff', 2.6); tyl.position.set(4, 5, -4); s.add(przod, tyl);
  const m = new T.Mesh(geo, P.MAT); m.rotation.y = o.ry ?? 0.6; m.position.y = 1; s.add(m); m.updateMatrixWorld(true);
  const b = new T.Box3().setFromObject(m), sr = b.getCenter(new T.Vector3()), w = b.getSize(new T.Vector3()), kam = new T.PerspectiveCamera(30, 1, 0.1, 100), d = Math.max(w.x, w.y, w.z * 0.7) * (o.odl ?? 1.75);
  sr.y += w.y * (o.dy ?? 0); kam.position.set(sr.x, sr.y + d * (o.wys ?? 0.22), sr.z + d); kam.lookAt(sr);
  P.NOC.value = 0.5; r.render(s, kam); r.render(s, kam);
  const w2 = document.createElement('canvas'); w2.width = w2.height = R; const c2 = w2.getContext('2d'); c2.imageSmoothingQuality = 'high'; c2.drawImage(r.domElement, 0, 0, R, R);
  g = c2.createRadialGradient(R / 2, R / 2, R * 0.31, R / 2, R / 2, R * 0.73); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.65)'); c2.fillStyle = g; c2.fillRect(0, 0, R, R);
  return w2.toDataURL('image/jpeg', 0.9);
};
