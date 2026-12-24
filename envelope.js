import * as THREE from "./three.module.min.js";

const box = document.getElementById("env");
const canvas = document.getElementById("envCanvas");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const api = window.invite;
const VW = () => box.clientWidth || window.innerWidth;
const VH = () => box.clientHeight || window.innerHeight;
const DBG = null;

let gl = null;
try { gl = canvas.getContext("webgl2", { antialias: true, alpha: true }) || canvas.getContext("webgl", { antialias: true, alpha: true }); } catch (e) {}
if (!gl) {
  box.classList.add("flat");
  box.addEventListener("click", () => { api.startMusic(); api.reveal(0); box.classList.add("fade"); setTimeout(() => box.remove(), 1200); }, { once: true });
} else {
  start();
}

function heightToNormal(src, strength) {
  const w = src.width, h = src.height;
  const d = src.getContext("2d").getImageData(0, 0, w, h).data;
  const out = document.createElement("canvas");
  out.width = w; out.height = h;
  const ctx = out.getContext("2d");
  const img = ctx.createImageData(w, h);
  const H = (x, y) => d[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength;
    const dy = (H(x, y + 1) - H(x, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1);
    const i = (y * w + x) * 4;
    img.data[i] = (-dx / l * .5 + .5) * 255;
    img.data[i + 1] = (dy / l * .5 + .5) * 255;
    img.data[i + 2] = (1 / l * .5 + .5) * 255;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return out;
}

function paperHeight(w, h, seed) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const x = c.getContext("2d");
  x.fillStyle = "#808080"; x.fillRect(0, 0, w, h);
  let s = seed;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < w * h / 6; i++) {
    const v = 110 + r() * 40 | 0;
    x.fillStyle = `rgb(${v},${v},${v})`;
    x.fillRect(r() * w, r() * h, 1 + r() * 1.5, 1 + r() * 1.5);
  }
  x.globalAlpha = .12;
  for (let i = 0; i < 260; i++) {
    const v = r() < .5 ? 60 : 200;
    x.strokeStyle = `rgb(${v},${v},${v})`;
    x.lineWidth = .6 + r();
    x.beginPath();
    const px = r() * w, py = r() * h, a = r() * Math.PI, len = 6 + r() * 26;
    x.moveTo(px, py);
    x.quadraticCurveTo(px + Math.cos(a) * len * .5 + r() * 4, py + Math.sin(a) * len * .5, px + Math.cos(a) * len, py + Math.sin(a) * len);
    x.stroke();
  }
  x.globalAlpha = 1;
  x.filter = "blur(.6px)";
  x.drawImage(c, 0, 0);
  x.filter = "none";
  return c;
}

function emblem(x, cx, cy, s) {
  x.save();
  x.translate(cx, cy);
  x.scale(s, s);
  x.lineCap = "round"; x.lineJoin = "round";
  x.beginPath(); x.ellipse(0, 0, 46, 62, 0, 0, Math.PI * 2); x.lineWidth = 2.4; x.stroke();
  x.beginPath(); x.ellipse(0, 0, 40, 56, 0, 0, Math.PI * 2); x.lineWidth = 1.2; x.stroke();
  x.lineWidth = 2.2;
  x.stroke(new Path2D("M0 42 C-2 20 2 4 0 -14 M0 24 C-10 20 -19 11 -21 2 C-12 2 -5 8 0 17 M0 7 C10 3 18 -6 20 -15 C11 -14 4 -9 0 0 M0 -14 C-7 -19 -8 -29 0 -38 C8 -29 7 -19 0 -14 M0 -38 C-10 -38 -15 -29 -13 -20 M0 -38 C10 -38 15 -29 13 -20"));
  x.font = "italic 500 15px 'Cormorant Garamond', Georgia, serif";
  x.textAlign = "center";
  x.fillText("В · С", 0, 54);
  x.restore();
}

async function heroTexture() {
  try { await Promise.all([document.fonts.load("300 40px Unbounded"), document.fonts.load("500 12px Unbounded"), document.fonts.load("italic 500 30px 'Cormorant Garamond'")]); } catch (e) {}
  const hero = document.getElementById("hero");
  const hw = hero.offsetWidth, hh = hero.offsetHeight;
  const k = Math.min(2, 2048 / Math.max(hw, hh), Math.max(1.5, devicePixelRatio || 1));
  const c = document.createElement("canvas");
  c.width = Math.round(hw * k); c.height = Math.round(hh * k);
  const x = c.getContext("2d");
  x.scale(k, k);
  x.fillStyle = "#2a050c"; x.fillRect(0, 0, hw, hh);
  const img = new Image();
  img.src = "img/bloom.jpg";
  try {
    await img.decode();
    const sc = Math.max(hw / img.width, hh / img.height);
    x.drawImage(img, (hw - img.width * sc) / 2, (hh - img.height * sc) / 2, img.width * sc, img.height * sc);
  } catch (e) {}
  const g = x.createLinearGradient(0, 0, 0, hh);
  g.addColorStop(0, "rgba(20,2,6,.25)"); g.addColorStop(.3, "rgba(20,2,6,.05)"); g.addColorStop(.6, "rgba(20,2,6,.35)"); g.addColorStop(1, "rgba(20,2,6,.85)");
  x.fillStyle = g; x.fillRect(0, 0, hw, hh);
  hero.classList.add("measure");
  const hr = hero.getBoundingClientRect();
  const walker = document.createTreeWalker(hero.querySelector(".box"), NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const text = n.textContent;
    if (!text.trim()) continue;
    const el = n.parentElement;
    const cs = getComputedStyle(el);
    if (cs.display === "none") continue;
    x.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    x.fillStyle = cs.color;
    x.textAlign = "left";
    x.textBaseline = "alphabetic";
    const ls = parseFloat(cs.letterSpacing) || 0;
    if ("letterSpacing" in x) x.letterSpacing = ls + "px";
    const up = cs.textTransform === "uppercase";
    const m = x.measureText("Hg");
    const asc = m.fontBoundingBoxAscent || parseFloat(cs.fontSize) * .9;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (!ch.trim()) continue;
      range.setStart(n, i); range.setEnd(n, i + 1);
      const r = range.getBoundingClientRect();
      if (!r.width) continue;
      x.fillText(up ? ch.toUpperCase() : ch, r.left - hr.left, r.top - hr.top + asc);
    }
    if ("letterSpacing" in x) x.letterSpacing = "0px";
  }
  hero.classList.remove("measure");
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return { tex: t, hw, hh, cx: hr.left + hr.width / 2 };
}

function roundedV(shape, ax, ay, cx, cy, bx, by, r) {
  const l1 = Math.hypot(cx - ax, cy - ay), l2 = Math.hypot(bx - cx, by - cy);
  const p1 = [cx - (cx - ax) / l1 * r, cy - (cy - ay) / l1 * r];
  const p2 = [cx + (bx - cx) / l2 * r, cy + (by - cy) / l2 * r];
  shape.lineTo(p1[0], p1[1]);
  shape.quadraticCurveTo(cx, cy, p2[0], p2[1]);
}

async function start() {
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, .1, 200);

  const hemi = new THREE.HemisphereLight(0xffe7ea, 0x2a0610, .9);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff1ea, 2.2);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -.0006;
  key.shadow.normalBias = .02;
  key.shadow.radius = 9;
  key.shadow.blurSamples = 16;
  scene.add(key, key.target);
  const rim = new THREE.PointLight(0xff9fb0, 18, 40, 2);
  scene.add(rim);

  const paperH = paperHeight(512, 512, 7);
  const paperN = new THREE.CanvasTexture(heightToNormal(paperH, 2.2));
  paperN.wrapS = paperN.wrapT = THREE.RepeatWrapping;

  const mat = (color, extra = {}) => new THREE.MeshPhysicalMaterial(Object.assign({
    color, roughness: .62, metalness: 0, sheen: .6, sheenColor: new THREE.Color(0xff8fa6), sheenRoughness: .55,
    normalMap: paperN, normalScale: new THREE.Vector2(.45, .45)
  }, extra));

  const env = new THREE.Group();
  const body = new THREE.Group();
  env.add(body);
  scene.add(env);

  let W = 10, H = 10, parts = {}, letter, flapPivot, flapMesh, letterMat;
  const yOf = p => 5 - p / 844 * 10;

  async function build() {
    body.clear();
    if (flapPivot) env.remove(flapPivot);
    if (letter) env.remove(letter);
    const a = VW() / VH();
    H = 10.25; W = Math.max(H * a, 10 * 390 / 844) * 1.025;
    const half = W / 2, top = H / 2, bot = -H / 2;
    const side = top - 3.55 * H / 10, vY = top - 5.95 * H / 10, bY = vY - .12;

    const ext = (shape, depth, bevel) => {
      const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 24 });
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 3);
      return g;
    };

    const back = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.02, H * 1.02), mat(0x24040b, { roughness: .8 }));
    back.receiveShadow = true;
    paperN.repeat.set(1, 1);
    body.add(back);

    const ht = await heroTexture();
    const u = H / VH();
    const lh = H * .9, lw = ht.hw * u * .9;
    letterMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .7, map: ht.tex, transparent: true });
    const edge = mat(0x3a0812);
    letter = new THREE.Mesh(new THREE.BoxGeometry(lw, lh, .02), [edge, edge, edge, edge, letterMat, edge]);
    const flat = new THREE.Mesh(new THREE.PlaneGeometry(lw, lh), new THREE.MeshBasicMaterial({ map: ht.tex, transparent: true, opacity: 0, toneMapped: false, depthWrite: false }));
    flat.position.z = .012;
    letter.add(flat);
    letter.userData.flat = flat;
    letter.userData.x1 = (ht.cx - VW() / 2) * u;
    letter.castShadow = letter.receiveShadow = true;
    letter.position.set(0, top - .18 - lh / 2, .06);
    letter.userData.y0 = letter.position.y;
    env.add(letter);

    const left = new THREE.Shape();
    left.moveTo(-half, side); left.lineTo(0, vY); left.lineTo(.02, bot); left.lineTo(-half, bot); left.closePath();
    const right = new THREE.Shape();
    right.moveTo(half, side); right.lineTo(0, vY); right.lineTo(-.02, bot); right.lineTo(half, bot); right.closePath();
    const bottom = new THREE.Shape();
    bottom.moveTo(-half, bot - .05);
    roundedV(bottom, -half, bot, 0, bY, half, bot, .32);
    bottom.lineTo(half, bot - .05); bottom.closePath();

    const mL = new THREE.Mesh(ext(left, .03, .025), mat(0x5a0e1c));
    const mR = new THREE.Mesh(ext(right, .03, .025), mat(0x4a0b18));
    const mB = new THREE.Mesh(ext(bottom, .03, .03), mat(0x531020));
    mL.position.z = .16; mR.position.z = .17; mB.position.z = .24;
    [mL, mR, mB].forEach(m => { m.castShadow = m.receiveShadow = true; body.add(m); });

    const fh = top - (vY - .1);
    const flap = new THREE.Shape();
    flap.moveTo(-half, 0); flap.lineTo(half, 0); flap.lineTo(half, side - top);
    roundedV(flap, half, side - top, 0, vY - top - .12, -half, side - top, .36);
    flap.lineTo(-half, side - top); flap.closePath();

    const fc = document.createElement("canvas");
    const fr = 2048 / W;
    fc.width = 2048; fc.height = Math.round(fh * fr);
    const fx = fc.getContext("2d");
    const pat = fx.createPattern(paperH, "repeat");
    pat.setTransform(new DOMMatrix().scale(fr / 170));
    fx.fillStyle = pat;
    fx.fillRect(0, 0, fc.width, fc.height);
    const ec = document.createElement("canvas");
    ec.width = fc.width; ec.height = fc.height;
    const ex = ec.getContext("2d");
    ex.strokeStyle = ex.fillStyle = "#000";
    emblem(ex, fc.width / 2, (top - (side - (side - vY) * .38) ) * fr - 0 , fr * 1.15 / 62);
    fx.filter = "blur(1.4px)";
    fx.globalAlpha = .85;
    fx.drawImage(ec, 0, 0);
    fx.filter = "none"; fx.globalAlpha = 1;
    const flapN = new THREE.CanvasTexture(heightToNormal(fc, 5));
    flapN.repeat.set(1 / W, 1 / fh);
    flapN.offset.set(.5, 1);
    flapN.anisotropy = 8;

    const fg = new THREE.ExtrudeGeometry(flap, { depth: .03, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 3, curveSegments: 32 });
    flapMesh = new THREE.Mesh(fg, mat(0x6a1426, { normalMap: flapN, normalScale: new THREE.Vector2(1, 1), roughness: .52 }));
    flapMesh.castShadow = flapMesh.receiveShadow = true;
    flapPivot = new THREE.Group();
    flapPivot.position.set(0, top, .3);
    flapPivot.add(flapMesh);
    env.add(flapPivot);

    const d = (H / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.aspect = a;
    camera.position.set(0, 0, d);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    camera.userData.d = d;

    key.position.set(-W * .45, H * .7, 14);
    key.target.position.set(0, 0, 0);
    const sc = key.shadow.camera;
    sc.left = -W; sc.right = W; sc.top = H; sc.bottom = -H; sc.near = 1; sc.far = 40;
    sc.updateProjectionMatrix();
    rim.position.set(W * .3, -H * .1, 6);
  }

  function size() {
    renderer.setSize(VW(), VH(), false);
  }

  size();
  await build();
  box.classList.add("ready");

  let tStart = 0, opened = false, pointer = [0, 0], sm = [0, 0], hover = 0, hoverS = 0, lastW = VW(), lastH = VH();
  addEventListener("pointermove", e => {
    pointer = [e.clientX / VW() - .5, e.clientY / VH() - .5];
    hover = e.pointerType === "touch" ? 0 : 1;
  });
  addEventListener("resize", async () => {
    if (opened) { size(); return; }
    if (Math.abs(VW() - lastW) < 2 && Math.abs(VH() - lastH) < 2) return;
    lastW = VW(); lastH = VH();
    size(); await build();
  });

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const ioc = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const ios = t => -(Math.cos(Math.PI * t) - 1) / 2;
  const oc = t => 1 - Math.pow(1 - t, 3);
  const ic = t => t * t * t;
  const back = t => { const c1 = 1.2, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

  let revealed = false;
  function open() {
    if (opened) return;
    opened = true;
    hover = 0;
    api.startMusic();
    box.classList.add("go");
    tStart = performance.now();
  }
  box.addEventListener("click", open);
  box.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });

  const clock = new THREE.Clock();
  function frame() {
    const now = clock.getElapsedTime();
    sm[0] += (pointer[0] - sm[0]) * .05;
    sm[1] += (pointer[1] - sm[1]) * .05;
    hoverS += (hover - hoverS) * .06;
    const d = camera.userData.d;

    if (!opened) {
      env.rotation.y = sm[0] * .12;
      env.rotation.x = sm[1] * .1;
      env.position.z = Math.sin(now * 1.1) * .05;
      flapPivot.rotation.x = -(.05 + Math.sin(now * 1.3) * .012) * hoverS - .004;
      rim.position.x = W * (.3 + sm[0] * .5);
      rim.position.y = H * (-.1 - sm[1] * .6);
      camera.position.set(0, 0, d);
    } else {
      const t = DBG !== null ? DBG : reduced ? 10 : (performance.now() - tStart) / 1000;
      env.rotation.y *= .9; env.rotation.x *= .9;
      const press = Math.sin(Math.PI * seg(t, 0, .4));
      env.position.z = -press * .25;

      const fl = seg(t, .25, 2.15);
      const fa = fl < .12 ? .12 * back(fl / .12) * .5 : .06 + (ios((fl - .12) / .88)) * .94;
      flapPivot.rotation.x = -Math.PI * .985 * clamp(fa);
      flapPivot.visible = fl < .999;

      const pl = oc(seg(t, 1.55, 3.05));
      const lift = H * (VW() > VH() ? .36 : .45);
      letter.position.y = letter.userData.y0 + lift * pl;

      const dr = ic(seg(t, 2.75, 3.95));
      body.position.y = -dr * H * 1.15;

      const fy = ioc(seg(t, 3.2, 4.5));
      const ly = letter.userData.y0 + lift;
      if (t > 3.2) {
        letter.position.y = ly + (0 - ly) * fy;
        letter.position.x = letter.userData.x1 * fy;
        letter.position.z = .06 - .06 * fy + Math.sin(Math.PI * fy) * .9;
      }
      const sc = 1 + (1 / .9 - 1) * fy;
      letter.scale.set(sc, sc, 1);
      letter.userData.flat.material.opacity = ios(seg(t, 3.7, 4.5));

      if (t > 4.5 && !revealed) { revealed = true; api.reveal(true); box.classList.add("fade"); }
      const fo = ios(seg(t, 4.55, 5.1));
      canvas.style.opacity = String(1 - fo);
      if (t > 5.2 && DBG === null) { box.remove(); renderer.dispose(); return; }
    }
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  if (DBG !== null) { opened = true; box.classList.add("go"); }
  requestAnimationFrame(frame);
}
