/* =========================================================
   LABORATÓRIO 3D — OBJETOS REAIS, PETS (RAÇAS) & ARTE 3D
   ========================================================= */
(() => {
  const c = $('lab');

  // Helper para unir múltiplas geometrias em um único BufferGeometry (compatível com impressão, wireframe e STL)
  function addPart(parts, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'XYZ'));
    m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz));
    geo.applyMatrix4(m);
    parts.push(geo);
  }

  function mergeGeos(list) {
    const arr = list.map(g => {
      if (!g.attributes.normal) g.computeVertexNormals();
      return g.index ? g.toNonIndexed() : g;
    });
    let total = 0;
    arr.forEach(g => total += g.attributes.position.count);
    const pos = new Float32Array(total * 3);
    const norm = new Float32Array(total * 3);
    let off = 0;
    arr.forEach(g => {
      const p = g.attributes.position.array;
      const n = g.attributes.normal.array;
      pos.set(p, off);
      norm.set(n, off);
      off += p.length;
      g.dispose();
    });
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    return out;
  }

  // Categorias e presets: [categoria, tipo, alt, lar, top, bas, tor, cur, gom, amp, ond, esp]
  const PRESETS = {
    // Objetos reais
    'Caneca / Copo':   ['reais', 'caneca',     2.6, 1.05, 1.02, 0.96, 0.0,  0.04, 16, 0.03, 0, 0.4],
    'Suporte Headset': ['reais', 'headset',    3.8, 1.1,  1.0,  1.15, 0.0,  0.1,  12, 0.0,  0, 0.4],
    'Suporte Celular': ['reais', 'suporte',    2.6, 1.15, 1.0,  1.0,  0.0,  0.15, 6,  0.04, 0, 0.45],
    'Vaso com Prato':  ['reais', 'vaso_prato', 2.8, 1.1,  1.12, 0.8,  0.6,  0.18, 12, 0.08, 0, 0.4],
    'Luminária Mesa':  ['reais', 'luminaria',  3.9, 1.05, 0.72, 1.0,  2.0,  0.32, 14, 0.12, 4, 0.4],
    'Suporte Controle':['reais', 'controle',   2.5, 1.2,  1.0,  1.1,  0.0,  0.1,  8,  0.0,  0, 0.42],
    'Porta-canetas':   ['reais', 'porta',      2.5, 0.98, 1.0,  0.96, 0.0,  0.0,  8,  0.06, 0, 0.4],
    'Engrenagem':      ['reais', 'gear',       0.85,1.45, 1.0,  1.0,  0.0,  0.0,  12, 0.24, 0, 0.38],
    // Pets
    'Escultura Cachorro': ['pets', 'cachorro', 3.0, 1.0,  1.0,  1.0,  0.0,  0.0,  8,  0.0,  0, 0.4],
    // Decoração & Arte
    'Vaso Espiral':    ['arte',  'cilindro',   3.6, 1.0,  0.85, 0.9,  2.6,  0.35, 8,  0.16, 0, 0.4],
    'Troféu / Taça':   ['arte',  'taca',       3.8, 1.05, 1.3,  0.95, 0.6,  0.3,  10, 0.1,  0, 0.35],
    'Cristal / Gema':  ['arte',  'cristal',    3.4, 1.15, 0.5,  0.6,  0.3,  0.25, 7,  0.22, 2, 0.4],
    'Escultura Nó 3D': ['arte',  'no',         2.8, 1.15, 1.0,  1.0,  0.0,  0.0,  6,  0.14, 0, 0.34]
  };

  // 8 raças configuradas para carregar modelos .STL reais de modelos/<slug>.stl + 3 acessórios 3D prontos
  const RACAS_STL = [
    ['Bulldog Francês', 'bulldog-frances'],
    ['Golden Retriever', 'golden-retriever'],
    ['Salsicha', 'salsicha'],
    ['Poodle', 'poodle'],
    ['Husky Siberiano', 'husky-siberiano'],
    ['Pug', 'pug'],
    ['Shih-tzu', 'shih-tzu'],
    ['Vira-lata Caramelo', 'vira-lata-caramelo']
  ];
  const PET_ITENS = ['Osso / Tag 3D', 'Patinha 3D', 'Comedouro Pet'];
  const stlCache = {};
  const reliefCache = {};
  let petModo = 'raca'; // 'raca' | 'acessorio'
  let racaSel = RACAS_STL[0]; // [nome, slug]
  let petItemAtual = PET_ITENS[0];
  let petCorCustom = false;

  const RELIEF_SEG = 96;
  function ensurePetRelief(slug, onReady) {
    if (reliefCache[slug]) { if (onReady) onReady(reliefCache[slug]); return reliefCache[slug]; }
    const dataUrl = window.PETS_IMG && window.PETS_IMG[slug];
    if (!dataUrl) return null;
    const img = new Image();
    img.onload = () => {
      const sz = RELIEF_SEG + 1;
      const cv = document.createElement('canvas');
      cv.width = sz; cv.height = sz;
      const cx = cv.getContext('2d');
      cx.drawImage(img, 0, 0, sz, sz);
      const px = cx.getImageData(0, 0, sz, sz).data;
      const lum = new Float32Array(sz * sz);
      const dist = new Float32Array(sz * sz);

      // 1. Máscara de silhueta + luminância (remove 100% do fundo preto)
      for (let i = 0; i < sz * sz; i++) {
        const l = (px[i * 4] * 0.299 + px[i * 4 + 1] * 0.587 + px[i * 4 + 2] * 0.114) / 255;
        lum[i] = l;
        dist[i] = l > 0.085 ? 999 : 0;
      }

      // 2. Transformada de distância 2D (calcula distância de cada pixel até a borda da silhueta)
      for (let y = 1; y < sz - 1; y++) {
        for (let x = 1; x < sz - 1; x++) {
          const i = y * sz + x;
          if (dist[i] > 0) {
            dist[i] = Math.min(dist[i], dist[i - 1] + 1, dist[i - sz] + 1, dist[i - sz - 1] + 1.41, dist[i - sz + 1] + 1.41);
          }
        }
      }
      for (let y = sz - 2; y >= 1; y--) {
        for (let x = sz - 2; x >= 1; x--) {
          const i = y * sz + x;
          if (dist[i] > 0) {
            dist[i] = Math.min(dist[i], dist[i + 1] + 1, dist[i + sz] + 1, dist[i + sz + 1] + 1.41, dist[i + sz - 1] + 1.41);
          }
        }
      }

      // 3. Suaviza o campo de volume 3D para curvas orgânicas macias
      let smooth = dist.slice();
      for (let pass = 0; pass < 3; pass++) {
        const next = smooth.slice();
        for (let y = 1; y < sz - 1; y++) {
          for (let x = 1; x < sz - 1; x++) {
            const i = y * sz + x;
            if (dist[i] > 0) {
              next[i] = (smooth[i] * 2 + smooth[i - 1] + smooth[i + 1] + smooth[i - sz] + smooth[i + sz]) / 6;
            }
          }
        }
        smooth = next;
      }

      const texCv = document.createElement('canvas');
      texCv.width = 440; texCv.height = 440;
      texCv.getContext('2d').drawImage(img, 0, 0, 440, 440);
      const tex = new THREE.CanvasTexture(texCv);
      tex.anisotropy = 8;
      reliefCache[slug] = { lum, dist: smooth, mask: dist, tex };
      if (onReady) onReady(reliefCache[slug]);
    };
    img.src = dataUrl;
    return null;
  }

  // Constrói escultura 3D fechada (frente + verso inflados organicamente, SEM placa/moldura!)
  function makeSculptedPetGeo(rel, depthScale) {
    const sz = RELIEF_SEG + 1;
    const S = 3.2;
    const pos = [];
    const uvs = [];
    const idx = [];
    const fIdx = new Int32Array(sz * sz).fill(-1);
    const bIdx = new Int32Array(sz * sz).fill(-1);

    const zAt = i => {
      const dNorm = Math.min(1, rel.dist[i] / 13.5);
      const vol = Math.sqrt(dNorm) * 0.56;
      const det = rel.lum[i] * 0.16;
      return (vol + det) * depthScale;
    };

    // Adiciona vértices de frente (+z) e verso (-z) apenas onde há o cachorro
    for (let y = 0; y < sz; y++) {
      for (let x = 0; x < sz; x++) {
        const i = y * sz + x;
        // Inclui pixels internos e a borda imediata (para fechar frente com verso em z=0)
        const has = rel.mask[i] > 0 ||
          (x > 0 && rel.mask[i - 1] > 0) || (x < sz - 1 && rel.mask[i + 1] > 0) ||
          (y > 0 && rel.mask[i - sz] > 0) || (y < sz - 1 && rel.mask[i + sz] > 0);
        if (!has) continue;
        const px = (x / RELIEF_SEG - 0.5) * S;
        const py = (0.5 - y / RELIEF_SEG) * S;
        const u = x / RELIEF_SEG;
        const v = 1 - y / RELIEF_SEG;
        const z = rel.mask[i] > 0 ? zAt(i) : 0;

        fIdx[i] = pos.length / 3;
        pos.push(px, py, z);
        uvs.push(u, v);

        if (z > 0.001) {
          bIdx[i] = pos.length / 3;
          pos.push(px, py, -z * 0.85);
          uvs.push(u, v);
        } else {
          bIdx[i] = fIdx[i]; // borda costurada diretamente em z = 0
        }
      }
    }

    for (let y = 0; y < sz - 1; y++) {
      for (let x = 0; x < sz - 1; x++) {
        const i00 = y * sz + x, i10 = i00 + 1, i01 = i00 + sz, i11 = i01 + 1;
        if (rel.mask[i00] > 0 || rel.mask[i10] > 0 || rel.mask[i01] > 0 || rel.mask[i11] > 0) {
          const fa = fIdx[i00], fb = fIdx[i10], fc = fIdx[i01], fd = fIdx[i11];
          if (fa >= 0 && fb >= 0 && fc >= 0 && fd >= 0) {
            // Frente (+Z)
            idx.push(fa, fc, fb, fb, fc, fd);
            // Verso (-Z, orientação invertida)
            const ba = bIdx[i00], bb = bIdx[i10], bc = bIdx[i01], bd = bIdx[i11];
            idx.push(ba, bb, bc, bb, bd, bc);
          }
        }
      }
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  function parseSTL(buffer) {
    const dv = new DataView(buffer);
    const isBinary = buffer.byteLength > 84 && (84 + dv.getUint32(80, true) * 50 === buffer.byteLength);
    let positions;
    if (isBinary) {
      const count = dv.getUint32(80, true);
      positions = new Float32Array(count * 9);
      let off = 84, p = 0;
      for (let i = 0; i < count; i++) {
        off += 12;
        for (let v = 0; v < 9; v++) { positions[p++] = dv.getFloat32(off, true); off += 4; }
        off += 2;
      }
    } else {
      const text = new TextDecoder().decode(buffer);
      const nums = [];
      const re = /vertex\s+([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)\s+([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)\s+([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)/g;
      let m;
      while ((m = re.exec(text))) nums.push(+m[1], +m[2], +m[3]);
      positions = new Float32Array(nums);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.rotateX(-Math.PI / 2);
    geo.computeBoundingBox();
    const sz = new THREE.Vector3();
    geo.boundingBox.getSize(sz);
    const sc = 3.2 / (Math.max(sz.x, sz.y, sz.z) || 1);
    geo.scale(sc, sc, sc);
    geo.center();
    geo.computeVertexNormals();
    return geo;
  }

  function buildPetGeometry() {
    const escala = +$('pet-tam').value;
    const esp = +$('pet-rob').value;

    if (petModo === 'raca') {
      const cachedStl = stlCache[racaSel[1]];
      if (cachedStl) {
        const g = cachedStl.clone();
        g.scale(escala, escala * esp, escala);
        g.center();
        return { geo: g, relief: null };
      }
      const g = new THREE.CylinderGeometry(1.1, 1.2, 0.18, 32);
      return { geo: g, relief: null };
    }

    const itemNome = petItemAtual;
    const parts = [];
    if (itemNome === 'Osso / Tag 3D') {
      addPart(parts, new THREE.CylinderGeometry(0.32, 0.32, 2.2, 24), 0, 0, 0, 0, 0, Math.PI / 2, 1, 1, 0.45 * esp);
      [[-1.08, 0.28], [-1.08, -0.28], [1.08, 0.28], [1.08, -0.28]].forEach(([x, y]) => {
        addPart(parts, new THREE.CylinderGeometry(0.42, 0.42, 0.32 * esp, 28), x, y, 0, Math.PI / 2, 0, 0);
      });
      addPart(parts, new THREE.TorusGeometry(0.22, 0.065, 12, 24), 0, 0.42, 0);
      const g = mergeGeos(parts);
      g.scale(escala, escala, escala);
      g.center();
      return { geo: g, relief: null };
    } else if (itemNome === 'Patinha 3D') {
      addPart(parts, new THREE.CylinderGeometry(1.55, 1.62, 0.24 * esp, 48), 0, 0, 0);
      addPart(parts, new THREE.TorusGeometry(1.52, 0.06, 12, 48), 0, 0.12 * esp, 0, Math.PI / 2, 0, 0);
      addPart(parts, new THREE.SphereGeometry(0.56, 20, 14), 0, 0.16 * esp, 0.26, 0, 0, 0, 1.15, 0.42 * esp, 0.92);
      [[-0.68, -0.22, 0.3], [-0.26, -0.60, 0.12], [0.26, -0.60, -0.12], [0.68, -0.22, -0.3]].forEach(([x, z, rot]) => {
        addPart(parts, new THREE.SphereGeometry(0.28, 16, 12), x, 0.16 * esp, z, 0, rot, 0, 0.85, 0.42 * esp, 1.15);
      });
      const g = mergeGeos(parts);
      g.scale(escala, escala, escala);
      g.center();
      return { geo: g, relief: null };
    } else {
      const H = 1.15 * esp;
      addPart(parts, new THREE.CylinderGeometry(1.38, 1.68, H, 48, 1, true), 0, 0, 0);
      addPart(parts, new THREE.CylinderGeometry(1.26, 1.05, H * 0.82, 48, 1, true), 0, H * 0.09, 0);
      addPart(parts, new THREE.CylinderGeometry(1.06, 1.06, 0.14, 40), 0, -H * 0.32, 0);
      addPart(parts, new THREE.CylinderGeometry(1.66, 1.68, 0.10, 48), 0, -H * 0.46, 0);
      addPart(parts, new THREE.TorusGeometry(1.32, 0.075, 14, 48), 0, H * 0.5, 0, Math.PI / 2, 0, 0);
      const g = mergeGeos(parts);
      g.scale(escala, escala, escala);
      g.center();
      return { geo: g, relief: null };
    }
  }

  const SLIDER_IDS = ['alt', 'lar', 'top', 'bas', 'tor', 'cur', 'gom', 'amp', 'ond', 'esp'];
  let catAtual = 'reais';
  let modeloAtual = 'Caneca / Copo';
  let racaAtual = 'Bulldog Francês';
  let corAtualHex = CORES[0][1];
  let corAtualNome = CORES[0][0];

  // Gerador de malha orgânica indexada ao longo de uma curva 3D (normais 100% suaves)
  function loftCurve(pts, radiiFn, segU = 20, segV = 16) {
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])));
    const frames = curve.computeFrenetFrames(segU, false);
    const pos = [];
    const idx = [];
    const upRef = new THREE.Vector3(0, 1, 0);
    const altRef = new THREE.Vector3(0, 0, 1);

    for (let i = 0; i <= segU; i++) {
      const t = i / segU;
      const center = curve.getPoint(t);
      const tang = frames.tangents[i].clone().normalize();
      const ref = Math.abs(tang.dot(upRef)) > 0.92 ? altRef : upRef;
      const side = new THREE.Vector3().crossVectors(ref, tang).normalize();
      const up = new THREE.Vector3().crossVectors(tang, side).normalize();
      const [rx, ry] = radiiFn(t);
      for (let j = 0; j < segV; j++) {
        const a = (j / segV) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        pos.push(
          center.x + side.x * ca * rx + up.x * sa * ry,
          center.y + side.y * ca * rx + up.y * sa * ry,
          center.z + side.z * ca * rx + up.z * sa * ry
        );
      }
    }

    for (let i = 0; i < segU; i++) {
      const r0 = i * segV, r1 = (i + 1) * segV;
      for (let j = 0; j < segV; j++) {
        const jn = (j + 1) % segV;
        idx.push(r0 + j, r1 + j, r1 + jn, r0 + j, r1 + jn, r0 + jn);
      }
    }

    const pStart = curve.getPoint(0), pEnd = curve.getPoint(1);
    const iStart = pos.length / 3;
    pos.push(pStart.x, pStart.y, pStart.z);
    const iEnd = pos.length / 3;
    pos.push(pEnd.x, pEnd.y, pEnd.z);
    const lastRing = segU * segV;
    for (let j = 0; j < segV; j++) {
      const jn = (j + 1) % segV;
      idx.push(iStart, jn, j, iEnd, lastRing + j, lastRing + jn);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  try {
    const R = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true });
    R.localClippingEnabled = true;
    R.setPixelRatio(Math.min(devicePixelRatio, 2));

    const S = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(40, 1, .1, 100);
    let camDist = 8.4;
    cam.position.set(0, 2.8, camDist);
    cam.lookAt(0, 0, 0);

    const corte = new THREE.Plane(new THREE.Vector3(0, -1, 0), 20);
    const mat = new THREE.MeshStandardMaterial({
      color: corAtualHex, roughness: .42, metalness: .15,
      side: THREE.DoubleSide, flatShading: true, clippingPlanes: [corte]
    });

    const peca = new THREE.Mesh(new THREE.BufferGeometry(), mat);
    const petDetails = new THREE.Group();
    const matOlho = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: .08, metalness: .25, clippingPlanes: [corte] });
    const matBrilho = new THREE.MeshBasicMaterial({ color: 0xffffff, clippingPlanes: [corte] });
    const matNariz = new THREE.MeshStandardMaterial({ color: 0x181818, roughness: .22, metalness: .12, clippingPlanes: [corte] });
    const matLingua = new THREE.MeshStandardMaterial({ color: 0xff6b8b, roughness: .35, metalness: .05, clippingPlanes: [corte] });
    const matColeira = new THREE.MeshStandardMaterial({ color: 0x1d1d1d, roughness: .42, metalness: .15, clippingPlanes: [corte] });
    const matMedalha = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: .22, metalness: .82, clippingPlanes: [corte] });

    const base = new THREE.GridHelper(6, 12, 0x777777, 0x2b2b2b);
    const laserMat = new THREE.MeshBasicMaterial({ color: 0xc6ff00, side: THREE.DoubleSide, transparent: true, opacity: .88 });
    const laserRing = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.65, 48), laserMat);
    laserRing.rotation.x = -Math.PI / 2;
    laserRing.visible = false;

    const G = new THREE.Group();
    G.add(peca, petDetails, base, laserRing);

    // Iluminação de estúdio equilibrada (sem estourar o brilho na testa)
    const luzKey = new THREE.DirectionalLight(0xfffaf0, .92); luzKey.position.set(4, 6, 5);
    const luzFill = new THREE.DirectionalLight(0xd8e8ff, .42); luzFill.position.set(-5, 3, 4);
    const luzRim = new THREE.DirectionalLight(0xc6ff00, .35); luzRim.position.set(-3, 4, -5);
    S.add(G, luzKey, luzFill, luzRim, new THREE.HemisphereLight(0xffffff, 0x222222, .48));

    function clearPetDetails() {
      while (petDetails.children.length) {
        const ch = petDetails.children.pop();
        if (ch.geometry) ch.geometry.dispose();
        if (ch.children && ch.children.length) {
          ch.traverse(o => { if (o.geometry) o.geometry.dispose(); });
        }
      }
    }

    function buildPetDetails(meta) {
      clearPetDetails();
      const { d, estilo, escala, esp, chanfro, center, baseTopY, comBase, comColeira } = meta;

      const root = new THREE.Group();
      root.scale.set(escala, escala, escala);
      root.position.set(-center.x, -center.y, -center.z);

      // Base expositora escura elegante e proporcional com filete verde-limão
      if (comBase) {
        const xs = d.pts.map(p => p[0]);
        const span = Math.max(...xs) - Math.min(...xs);
        const rxBase = Math.max(1.15, span * 0.56);
        const matBase = new THREE.MeshStandardMaterial({ color: 0x181818, roughness: .55, metalness: .15, clippingPlanes: [corte] });
        const matRim = new THREE.MeshStandardMaterial({ color: 0xc6ff00, roughness: .35, metalness: .2, clippingPlanes: [corte] });
        const plinth = new THREE.Mesh(new THREE.CylinderGeometry(rxBase, rxBase * 1.06, 0.20, 40), matBase);
        plinth.scale.set(1, 1, 0.52);
        plinth.position.set(0, 0.10, 0);
        root.add(plinth);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(rxBase * 0.99, 0.022, 10, 48), matRim);
        rim.rotation.x = Math.PI / 2;
        rim.scale.set(1, 0.52, 1);
        rim.position.set(0, 0.20, 0);
        root.add(rim);
      }

      // Detalhes em alto-relevo nos dois lados da estátua sólida (olho, nariz e coleira)
      if (estilo === 'solida') {
        const halfZ = esp / 2 + Math.min(chanfro, esp * 0.42);
        [-1, 1].forEach(side => {
          const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 16), matOlho);
          eye.rotation.x = Math.PI / 2;
          eye.position.set(d.eye[0], d.eye[1] + baseTopY, side * (halfZ + 0.01));
          root.add(eye);
        });

        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 10), matNariz);
        nose.position.set(d.nose[0], d.nose[1] + baseTopY, 0);
        nose.scale.set(1.1, 0.85, (halfZ + 0.02) / 0.068);
        root.add(nose);

        if (comColeira && d.collar) {
          const [p1, p2] = d.collar;
          const dx = p2[0] - p1[0], dy = p2[1] - p1[1];
          const len = Math.hypot(dx, dy);
          const ang = Math.atan2(dy, dx);
          const col = new THREE.Mesh(new THREE.BoxGeometry(len * 1.06, 0.09, halfZ * 2 + 0.08), matColeira);
          col.position.set((p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2 + baseTopY, 0);
          col.rotation.z = ang;
          root.add(col);

          const tag = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 16), matMedalha);
          tag.rotation.x = Math.PI / 2;
          tag.position.set(p2[0] + 0.02, p2[1] + baseTopY - 0.07, halfZ + 0.04);
          root.add(tag);
        }
      }

      petDetails.add(root);
    }

    let minY = -1.5, maxY = 1.5;
    let inicioPrint = null;
    let inicioImgPrint = null;
    let ant = null, ry = 0.25, rx = 0.15;

    function usandoImagemPet() {
      return catAtual === 'pets' && petModo === 'raca' && !stlCache[racaSel[1]];
    }

    function atualizarPetStage() {
      const emImg = usandoImagemPet();
      $('pet-stage').hidden = !emImg;
      if (!emImg) {
        inicioImgPrint = null;
        $('pet-laser').hidden = true;
        return;
      }
      const slug = racaSel[1];
      const img = $('pet-img');
      const srcData = (window.PETS_IMG && window.PETS_IMG[slug]) || `modelos/img/${slug}.jpg`;
      if (img.src !== srcData) img.src = srcData;

      const sc = +$('pet-tam').value;
      const rob = +$('pet-rob').value;
      $('pet-stage-inner').style.transform = `scale(${(sc * 0.96).toFixed(2)}, ${(sc * (0.85 + rob * 0.15)).toFixed(2)})`;

      const tint = $('pet-tint');
      if (!petCorCustom || corAtualHex.toLowerCase() === '#ffffff' || corAtualHex.toLowerCase() === '#c8ced6') {
        tint.style.opacity = '0';
      } else {
        tint.style.background = corAtualHex;
        tint.style.opacity = '0.82';
      }

      const cmH = Math.round(16 * sc * (0.85 + rob * 0.15));
      const cmW = Math.round(12 * sc);
      const peso = Math.round(85 * sc * sc);
      const mins = Math.round(peso * 2.9);
      const h = Math.floor(mins / 60), m = mins % 60;
      const acabExtra = $('lab-acab').value === 'silk' ? 14 : $('lab-acab').value === 'petg' ? 10 : 0;
      const preco = Math.round((44 + peso * 0.48 + acabExtra) * 10) / 10;
      $('t-dim').textContent = `${cmW} × ${cmW} × ${cmH} cm`;
      $('t-peso').textContent = `${peso} g`;
      $('t-tempo').textContent = `${h}h ${m}m`;
      $('t-preco').textContent = brl(preco);
    }

    $('pet-stage').addEventListener('pointermove', e => {
      if (!usandoImagemPet()) return;
      const r = $('pet-stage').getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      const sc = +$('pet-tam').value * 0.96;
      $('pet-stage-inner').style.transform = `rotateY(${(nx * 20).toFixed(1)}deg) rotateX(${(-ny * 14).toFixed(1)}deg) scale(${sc.toFixed(2)})`;
    });
    $('pet-stage').addEventListener('pointerleave', () => { if (usandoImagemPet()) atualizarPetStage(); });

    function mountReliefOverlay() {
      clearPetDetails();
      mat.map = null;
      mat.needsUpdate = true;
    }

    function iniciarImpressao() {
      if (usandoImagemPet()) {
        inicioImgPrint = performance.now();
        $('pet-laser').hidden = false;
        $('pet-stage-inner').style.clipPath = 'inset(100% 0 0 0)';
        return;
      }
      inicioPrint = performance.now();
      corte.constant = minY;
      laserRing.visible = true;
    }

    function buildParamCylinder(H, L, top, bas, tor, cur, gom, amp, ond, openEnded = true) {
      const segR = Math.max(36, gom * 4);
      const g = new THREE.CylinderGeometry(1, 1, H, segR, 56, openEnded);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const h = y / H + 0.5;
        const a = Math.atan2(z, x);
        const dist = Math.hypot(x, z);
        if (dist < 0.001) continue;
        const perfil = bas * (1 - h) + top * h;
        const bojo = 1 + cur * Math.sin(h * Math.PI);
        const onda = ond > 0 ? (1 + 0.08 * Math.sin(h * Math.PI * ond)) : 1;
        const flute = 1 + amp * Math.cos(gom * a);
        const r = L * perfil * bojo * onda * flute * dist;
        const b = a + tor * h;
        p.setXYZ(i, r * Math.cos(b), y, r * Math.sin(b));
      }
      return g;
    }

    function buildGeometry() {
      const tipo = PRESETS[modeloAtual][1];
      const H = +$('alt').value;
      const L = +$('lar').value;
      const top = +$('top').value;
      const bas = +$('bas').value;
      const tor = +$('tor').value;
      const cur = +$('cur').value;
      const gom = Math.round(+$('gom').value);
      const amp = +$('amp').value;
      const ond = +$('ond').value;
      const esp = +$('esp').value;

      let g;

      if (tipo === 'cachorro') {
        const res = buildPetGeometry();
        g = res.geo;
        mountReliefOverlay(res.relief);
      } else {
        mountReliefOverlay(null);
      }
      if (tipo === 'cachorro') {
        // já construído acima
      } else if (tipo === 'caneca') {
        const parts = [];
        const body = buildParamCylinder(H, L, top, bas, tor, cur, gom, amp, ond, true);
        parts.push(body);
        // Fundo fechado
        addPart(parts, new THREE.CylinderGeometry(L * bas, L * bas * 0.96, 0.16, Math.max(24, gom * 3)), 0, -H / 2 + 0.08, 0);
        // Borda arredondada superior
        addPart(parts, new THREE.TorusGeometry(L * top, 0.075, 10, Math.max(28, gom * 3)), 0, H / 2, 0, Math.PI / 2, 0, 0);
        // Alça ergonômica em C
        const hRad = Math.min(H * 0.34, L * 0.72);
        addPart(parts, new THREE.TorusGeometry(hRad, Math.max(0.10, esp * 0.32), 10, 20, Math.PI), L * (top + bas) * 0.48, 0.05, 0, 0, 0, -Math.PI / 2);
        g = mergeGeos(parts);
      } else if (tipo === 'headset') {
        const parts = [];
        // Base pesada chanfrada
        addPart(parts, new THREE.CylinderGeometry(L * bas * 0.95, L * bas * 1.15, 0.28, Math.max(8, gom)), 0, -H / 2 + 0.14, 0);
        // Coluna central levemente inclinada
        addPart(parts, new THREE.BoxGeometry(0.32 * L, H * 0.88, 0.24), 0, 0, -0.18, -0.09, 0, 0);
        // Base de reforço na coluna
        addPart(parts, new THREE.CylinderGeometry(0.24, 0.42, 0.45, 8), 0, -H / 2 + 0.42, -0.1);
        // Apoio superior curvado para arco do fone
        addPart(parts, new THREE.CylinderGeometry(0.68 * L, 0.68 * L, 0.72 * top, 16, 1, false, -0.9, 1.8), 0, H / 2 - 0.56, 0.05, 0, 0, Math.PI / 2);
        addPart(parts, new THREE.BoxGeometry(0.86 * top, 0.12, 0.12), 0, H / 2 + 0.12, 0.36);
        g = mergeGeos(parts);
      } else if (tipo === 'vaso_prato') {
        const parts = [];
        const pot = buildParamCylinder(H, L, top, bas, tor, cur, gom, amp, ond, true);
        addPart(parts, pot, 0, 0.22, 0);
        addPart(parts, new THREE.CylinderGeometry(L * bas * 0.98, L * bas * 0.96, 0.14, Math.max(24, gom * 3)), 0, -H / 2 + 0.29, 0);
        // Borda grossa do vaso
        addPart(parts, new THREE.TorusGeometry(L * top, 0.09, 10, Math.max(28, gom * 3)), 0, H / 2 + 0.22, 0, Math.PI / 2, 0, 0);
        // Pratinho de drenagem embaixo
        addPart(parts, new THREE.CylinderGeometry(L * bas * 1.28, L * bas * 1.12, 0.22, Math.max(24, gom * 3)), 0, -H / 2 + 0.05, 0);
        g = mergeGeos(parts);
      } else if (tipo === 'luminaria') {
        const parts = [];
        // Base da luminária
        addPart(parts, new THREE.CylinderGeometry(L * bas * 0.85, L * bas * 0.98, 0.42, 16), 0, -H / 2 + 0.21, 0);
        // Pescoço / soquete
        addPart(parts, new THREE.CylinderGeometry(0.28, 0.34, 0.45, 12), 0, -H / 2 + 0.62, 0);
        // Cúpula torcida com gomos
        const shadeH = Math.max(1.2, H - 0.85);
        const shade = buildParamCylinder(shadeH, L * 1.05, top, 0.72, tor, cur, gom, amp, ond, true);
        addPart(parts, shade, 0, 0.42, 0);
        addPart(parts, new THREE.TorusGeometry(L * 1.05 * top, 0.055, 8, 32), 0, 0.42 + shadeH / 2, 0, Math.PI / 2, 0, 0);
        g = mergeGeos(parts);
      } else if (tipo === 'controle') {
        const parts = [];
        // Base sólida
        addPart(parts, new THREE.CylinderGeometry(L * bas * 0.9, L * bas * 1.05, 0.26, 10), 0, -H / 2 + 0.13, 0);
        // Haste inclinada
        addPart(parts, new THREE.BoxGeometry(0.45, H * 0.68, 0.28), 0, -H / 2 + H * 0.42, -0.15, -0.22, 0, 0);
        // Garfos duplos em Y para segurar o gamepad
        [-1, 1].forEach(s => {
          addPart(parts, new THREE.BoxGeometry(0.22, 0.24, 0.95 * L), s * 0.56 * L, H * 0.14, 0.24, 0.18, s * 0.12, 0);
          addPart(parts, new THREE.BoxGeometry(0.22, 0.42, 0.16), s * 0.60 * L, H * 0.24, 0.68 * L, -0.15, 0, 0);
        });
        addPart(parts, new THREE.BoxGeometry(1.32 * L, 0.26, 0.26), 0, H * 0.12, -0.18);
        g = mergeGeos(parts);
      } else if (tipo === 'porta') {
        const parts = [];
        parts.push(buildParamCylinder(H, L, top, bas, tor, cur, gom, amp, ond, true));
        addPart(parts, new THREE.CylinderGeometry(L * bas, L * bas, 0.18, Math.max(12, gom * 2)), 0, -H / 2 + 0.09, 0);
        addPart(parts, new THREE.TorusGeometry(L * top, 0.07, 8, Math.max(18, gom * 2)), 0, H / 2, 0, Math.PI / 2, 0, 0);
        g = mergeGeos(parts);
      } else if (tipo === 'suporte') {
        const s = new THREE.Shape();
        const t = Math.max(0.18, esp * 0.45);
        const wBase = 1.7 * bas;
        s.moveTo(-wBase / 2, 0);
        s.lineTo(wBase / 2, 0);
        s.lineTo(wBase / 2, 0.55);
        s.lineTo(wBase / 2 - t, 0.55);
        s.lineTo(wBase / 2 - t, t);
        s.lineTo(-wBase / 2 + t * 1.2, t);
        s.lineTo(-wBase / 2 + 0.35 + cur * 0.5, H);
        s.lineTo(-wBase / 2 + 0.35 + cur * 0.5 - t, H);
        s.lineTo(-wBase / 2, 0);
        g = new THREE.ExtrudeGeometry(s, { depth: L * 1.7, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 2 });
        g.center();
      } else if (tipo === 'gear') {
        const parts = [];
        const shape = new THREE.Shape();
        const teeth = Math.max(6, gom);
        const outerR = L * (1 + amp * 0.9);
        const innerR = L * (1 - amp * 0.4);
        const pts = teeth * 4;
        for (let i = 0; i <= pts; i++) {
          const ang = (i / pts) * Math.PI * 2;
          const phase = i % 4;
          const rad = (phase === 1 || phase === 2) ? outerR : innerR;
          const px = Math.cos(ang) * rad, py = Math.sin(ang) * rad;
          if (i === 0) shape.moveTo(px, py); else shape.lineTo(px, py);
        }
        const hole = new THREE.Path();
        const holeR = Math.max(0.15, L * esp * 0.72);
        hole.absarc(0, 0, holeR, 0, Math.PI * 2, true);
        shape.holes.push(hole);
        const gearBody = new THREE.ExtrudeGeometry(shape, { depth: H, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 2 });
        gearBody.center();
        gearBody.rotateX(Math.PI / 2);
        parts.push(gearBody);
        // Cubo central elevado
        const hub = new THREE.CylinderGeometry(holeR * 1.55, holeR * 1.65, H * 1.4, 24, 1, true);
        parts.push(hub);
        g = mergeGeos(parts);
      } else if (tipo === 'cilindro' || tipo === 'taca') {
        const segR = Math.max(48, gom * 6);
        g = new THREE.CylinderGeometry(1, 1, H, segR, 72, true);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
          const h = y / H + 0.5;
          const a = Math.atan2(z, x);
          const dist = Math.hypot(x, z);
          if (dist < 0.001) continue;
          let perfil = bas * (1 - h) + top * h;
          if (tipo === 'taca') {
            perfil = h < 0.45 ? (0.35 + 0.55 * Math.pow(1 - h / 0.45, 2) * bas) : (0.35 + (h - 0.45) * 1.9 * top);
          }
          const bojo = 1 + cur * Math.sin(h * Math.PI);
          const onda = ond > 0 ? (1 + 0.08 * Math.sin(h * Math.PI * ond)) : 1;
          const flute = 1 + amp * Math.cos(gom * a);
          const r = L * perfil * bojo * onda * flute * dist;
          const b = a + tor * h;
          p.setXYZ(i, r * Math.cos(b), y, r * Math.sin(b));
        }
      } else if (tipo === 'cristal') {
        g = new THREE.IcosahedronGeometry(L, 2);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
          const ang = Math.atan2(z, x);
          const ny = y * (H * 0.52);
          const h = (ny / (H * 1.04)) + 0.5;
          const taper = bas * (1 - h) + top * h;
          const fac = (1 + amp * Math.cos(gom * ang + tor * h)) * (1 + cur * Math.sin(h * Math.PI));
          p.setXYZ(i, x * taper * fac, ny, z * taper * fac);
        }
      } else {
        const pW = Math.max(2, Math.min(7, Math.round(gom / 3)));
        const qW = Math.max(3, Math.min(9, pW + 1 + Math.round(Math.abs(tor))));
        g = new THREE.TorusKnotGeometry(L * 0.9, Math.max(0.14, esp * 0.55), 180, 24, pW, qW);
        g.scale(1, Math.max(0.6, H / 2.8), 1);
      }

      g.computeBoundingBox();
      if (!g.attributes.normal) g.computeVertexNormals();
      peca.geometry.dispose();
      peca.geometry = g;

      minY = g.boundingBox.min.y;
      maxY = g.boundingBox.max.y;
      base.position.y = minY - 0.02;

      const size = new THREE.Vector3();
      g.boundingBox.getSize(size);
      const maxR = Math.max(size.x, size.z) * 0.58;
      laserRing.scale.set(maxR / 1.55, maxR / 1.55, 1);
      laserRing.visible = false;
      inicioPrint = null;
      corte.constant = 20;

      atualizarTelemetria(size);
      atualizarPetStage();
    }

    function atualizarTelemetria(size) {
      const cx = Math.max(2, Math.round(size.x * 5));
      const cy = Math.max(2, Math.round(size.z * 5));
      const cz = Math.max(1.5, Math.round(size.y * 5));
      const vol = cx * cy * cz * 0.18;
      const peso = Math.max(14, Math.round(vol * 0.25));
      const mins = Math.max(30, Math.round(peso * 2.8));
      const h = Math.floor(mins / 60), m = mins % 60;
      const acabExtra = $('lab-acab').value === 'silk' ? 12 : $('lab-acab').value === 'petg' ? 10 : 0;
      const petExtra = catAtual === 'pets' ? 15 : 0;
      const preco = Math.max(29.9, Math.round((20 + peso * 0.48 + acabExtra + petExtra) * 10) / 10);

      $('t-dim').textContent = `${cx} × ${cy} × ${cz} cm`;
      $('t-peso').textContent = `${peso} g`;
      $('t-tempo').textContent = h ? `${h}h ${m}m` : `${m} min`;
      $('t-preco').textContent = brl(preco);
    }

    function syncOutputs() {
      SLIDER_IDS.forEach(id => {
        const out = $('v-' + id);
        if (out) out.textContent = $(id).value;
      });
      $('v-pet-tam').textContent = $('pet-tam').value;
      $('v-pet-rob').textContent = $('pet-rob').value;
    }

    function aplicarMaterial() {
      const acab = $('lab-acab').value;
      mat.color.set(corAtualHex);
      mat.wireframe = $('malha').checked;
      mat.flatShading = $('facetado').checked;
      mat.transparent = acab === 'trans';
      mat.opacity = acab === 'trans' ? 0.62 : 1;
      if (acab === 'silk') { mat.roughness = 0.18; mat.metalness = 0.68; }
      else if (acab === 'petg') { mat.roughness = 0.22; mat.metalness = 0.15; }
      else if (acab === 'trans') { mat.roughness = 0.12; mat.metalness = 0.08; }
      else { mat.roughness = 0.55; mat.metalness = 0.08; }
      mat.needsUpdate = true;
      base.visible = $('vergrade').checked;
      atualizarPetStage();
    }

    function atualizarBadge() {
      if (catAtual === 'pets') {
        const label = petModo === 'raca' ? racaSel[0] : petItemAtual;
        $('lab-modelo-badge').innerHTML = `Pet: <b>${label}</b>`;
      } else {
        $('lab-modelo-badge').innerHTML = `Modelo: <b>${modeloAtual}</b>`;
      }
    }

    function escolheModelo(nome) {
      modeloAtual = nome;
      const vals = PRESETS[nome].slice(2);
      SLIDER_IDS.forEach((id, i) => $(id).value = vals[i]);
      syncOutputs();
      atualizarBadge();
      [...$('modelos').children].forEach(b => b.setAttribute('aria-pressed', b.textContent === nome));
      buildGeometry();
      aplicarMaterial();
    }

    function renderModelosPorCategoria(cat) {
      catAtual = cat;
      const isPet = cat === 'pets';
      $('pet-panel').hidden = !isPet;
      $('grp-modelos').hidden = isPet;
      $('grp-dim').hidden = isPet;
      $('grp-esc').hidden = isPet;
      $('modelos').hidden = isPet;

      [...$('lab-cats').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.cat === cat));

      if (isPet) {
        modeloAtual = 'Escultura Cachorro';
        $('facetado').checked = false;
        syncOutputs();
        selecionarRacaSTL(racaSel[0], racaSel[1]);
      } else {
        $('modelos').innerHTML = '';
        const lista = Object.keys(PRESETS).filter(k => PRESETS[k][0] === cat);
        lista.forEach(m => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'btn';
          b.textContent = m;
          b.onclick = () => escolheModelo(m);
          $('modelos').append(b);
        });
        escolheModelo(lista[0]);
      }
    }

    // Abas internas do painel do Laboratório 3D (1. Modelo & Forma | 2. Cor & Acabamento)
    [...$('lab-tabs').children].forEach(btn => {
      btn.onclick = () => {
        [...$('lab-tabs').children].forEach(b => b.setAttribute('aria-selected', b === btn));
        document.querySelectorAll('.lab-pane').forEach(p => p.hidden = p.id !== btn.dataset.lpane);
      };
    });

    // Botões de categoria
    [...$('lab-cats').children].forEach(b => {
      b.onclick = () => {
        $('lab-tabs').children[0].click();
        renderModelosPorCategoria(b.dataset.cat);
      };
    });

    // Seleciona uma raça e tenta carregar automaticamente modelos/<slug>.stl
    async function selecionarRacaSTL(nome, slug) {
      petModo = 'raca';
      racaSel = [nome, slug];
      [...$('pet-racas').children].forEach(x => x.setAttribute('aria-pressed', x.textContent === nome));
      [...$('pet-acessorios').children].forEach(x => x.setAttribute('aria-pressed', 'false'));
      $('stl-titulo').textContent = `Modelo .STL — ${nome}`;
      $('stl-dica').innerHTML = `Coloque o arquivo em <b>modelos/${slug}.stl</b> ou carregue/arraste o .STL abaixo.`;
      atualizarBadge();

      if (stlCache[slug]) {
        $('stl-nome').textContent = `${slug}.stl carregado`;
        buildGeometry();
        aplicarMaterial();
        if ($('pet-autoprint').checked) iniciarImpressao();
        return;
      }

      $('stl-nome').textContent = `Procurando modelos/${slug}.stl...`;
      buildGeometry();
      aplicarMaterial();

      try {
        const resp = await fetch(`modelos/${slug}.stl`);
        if (!resp.ok) throw new Error('not found');
        const buf = await resp.arrayBuffer();
        stlCache[slug] = parseSTL(buf);
        if (petModo === 'raca' && racaSel[1] === slug) {
          $('stl-nome').textContent = `${slug}.stl carregado!`;
          $('lab-status').innerHTML = `Arquivo <b>${slug}.stl</b> pronto`;
          buildGeometry();
          aplicarMaterial();
          if ($('pet-autoprint').checked) iniciarImpressao();
        }
      } catch (err) {
        if (petModo === 'raca' && racaSel[1] === slug) {
          $('stl-nome').textContent = `Estátua ${nome} pronta (envie .STL para girar 360°)`;
          atualizarPetStage();
          if ($('pet-autoprint').checked) iniciarImpressao();
        }
      }
    }

    // Botões das 8 raças de cachorro
    RACAS_STL.forEach(([nome, slug], idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn';
      b.textContent = nome;
      b.setAttribute('aria-pressed', idx === 0);
      b.onclick = () => selecionarRacaSTL(nome, slug);
      $('pet-racas').append(b);
    });

    // Botões dos 3 acessórios 3D prontos para pets
    PET_ITENS.forEach(item => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn';
      b.textContent = item;
      b.setAttribute('aria-pressed', 'false');
      b.onclick = () => {
        petModo = 'acessorio';
        petItemAtual = item;
        [...$('pet-racas').children].forEach(x => x.setAttribute('aria-pressed', 'false'));
        [...$('pet-acessorios').children].forEach(x => x.setAttribute('aria-pressed', x === b));
        atualizarBadge();
        buildGeometry();
        aplicarMaterial();
        if ($('pet-autoprint').checked) iniciarImpressao();
      };
      $('pet-acessorios').append(b);
    });

    // Importador manual de arquivo .STL (vincula à raça selecionada no momento)
    function carregarSTLFile(file) {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = ev => {
        try {
          const slug = racaSel[1];
          if (stlCache[slug]) stlCache[slug].dispose();
          stlCache[slug] = parseSTL(ev.target.result);
          petModo = 'raca';
          [...$('pet-racas').children].forEach(x => x.setAttribute('aria-pressed', x.textContent === racaSel[0]));
          [...$('pet-acessorios').children].forEach(x => x.setAttribute('aria-pressed', 'false'));
          $('stl-nome').textContent = `${file.name} carregado!`;
          atualizarBadge();
          buildGeometry();
          aplicarMaterial();
          if ($('pet-autoprint').checked) iniciarImpressao();
        } catch (err) {
          $('stl-nome').textContent = 'Erro ao ler arquivo .STL';
        }
      };
      reader.readAsArrayBuffer(file);
    }
    $('stl-file').onchange = e => {
      if (e.target.files[0]) carregarSTLFile(e.target.files[0]);
      e.target.value = '';
    };
    const stlDrop = $('stl-drop');
    ['dragenter', 'dragover'].forEach(ev => stlDrop.addEventListener(ev, e => { e.preventDefault(); stlDrop.classList.add('arrastando'); }));
    ['dragleave', 'drop'].forEach(ev => stlDrop.addEventListener(ev, e => { e.preventDefault(); stlDrop.classList.remove('arrastando'); }));
    stlDrop.addEventListener('drop', e => {
      const f = e.dataTransfer && e.dataTransfer.files[0];
      if (f) carregarSTLFile(f);
    });

    ['pet-tam', 'pet-rob'].forEach(id => {
      $(id).addEventListener('input', () => { syncOutputs(); atualizarBadge(); buildGeometry(); });
      $(id).addEventListener('change', () => { syncOutputs(); atualizarBadge(); buildGeometry(); });
    });

    CORES.forEach(([n, h], idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.style.background = h;
      b.title = n;
      b.setAttribute('aria-label', n);
      b.setAttribute('aria-pressed', idx === 0);
      b.onclick = () => {
        corAtualNome = n;
        corAtualHex = h;
        petCorCustom = true;
        $('lab-cor-livre').value = h;
        [...$('lab-cores').children].forEach(x => x.setAttribute('aria-pressed', x === b));
        aplicarMaterial();
      };
      $('lab-cores').append(b);
    });

    $('lab-cor-livre').oninput = e => {
      corAtualHex = e.target.value;
      corAtualNome = 'Personalizada ' + e.target.value;
      [...$('lab-cores').children].forEach(x => x.setAttribute('aria-pressed', 'false'));
      aplicarMaterial();
    };

    SLIDER_IDS.forEach(id => {
      $(id).oninput = () => { syncOutputs(); buildGeometry(); };
    });
    ['lab-acab', 'malha', 'facetado', 'vergrade'].forEach(id => {
      $(id).onchange = () => { aplicarMaterial(); buildGeometry(); };
    });

    $('imprimir').onclick = () => {
      iniciarImpressao();
      c.scrollIntoView({ block: 'nearest' });
    };

    $('lab-random').onclick = () => {
      if (catAtual === 'pets') {
        const r = Math.floor(Math.random() * RACAS_STL.length);
        $('pet-racas').children[r].click();
      } else {
        const lista = Object.keys(PRESETS).filter(k => PRESETS[k][0] === catAtual);
        const pick = lista[Math.floor(Math.random() * lista.length)];
        escolheModelo(pick);
        SLIDER_IDS.forEach(id => {
          const el = $(id);
          const min = +el.min, max = +el.max, step = +el.step;
          const steps = Math.floor((max - min) / step);
          el.value = (min + Math.floor(Math.random() * (steps + 1)) * step).toFixed(step < 1 ? 2 : 0);
        });
        syncOutputs();
        buildGeometry();
      }
    };

    $('lab-reset').onclick = () => {
      if (catAtual === 'pets') {
        $('pet-tam').value = '1.0';
        $('pet-rob').value = '1.0';
        syncOutputs();
        atualizarBadge();
        buildGeometry();
      } else {
        escolheModelo(modeloAtual);
      }
    };

    $('zoom-in').onclick = () => { camDist = Math.max(4.5, camDist - 1.2); cam.position.z = camDist; };
    $('zoom-out').onclick = () => { camDist = Math.min(15, camDist + 1.2); cam.position.z = camDist; };
    $('cam-reset').onclick = () => { rx = 0.2; ry = 0.55; camDist = 8.4; cam.position.set(0, 2.8, camDist); cam.lookAt(0, 0, 0); };
    c.addEventListener('wheel', e => {
      e.preventDefault();
      camDist = Math.max(4.5, Math.min(15, camDist + e.deltaY * 0.005));
      cam.position.z = camDist;
    }, { passive: false });

    $('lab-snap').onclick = () => {
      R.render(S, cam);
      const nomeArq = catAtual === 'pets' ? (petModo === 'raca' ? racaSel[1] : petItemAtual) : modeloAtual;
      const a = document.createElement('a');
      a.download = `house3d-${nomeArq.toLowerCase().replace(/\s+/g, '-')}.png`;
      a.href = c.toDataURL('image/png');
      a.click();
    };

    $('lab-stl').onclick = () => {
      const geo = peca.geometry;
      const pos = geo.attributes.position;
      const idx = geo.index;
      const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3();
      const cb = new THREE.Vector3(), ab = new THREE.Vector3();
      const lines = ['solid house3d_peca'];
      const emitTri = (a, b, d) => {
        vA.set(pos.getX(a) * 50, -pos.getZ(a) * 50, pos.getY(a) * 50);
        vB.set(pos.getX(b) * 50, -pos.getZ(b) * 50, pos.getY(b) * 50);
        vC.set(pos.getX(d) * 50, -pos.getZ(d) * 50, pos.getY(d) * 50);
        cb.subVectors(vC, vB);
        ab.subVectors(vA, vB);
        cb.cross(ab).normalize();
        lines.push(`facet normal ${cb.x.toFixed(4)} ${cb.y.toFixed(4)} ${cb.z.toFixed(4)}`);
        lines.push('  outer loop');
        lines.push(`    vertex ${vA.x.toFixed(3)} ${vA.y.toFixed(3)} ${vA.z.toFixed(3)}`);
        lines.push(`    vertex ${vB.x.toFixed(3)} ${vB.y.toFixed(3)} ${vB.z.toFixed(3)}`);
        lines.push(`    vertex ${vC.x.toFixed(3)} ${vC.y.toFixed(3)} ${vC.z.toFixed(3)}`);
        lines.push('  endloop');
        lines.push('endfacet');
      };
      if (idx) {
        for (let i = 0; i < idx.count; i += 3) emitTri(idx.getX(i), idx.getX(i + 1), idx.getX(i + 2));
      } else {
        for (let i = 0; i < pos.count; i += 3) emitTri(i, i + 1, i + 2);
      }
      lines.push('endsolid house3d_peca');
      const blob = new Blob([lines.join('\n')], { type: 'model/stl' });
      const url = URL.createObjectURL(blob);
      const nomeArq = catAtual === 'pets' ? (petModo === 'raca' ? racaSel[1] : petItemAtual) : modeloAtual;
      const a = document.createElement('a');
      a.href = url;
      a.download = `house3d-${nomeArq.toLowerCase().replace(/\s+/g, '-')}.stl`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    $('orcar').onclick = () => {
      if (catAtual === 'pets') {
        const itemLabel = petModo === 'raca' ? `Escultura de Pet (${racaSel[0]})` : petItemAtual;
        enviar(
          `Olá! Quero orçamento para esta peça criada no Laboratório 3D da House 3D:\n` +
          `• Peça: ${itemLabel}\n` +
          `• Cor: ${corAtualNome} | Acabamento: ${$('lab-acab').selectedOptions[0].text}\n` +
          `• Dimensões aprox.: ${$('t-dim').textContent} (Peso est.: ${$('t-peso').textContent})`
        );
      } else {
        enviar(
          `Olá! Criei esta peça no Laboratório 3D e quero orçamento:\n` +
          `• Objeto: ${modeloAtual}\n` +
          `• Cor: ${corAtualNome} | Acabamento: ${$('lab-acab').selectedOptions[0].text}\n` +
          `• Dimensões aprox.: ${$('t-dim').textContent} (Peso est.: ${$('t-peso').textContent})\n` +
          `• Parâmetros: alt=${$('alt').value}, lar=${$('lar').value}, topo=${$('top').value}, base=${$('bas').value}, tor=${$('tor').value}, cur=${$('cur').value}, gom=${$('gom').value}, amp=${$('amp').value}, ond=${$('ond').value}, esp=${$('esp').value}`
        );
      }
    };

    c.onpointerdown = e => { ant = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); };
    c.onpointermove = e => {
      if (!ant) return;
      ry += (e.clientX - ant[0]) * .01;
      rx = Math.max(-.6, Math.min(1.2, rx + (e.clientY - ant[1]) * .008));
      ant = [e.clientX, e.clientY];
    };
    c.onpointerup = c.onpointercancel = () => ant = null;

    renderModelosPorCategoria('reais');

    (function quadro(ms) {
      requestAnimationFrame(quadro);
      const w = c.clientWidth, h = c.clientHeight;
      if (!w || !h) return;
      const r = R.getPixelRatio();
      if (c.width !== Math.floor(w * r) || c.height !== Math.floor(h * r)) {
        R.setSize(w, h, false);
        cam.aspect = w / h;
        cam.updateProjectionMatrix();
      }
      const agora = performance.now();
      if (inicioImgPrint !== null) {
        const k = Math.max(0, Math.min((agora - inicioImgPrint) / 3400, 1));
        const pct = Math.round(k * 100);
        $('pet-stage-inner').style.clipPath = `inset(${(100 - pct).toFixed(1)}% 0 0 0)`;
        $('pet-laser').style.bottom = `${(6 + k * 88).toFixed(1)}%`;
        $('lab-status').innerHTML = `Imprimindo ${racaSel[0]}: <b>${pct}%</b>`;
        if (k >= 1) {
          inicioImgPrint = null;
          $('pet-laser').hidden = true;
          $('pet-stage-inner').style.clipPath = 'none';
          $('lab-status').innerHTML = `Estátua pronta! <b>100%</b>`;
        }
      }
      if (inicioPrint !== null) {
        const k = Math.max(0, Math.min((agora - inicioPrint) / 5200, 1));
        const yAtual = minY + k * (maxY - minY);
        corte.constant = yAtual + 0.02;
        laserRing.position.y = yAtual;
        $('lab-status').innerHTML = `Imprimindo: <b>${Math.round(k * 100)}%</b>`;
        if (k >= 1) {
          inicioPrint = null;
          laserRing.visible = false;
          corte.constant = 20;
          $('lab-status').innerHTML = `Peça pronta! <b>100%</b>`;
        }
      }
      if (!ant && $('autogiro').checked) ry += .0045;
      G.rotation.set(rx, ry, 0);
      R.render(S, cam);
    })(0);
  } catch (e) {
    c.hidden = true;
    $('controles').textContent = 'Seu navegador não conseguiu abrir o 3D.';
  }
})();
