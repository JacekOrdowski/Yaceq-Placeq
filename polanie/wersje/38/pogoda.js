// Age of Polan: pory dnia i pogoda (tylko wygląd i dźwięk, bez wpływu na walkę i zbieranie).
// Doba trwa DOBA sekund gry: długi dzień, zmierzch, noc z księżycem, świt. Pogoda zmienia się co ODCINEK sekund i zależy
// od krainy (motyw mapy) oraz od numeru mapy, więc po wczytaniu gry jest taka sama.
import * as THREE from '../../../survival/three.module.min.js';

export const DOBA = 600, ODCINEK = 100;
const g01 = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// noc: 0 dzień, 1 noc; zorza: 0–1, czerwone niebo o zmierzchu i o świcie
export function pora(czas) {
  const t = (czas % DOBA) / DOBA;
  return { noc: g01(0.57, 0.68, t) * (1 - g01(0.86, 0.96, t)), zorza: Math.max(g01(0.5, 0.59, t) * (1 - g01(0.62, 0.68, t)), g01(0.87, 0.92, t) * (1 - g01(0.94, 1, t))) };
}
// szanse na pogodę w krainach: [rodzaj, szansa]
const SZANSE = {
  lato: [['deszcz', 0.15], ['burza', 0.05], ['mgla', 0.07]], puszcza: [['deszcz', 0.17], ['burza', 0.05], ['mgla', 0.15]],
  bagno: [['deszcz', 0.16], ['burza', 0.05], ['mgla', 0.24]], zima: [['snieg', 0.42], ['zamiec', 0.1], ['mgla', 0.06]], piasek: [['pyl', 0.16]],
};
function rodzajPogody(seed, nr, motyw) {
  if (nr < 2) return null; // początek gry zawsze pogodny
  let n = (Math.imul(seed | 0, 374761393) + Math.imul(nr, 668265263)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); n = Math.imul(n ^ (n >>> 15), 2246822519);
  let x = ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  for (const [r, s] of SZANSE[motyw] || []) { if (x < s) return r; x -= s; }
  return null;
}
// { rodzaj, sila }: siła rośnie i maleje płynnie; dwa takie same odcinki z rzędu łączą się w jeden dłuższy
export function pogoda(czas, seed, motyw) {
  const nr = Math.floor(czas / ODCINEK), t = czas - nr * ODCINEK, r = rodzajPogody(seed, nr, motyw);
  if (!r) return { rodzaj: null, sila: 0 };
  const przed = rodzajPogody(seed, nr - 1, motyw) === r ? 1 : g01(0, 14, t), po = rodzajPogody(seed, nr + 1, motyw) === r ? 1 : 1 - g01(ODCINEK - 14, ODCINEK, t);
  return { rodzaj: r, sila: Math.min(przed, po) };
}

// ---------- krople i płatki: pudełko wokół środka widoku, wszystko liczy karta graficzna ----------
const ILE = 1700;
const ZAWIJANIE = `uniform float uT; uniform vec3 uC; uniform float uB; uniform float uWys; attribute vec3 los;
vec3 miejsce(float szyb, vec2 wiatr) {
  float y = fract(los.y - uT * szyb / uWys);
  vec2 q = (fract(los.xz + wiatr * (1.0 - y) - uC.xz / uB) - 0.5) * uB + uC.xz;
  return vec3(q.x, y * uWys, q.y);
}`;
function losy(naJeden) {
  const a = new Float32Array(ILE * naJeden * 3);
  for (let i = 0; i < ILE; i++) { const l = [Math.random(), Math.random(), Math.random()]; for (let k = 0; k < naJeden; k++) a.set(l, (i * naJeden + k) * 3); }
  return a;
}
const uniformy = () => ({ uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uB: { value: 40 }, uWys: { value: 16 }, uSila: { value: 0 }, uJasn: { value: 1 }, uSkala: { value: 600 }, uWiatr: { value: 0 }, uKolor: { value: new THREE.Color('#ffffff') } });
export const DESZCZ = (() => {
  const g = new THREE.BufferGeometry(), kon = new Float32Array(ILE * 2);
  for (let i = 0; i < ILE; i++) kon[i * 2 + 1] = 1;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ILE * 6), 3));
  g.setAttribute('los', new THREE.BufferAttribute(losy(2), 3)); g.setAttribute('kon', new THREE.BufferAttribute(kon, 1));
  const m = new THREE.ShaderMaterial({ uniforms: uniformy(), transparent: true, depthWrite: false,
    vertexShader: ZAWIJANIE + `attribute float kon; varying float vA; uniform float uSila;
      void main() { vec3 p = miejsce(17.0, vec2(0.05, 0.02)); p += kon * vec3(-0.07, 0.75, -0.03); vA = (0.14 + 0.5 * kon) * step(los.x * 0.999, uSila); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying float vA; uniform float uJasn; uniform vec3 uKolor; void main() { gl_FragColor = vec4(uKolor * uJasn, vA); }` });
  m.uniforms.uKolor.value.set('#cfe2ee');
  const o = new THREE.LineSegments(g, m); o.frustumCulled = false; o.renderOrder = 6; o.visible = false; return o;
})();
export const SNIEG = (() => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ILE * 3), 3)); g.setAttribute('los', new THREE.BufferAttribute(losy(1), 3));
  const m = new THREE.ShaderMaterial({ uniforms: uniformy(), transparent: true, depthWrite: false,
    vertexShader: ZAWIJANIE + `uniform float uSkala; uniform float uSila; uniform float uWiatr; varying float vA;
      void main() { vec3 p = miejsce(1.3 + uWiatr * 2.5, vec2(0.12 + uWiatr * 1.3, 0.05 + uWiatr * 0.5)); p.x += sin(uT * 1.3 + los.z * 40.0) * 0.35; p.z += cos(uT * 1.1 + los.x * 40.0) * 0.35;
        vec4 mv = viewMatrix * vec4(p, 1.0); vA = step(los.x * 0.999, uSila) * 0.9; gl_PointSize = (0.09 + 0.09 * fract(los.z * 7.0)) * uSkala / max(0.1, -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying float vA; uniform float uJasn; uniform vec3 uKolor; void main() { float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.15, d) * vA; if (a < 0.02) discard; gl_FragColor = vec4(uKolor * uJasn, a); }` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 6; o.visible = false; return o;
})();
// kam: { x, z, d }; skala: piksele na kratkę w odległości 1; P: wynik pogoda()
export function ustawOpad(P, kam, t, skala, noc) {
  const blisko = 1 - g01(48, 72, kam.d), des = P.rodzaj === 'deszcz' || P.rodzaj === 'burza', sni = P.rodzaj === 'snieg' || P.rodzaj === 'zamiec' || P.rodzaj === 'pyl';
  for (const [o, jest] of [[DESZCZ, des], [SNIEG, sni]]) {
    const moc = { deszcz: 0.7, burza: 1, snieg: 0.7, zamiec: 1, pyl: 0.6 }[P.rodzaj] || 0, s = jest ? P.sila * blisko * moc : 0;
    o.visible = s > 0.01; if (!o.visible) continue;
    const u = o.material.uniforms;
    u.uT.value = t; u.uC.value.set(kam.x, 0, kam.z); u.uB.value = Math.max(24, kam.d * 1.7); u.uWys.value = Math.max(12, kam.d * 0.75);
    u.uSila.value = s; u.uJasn.value = 1 - 0.45 * noc; u.uSkala.value = skala; u.uWiatr.value = P.rodzaj === 'zamiec' || P.rodzaj === 'pyl' ? 1 : 0;
    if (o === SNIEG) u.uKolor.value.set(P.rodzaj === 'pyl' ? '#d9bd84' : '#ffffff');
  }
}

// ---------- kolory światła ----------
const K = (...l) => l.map(k => new THREE.Color(k));
const [SL_DZIEN, SL_ZORZA, SL_NOC] = K('#fff4dc', '#ffa05c', '#c6d2ee'), [NI_DZIEN, NI_ZORZA, NI_NOC] = K('#f4f8ff', '#ffd2b0', '#8fa3cc'), [ZI_DZIEN, ZI_NOC] = K('#6b8f4e', '#3a4a50');
const [MG_ZORZA, MG_NOC, MG_DESZCZ] = K('#d8a283', '#1a2d40', '#8fa0a8');
const NIEBO = { gora: K('#6fb6ea', '#6a6f9c', '#0a1526', '#76868f'), srodek: K('#a9d6f2', '#e0977a', '#13253a', '#97a5ab'), dol: K('#e3f1f7', '#ffd3a0', '#24405a', '#b9c3c6') };
const T1 = new THREE.Color();
const mieszaj = (cel, dzien, zorza, noc, z, n) => cel.copy(dzien).lerp(zorza, z * (1 - n * 0.6)).lerp(noc, n);
// ustawia światła i mgłę; zwraca, jak jasno jest (0–1), do cząstek i chmur. blysk: 0–1 (błyskawica)
export function ustawSwiatlo(slonce, niebo, mgla, kolMgly, { noc, zorza }, P, blysk) {
  const zach = ({ deszcz: 0.6, burza: 1, snieg: 0.35, zamiec: 0.8, mgla: 0.45, pyl: 0.4 }[P.rodzaj] || 0) * P.sila;
  // słońce gaśnie w połowie zmierzchu, potem wschodzi księżyc (z drugiej strony)
  const ksiezyc = noc > 0.5, f = Math.abs(noc - 0.5) * 2;
  if (ksiezyc) slonce.color.copy(SL_NOC); else slonce.color.copy(SL_DZIEN).lerp(SL_ZORZA, Math.max(zorza, noc * 2));
  slonce.intensity = (ksiezyc ? 0.95 * f : 1.7 * f) * (1 - 0.5 * zach) + blysk * 1.5;
  mieszaj(niebo.color, NI_DZIEN, NI_ZORZA, NI_NOC, zorza, noc); niebo.groundColor.copy(ZI_DZIEN).lerp(ZI_NOC, noc);
  niebo.intensity = 1.05 + 0.25 * (1 - f) - 0.13 * noc - 0.12 * zach + blysk * 1.6;
  T1.set(kolMgly); mieszaj(mgla.color, T1, MG_ZORZA, MG_NOC, zorza, noc); mgla.color.lerp(MG_DESZCZ, zach * 0.55 * (1 - noc));
  if (blysk) mgla.color.lerp(NI_DZIEN, blysk * 0.5);
  return 1 - 0.5 * noc - 0.15 * zach;
}
// niebo malowane na małym płótnie: od góry do horyzontu; zwraca true, gdy trzeba je wysłać do karty graficznej
let ostNiebo = '';
export function malujNiebo(cv, { noc, zorza }, P) {
  const zach = P.rodzaj && P.rodzaj !== 'pyl' ? P.sila * 0.7 * (1 - noc) : 0, klucz = [noc, zorza, zach].map(v => Math.round(v * 40)).join();
  if (klucz === ostNiebo) return false; ostNiebo = klucz;
  const c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 0, cv.height), k = new THREE.Color();
  for (const [m, n] of [[0, 'gora'], [0.6, 'srodek'], [1, 'dol']]) { const [d, z, nn, des] = NIEBO[n]; mieszaj(k, d, z, nn, zorza, noc); k.lerp(des, zach); g.addColorStop(m, '#' + k.getHexString()); }
  c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.height); return true;
}

// ---------- plamy ciepłego światła na ziemi (okna, ogniska, pochodnie) ----------
const MAKS_PLAM = 220;
export const PLAMY = (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'), g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.55)'); g.addColorStop(0.7, 'rgba(255,255,255,0.14)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), color: '#ff9440', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const o = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), m, MAKS_PLAM); o.count = 0; o.frustumCulled = false; o.renderOrder = 2; o.visible = false; return o;
})();
const M = new THREE.Matrix4();
// lista: [x, z, promień]; każde światło trochę migocze
export function ustawPlamy(lista, sila, t) {
  PLAMY.visible = sila > 0.02 && lista.length > 0; if (!PLAMY.visible) return;
  const n = Math.min(MAKS_PLAM, lista.length);
  for (let i = 0; i < n; i++) { const [x, z, r] = lista[i], s = r * (1 + 0.035 * Math.sin(t * 7 + x * 3) + 0.03 * Math.sin(t * 11.3 + z * 5)); M.makeScale(s, 1, s); M.setPosition(x, 0.034, z); PLAMY.setMatrixAt(i, M); }
  PLAMY.count = n; PLAMY.instanceMatrix.needsUpdate = true; PLAMY.material.opacity = 0.62 * sila;
}
