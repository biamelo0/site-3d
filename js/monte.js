/* =========================================================
   MONTE SUA PEÇA AGORA — ESTÚDIO 3D WEBGL REAL + UPLOAD LOGO
   ========================================================= */
(() => {
  const TIPOS = [
    { id: 'chaveiro',  nome: 'Chaveiro',       base: 19.9, dims: ['5 × 2 cm', '7 × 3 cm', '9 × 3,5 cm', '11 × 4 cm'],   fmt: 'wide' },
    { id: 'caneca',    nome: 'Caneca',         base: 49.9, dims: ['8 × 8 cm', '9 × 10 cm', '10 × 11 cm', '11 × 12 cm'], fmt: 'wrap' },
    { id: 'coaster',   nome: 'Porta-copos',    base: 24.9, dims: ['8 × 8 cm', '9,5 × 9,5 cm', '11 × 11 cm', '12 × 12 cm'], fmt: 'round' },
    { id: 'tagpet',    nome: 'Tag de pet',     base: 22.9, dims: ['3 × 3 cm', '4 × 4 cm', '5 × 5 cm', '6 × 6 cm'],      fmt: 'round' },
    { id: 'placa',     nome: 'Placa de mesa',  base: 39.9, dims: ['12 × 4 cm', '16 × 5 cm', '20 × 6 cm', '24 × 7 cm'],  fmt: 'wide' },
    { id: 'canetas',   nome: 'Porta-canetas',  base: 44.9, dims: ['7 × 8 cm', '8 × 10 cm', '9 × 12 cm', '11 × 14 cm'],  fmt: 'wrap' },
    { id: 'led',       nome: 'Luminária LED',  base: 89.9, dims: ['14 × 6 cm', '18 × 8 cm', '22 × 9 cm', '26 × 11 cm'], fmt: 'wide' },
    { id: 'cracha',    nome: 'Crachá / Broche',base: 24.9, dims: ['5 × 2,5 cm', '7 × 3 cm', '8 × 3,5 cm', '10 × 4 cm'], fmt: 'wide' },
    { id: 'topo',      nome: 'Topo de bolo',   base: 34.9, dims: ['10 × 12 cm', '14 × 16 cm', '18 × 20 cm', '22 × 24 cm'], fmt: 'wide' },
    { id: 'marcador',  nome: 'Marca-páginas',  base: 18.9, dims: ['12 × 3 cm', '15 × 4 cm', '18 × 4,5 cm', '20 × 5 cm'], fmt: 'tall' }
  ];

  const ICONES = [
    ['Sem ícone', '', ''],
    ['Estrela',   '<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.4 6 .8-4.3 4.2 1 6-5.3-2.8L6.7 19.4l1-6L3.4 9.2l6-.8z"/></svg>', '★'],
    ['Coração',   '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.5-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.5-9 9-9 9z"/></svg>', '♥'],
    ['Raio',      '<svg viewBox="0 0 24 24"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>', '⚡'],
    ['Brilho',    '<svg viewBox="0 0 24 24"><path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z"/></svg>', '✦'],
    ['Coroa',     '<svg viewBox="0 0 24 24"><path d="M3 18h18l-2-10-4.5 4L12 6l-2.5 6L5 8z"/></svg>', '♛'],
    ['Patinha',   '<svg viewBox="0 0 24 24"><circle cx="7" cy="8" r="2"/><circle cx="12" cy="6" r="2"/><circle cx="17" cy="8" r="2"/><path d="M8 17c0-2.5 2-4 4-4s4 1.5 4 4c0 1.5-1.5 2.5-4 2.5S8 18.5 8 17z"/></svg>', '🐾'],
    ['Música',    '<svg viewBox="0 0 24 24"><path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg>', '♪']
  ];

  const LOGO_DEMO_SVG = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">' +
    '<polygon points="60,8 110,36 110,84 60,112 10,84 10,36" fill="none" stroke="#c6ff00" stroke-width="9" stroke-linejoin="round"/>' +
    '<polygon points="60,28 90,45 90,75 60,92 30,75 30,45" fill="#c6ff00"/>' +
    '<polygon points="60,44 74,52 74,68 60,76 46,68 46,52" fill="#000"/>' +
    '</svg>'
  );

  const ACAB_EXTRA = { padrao: 0, silk: 6, trans: 5, bicolor: 8 };
  const TAM_MULT = [0.85, 1, 1.25, 1.55];
  const TAM_SCALE = [0.86, 1, 1.12, 1.22];

  let tipoIdx = 0;
  let corNome = CORES[0][0];
  let corHex = CORES[0][1];
  let iconeIdx = 0;
  let logoUrl = '';
  let logoNome = '';
  let logoImg = null;
  let pausado = false;

  // Abas internas do painel (1. Texto & Logo | 2. Cores & Material | 3. Estilo & Tamanho)
  [...$('monte-tabs').children].forEach(btn => {
    btn.onclick = () => {
      [...$('monte-tabs').children].forEach(b => b.setAttribute('aria-selected', b === btn));
      document.querySelectorAll('.monte-pane').forEach(p => p.hidden = p.id !== btn.dataset.pane);
    };
  });

  // Textura 2D de alta definição + BumpMap para relevo 3D real
  const texCanvas = document.createElement('canvas');
  texCanvas.width = 1024;
  texCanvas.height = 512;
  const tctx = texCanvas.getContext('2d');
  const faceTex = new THREE.CanvasTexture(texCanvas);
  faceTex.anisotropy = 8;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 1024;
  bumpCanvas.height = 512;
  const bctx = bumpCanvas.getContext('2d');
  const bumpTex = new THREE.CanvasTexture(bumpCanvas);

  // Cena 3D WebGL para o palco "Monte sua peça agora"
  const canvas3d = $('monte-3d');
  let renderer, scene, cam, prodGroup, ry = -0.35, rx = 0.22, ant = null;
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xd8dde4, roughness: 0.2, metalness: 0.92 });
  const innerDarkMat = new THREE.MeshStandardMaterial({ color: 0x090909, roughness: 0.7, metalness: 0.05, side: THREE.DoubleSide });
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.45, metalness: 0.12 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xc6ff00, roughness: 0.35, metalness: 0.15 });
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, bumpMap: bumpTex, bumpScale: 0.035, roughness: 0.38, metalness: 0.12 });

  function drawPrintTexture() {
    const t = TIPOS[tipoIdx];
    const acab = $('acabamento').value;
    const baseCor = $('base-cor').value;
    const fg = acab === 'bicolor' ? baseCor : corHex;
    const bg = acab === 'bicolor' ? corHex : baseCor;
    const isLed = t.id === 'led';

    const W = t.fmt === 'round' ? 1024 : t.fmt === 'tall' ? 512 : 1024;
    const H = t.fmt === 'round' ? 1024 : t.fmt === 'tall' ? 1024 : 512;
    if (texCanvas.width !== W || texCanvas.height !== H) {
      texCanvas.width = bumpCanvas.width = W;
      texCanvas.height = bumpCanvas.height = H;
    }

    // Fundo + textura sutil de camadas 3D
    tctx.fillStyle = bg;
    tctx.fillRect(0, 0, W, H);
    tctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let y = 0; y < H; y += 6) tctx.fillRect(0, y, W, 2);

    bctx.fillStyle = '#000';
    bctx.fillRect(0, 0, W, H);

    // Moldura em relevo para peças planas/redondas
    if (t.fmt === 'round') {
      tctx.strokeStyle = fg;
      tctx.lineWidth = 28;
      tctx.beginPath();
      tctx.arc(W / 2, H / 2, W * 0.44, 0, Math.PI * 2);
      tctx.stroke();
      bctx.strokeStyle = '#fff';
      bctx.lineWidth = 28;
      bctx.beginPath();
      bctx.arc(W / 2, H / 2, W * 0.44, 0, Math.PI * 2);
      bctx.stroke();
    } else if (t.fmt !== 'wrap') {
      tctx.strokeStyle = fg;
      tctx.lineWidth = 22;
      tctx.strokeRect(24, 24, W - 48, H - 48);
      bctx.strokeStyle = '#fff';
      bctx.lineWidth = 22;
      bctx.strokeRect(24, 24, W - 48, H - 48);
    }

    const texto = $('texto').value.trim();
    const fontFam = $('letra').value;
    const logoPos = $('logo-pos').value;
    const logoEst = $('logo-estilo').value;
    const logoPct = (+$('logo-sz').value) / 100;
    const temLogo = Boolean(logoImg && logoUrl);
    const soLogo = temLogo && (logoPos === 'so' || !texto);
    const icoChar = ICONES[iconeIdx][2];

    // Região útil (para caneca/porta-canetas concentra a arte na frente do cilindro)
    const cx = t.fmt === 'wrap' ? W * 0.5 : W * 0.5;
    const cy = H * 0.5;
    const maxW = t.fmt === 'wrap' ? W * 0.42 : t.fmt === 'round' ? W * 0.68 : W * 0.78;
    const maxH = t.fmt === 'round' ? H * 0.68 : H * 0.72;

    const drawLogoOn = (ctx, x, y, box, isBump) => {
      if (!logoImg) return;
      const ratio = logoImg.width / Math.max(1, logoImg.height);
      const dw = ratio >= 1 ? box : box * ratio;
      const dh = ratio >= 1 ? box / ratio : box;
      ctx.save();
      if (isBump) {
        ctx.filter = 'brightness(0) invert(1)';
      } else if (logoEst === 'relevo') {
        ctx.filter = 'grayscale(1) contrast(1.4) brightness(1.15)';
      } else if (logoEst === 'mono') {
        ctx.filter = 'brightness(0) invert(1)';
      }
      if (isLed && !isBump) {
        ctx.shadowColor = fg;
        ctx.shadowBlur = 28;
      }
      ctx.drawImage(logoImg, x - dw / 2, y - dh / 2, dw, dh);
      ctx.restore();
    };

    const drawTextOn = (ctx, str, x, y, maxWidth, fontSize, isBump) => {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 ${fontSize}px ${fontFam}`;
      while (ctx.measureText(str).width > maxWidth && fontSize > 26) {
        fontSize -= 4;
        ctx.font = `800 ${fontSize}px ${fontFam}`;
      }
      ctx.fillStyle = isBump ? '#fff' : fg;
      if (isLed && !isBump) {
        ctx.shadowColor = fg;
        ctx.shadowBlur = 32;
      }
      ctx.fillText(str, x, y);
      ctx.restore();
    };

    const labelStr = (!temLogo && icoChar) ? (texto ? `${icoChar} ${texto}` : icoChar) : texto;

    if (temLogo) {
      if (soLogo) {
        const sz = Math.min(maxW, maxH) * logoPct * 1.08;
        drawLogoOn(tctx, cx, cy, sz, false);
        drawLogoOn(bctx, cx, cy, sz, true);
      } else if (logoPos === 'lado' && t.fmt !== 'tall') {
        const sz = Math.min(maxW * 0.42, maxH * 0.75) * logoPct;
        drawLogoOn(tctx, cx - maxW * 0.27, cy, sz, false);
        drawLogoOn(bctx, cx - maxW * 0.27, cy, sz, true);
        drawTextOn(tctx, texto, cx + maxW * 0.16, cy, maxW * 0.56, t.fmt === 'round' ? 92 : 108, false);
        drawTextOn(bctx, texto, cx + maxW * 0.16, cy, maxW * 0.56, t.fmt === 'round' ? 92 : 108, true);
      } else {
        const sz = Math.min(maxW * 0.65, maxH * 0.58) * logoPct;
        const logoY = cy - maxH * 0.18;
        const txtY = cy + maxH * 0.28;
        drawLogoOn(tctx, cx, logoY, sz, false);
        drawLogoOn(bctx, cx, logoY, sz, true);
        drawTextOn(tctx, texto, cx, txtY, maxW * 0.9, t.fmt === 'round' ? 96 : 104, false);
        drawTextOn(bctx, texto, cx, txtY, maxW * 0.9, t.fmt === 'round' ? 96 : 104, true);
      }
    } else if (labelStr) {
      const fSize = !texto && icoChar ? 170 : (t.fmt === 'round' ? 124 : t.fmt === 'tall' ? 76 : 132);
      drawTextOn(tctx, labelStr, cx, cy, maxW * 0.92, fSize, false);
      drawTextOn(bctx, labelStr, cx, cy, maxW * 0.92, fSize, true);
    }

    faceTex.needsUpdate = true;
    bumpTex.needsUpdate = true;
  }

  function clearGroup(grp) {
    while (grp.children.length) {
      const ch = grp.children.pop();
      if (ch.geometry) ch.geometry.dispose();
    }
  }

  function roundedRectShape(w, h, r) {
    const s = new THREE.Shape();
    const x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  function buildProductMesh() {
    if (!prodGroup) return;
    clearGroup(prodGroup);

    const t = TIPOS[tipoIdx];
    const acab = $('acabamento').value;
    const baseCor = $('base-cor').value;
    const relevo = +$('relevo').value;
    const isLed = t.id === 'led';

    const bgHex = acab === 'bicolor' ? corHex : baseCor;
    const acHex = acab === 'bicolor' ? baseCor : corHex;

    bodyMat.color.set(bgHex);
    accentMat.color.set(acHex);

    const isSilk = acab === 'silk';
    const isTrans = acab === 'trans';
    [bodyMat, accentMat, faceMat].forEach(m => {
      m.roughness = isSilk ? 0.18 : isTrans ? 0.15 : 0.42;
      m.metalness = isSilk ? 0.65 : 0.12;
      m.transparent = isTrans;
      m.opacity = isTrans ? 0.72 : 1;
      m.emissive.set(isLed && m !== bodyMat ? acHex : '#000000');
      m.emissiveIntensity = isLed ? 0.42 : 0;
      m.needsUpdate = true;
    });
    faceMat.bumpScale = relevo * 0.012;

    if (t.id === 'chaveiro') {
      // Corpo pílula chanfrado em 3D + furo + argola metálica de chaveiro
      const pill = roundedRectShape(3.5, 1.38, 0.68);
      const hole = new THREE.Path();
      hole.absarc(-1.26, 0, 0.22, 0, Math.PI * 2, true);
      pill.holes.push(hole);
      const bodyGeo = new THREE.ExtrudeGeometry(pill, { depth: 0.28, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 4 });
      bodyGeo.center();
      prodGroup.add(new THREE.Mesh(bodyGeo, accentMat));

      const face = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 1.15), faceMat);
      face.position.set(0.24, 0, 0.205);
      prodGroup.add(face);

      // Argola metálica realista + elo
      const elo = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 12, 24), metalMat);
      elo.position.set(-1.58, 0, 0);
      elo.rotation.y = Math.PI / 2;
      prodGroup.add(elo);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.055, 14, 36), metalMat);
      ring.position.set(-2.14, 0, 0);
      prodGroup.add(ring);
    } else if (t.id === 'caneca') {
      // Caneca 3D realista: corpo cilíndrico com arte envolta, interior escuro, borda e alça ergonômica
      const outer = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.06, 2.35, 48, 1, true), faceMat);
      outer.rotation.y = -Math.PI / 2;
      prodGroup.add(outer);

      const inner = new THREE.Mesh(new THREE.CylinderGeometry(1.01, 0.96, 2.25, 36, 1, true), innerDarkMat);
      inner.position.y = 0.04;
      prodGroup.add(inner);

      const bottom = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.04, 0.16, 40), accentMat);
      bottom.position.y = -1.14;
      prodGroup.add(bottom);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.07, 0.065, 14, 48), accentMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 1.17;
      prodGroup.add(rim);

      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.13, 14, 32, Math.PI), accentMat);
      handle.position.set(1.06, 0.05, 0);
      handle.rotation.z = -Math.PI / 2;
      prodGroup.add(handle);
    } else if (t.id === 'coaster') {
      // Porta-copos 3D circular chanfrado com borda elevada
      const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.68, 0.24, 48), accentMat);
      prodGroup.add(baseDisc);

      const lip = new THREE.Mesh(new THREE.TorusGeometry(1.58, 0.07, 14, 48), accentMat);
      lip.rotation.x = Math.PI / 2;
      lip.position.y = 0.13;
      prodGroup.add(lip);

      const topFace = new THREE.Mesh(new THREE.CircleGeometry(1.52, 48), faceMat);
      topFace.rotation.x = -Math.PI / 2;
      topFace.position.y = 0.132;
      prodGroup.add(topFace);
      prodGroup.rotation.x = 0.55;
    } else if (t.id === 'tagpet') {
      // Tag de pet circular 3D com alça superior e argolinha metálica
      const medal = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.26, 0.22, 48), accentMat);
      medal.rotation.x = Math.PI / 2;
      prodGroup.add(medal);

      const face = new THREE.Mesh(new THREE.CircleGeometry(1.16, 48), faceMat);
      face.position.z = 0.115;
      prodGroup.add(face);

      const tab = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.075, 12, 24), accentMat);
      tab.position.set(0, 1.34, 0);
      prodGroup.add(tab);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.045, 12, 28), metalMat);
      ring.position.set(0, 1.72, 0);
      ring.rotation.y = Math.PI / 2;
      prodGroup.add(ring);
    } else if (t.id === 'placa') {
      // Placa de mesa com pedestal sólido inclinado
      const stand = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.26, 1.05), accentMat);
      stand.position.set(0, -0.82, 0.08);
      prodGroup.add(stand);

      const plate = new THREE.Mesh(new THREE.BoxGeometry(3.45, 1.55, 0.22), accentMat);
      plate.rotation.x = -0.16;
      prodGroup.add(plate);

      const face = new THREE.Mesh(new THREE.PlaneGeometry(3.32, 1.44), faceMat);
      face.position.set(0, 0.02, 0.12);
      face.rotation.x = -0.16;
      prodGroup.add(face);
    } else if (t.id === 'canetas') {
      // Porta-canetas cilíndrico oco com borda e base sólida
      const outer = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.0, 2.55, 36, 1, true), faceMat);
      outer.rotation.y = -Math.PI / 2;
      prodGroup.add(outer);

      const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.90, 2.48, 32, 1, true), innerDarkMat);
      prodGroup.add(inner);

      const bottom = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, 0.18, 36), accentMat);
      bottom.position.y = -1.24;
      prodGroup.add(bottom);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.065, 12, 36), accentMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 1.27;
      prodGroup.add(rim);
    } else if (t.id === 'led') {
      // Luminária LED Lightbox 3D com brilho emissivo
      const box = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.75, 0.68), bodyMat);
      prodGroup.add(box);

      const bezel = new THREE.Mesh(new THREE.BoxGeometry(3.68, 1.82, 0.14), accentMat);
      bezel.position.z = 0.30;
      prodGroup.add(bezel);

      const face = new THREE.Mesh(new THREE.PlaneGeometry(3.46, 1.62), faceMat);
      face.position.z = 0.38;
      prodGroup.add(face);
    } else if (t.id === 'cracha') {
      const sh = roundedRectShape(3.2, 1.55, 0.24);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 3 });
      geo.center();
      prodGroup.add(new THREE.Mesh(geo, accentMat));

      const face = new THREE.Mesh(new THREE.PlaneGeometry(3.04, 1.42), faceMat);
      face.position.z = 0.135;
      prodGroup.add(face);
    } else if (t.id === 'topo') {
      // Topo de bolo com haste 3D
      const sh = roundedRectShape(3.1, 1.35, 0.22);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
      geo.center();
      const topMesh = new THREE.Mesh(geo, accentMat);
      topMesh.position.y = 0.55;
      prodGroup.add(topMesh);

      const face = new THREE.Mesh(new THREE.PlaneGeometry(2.96, 1.24), faceMat);
      face.position.set(0, 0.55, 0.115);
      prodGroup.add(face);

      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 1.65, 12), accentMat);
      stick.position.y = -0.82;
      prodGroup.add(stick);
    } else {
      // Marca-páginas vertical elegante
      const sh = roundedRectShape(1.28, 3.0, 0.24);
      const hole = new THREE.Path();
      hole.absarc(0, 1.18, 0.12, 0, Math.PI * 2, true);
      sh.holes.push(hole);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.10, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3 });
      geo.center();
      prodGroup.add(new THREE.Mesh(geo, accentMat));

      const face = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 2.32), faceMat);
      face.position.set(0, -0.18, 0.08);
      prodGroup.add(face);
    }

    const sc = TAM_SCALE[+$('tam').value];
    prodGroup.scale.set(sc, sc, sc);
  }

  function calcularPreco() {
    const t = TIPOS[tipoIdx];
    const tamIdx = +$('tam').value;
    const acab = $('acabamento').value;
    const logoExtra = logoUrl ? 6 : 0;
    return Math.round((t.base * TAM_MULT[tamIdx] + ACAB_EXTRA[acab] + logoExtra) * 10) / 10;
  }

  function renderMonte() {
    const t = TIPOS[tipoIdx];
    const tamIdx = +$('tam').value;
    $('v-logo-sz').textContent = $('logo-sz').value + '%';
    $('badge-tipo').textContent = t.nome + (logoUrl ? ' + Logo' : '');
    $('badge-dim').textContent = t.dims[tamIdx];
    $('preco-monte').textContent = brl(calcularPreco());
    drawPrintTexture();
    buildProductMesh();
  }

  function definirLogo(url, nome) {
    logoUrl = url;
    logoNome = nome;
    $('logo-thumb').src = url;
    $('logo-nome').textContent = nome;
    $('logo-ativo').hidden = false;
    const img = new Image();
    img.onload = () => { logoImg = img; renderMonte(); };
    img.src = url;
  }

  function carregarArquivoLogo(file) {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = ev => definirLogo(ev.target.result, file.name);
    reader.readAsDataURL(file);
  }

  $('logo-file').onchange = e => {
    if (e.target.files[0]) carregarArquivoLogo(e.target.files[0]);
    e.target.value = '';
  };
  $('logo-demo').onclick = () => definirLogo(LOGO_DEMO_SVG, 'logo-exemplo.svg');
  $('logo-remover').onclick = () => {
    logoUrl = '';
    logoNome = '';
    logoImg = null;
    $('logo-ativo').hidden = true;
    renderMonte();
  };

  const drop = $('logo-drop');
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('arrastando'); }));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('arrastando'); }));
  drop.addEventListener('drop', e => {
    const f = e.dataTransfer && e.dataTransfer.files[0];
    if (f) carregarArquivoLogo(f);
  });

  function pinta(nome, hex) {
    corNome = nome;
    corHex = hex;
    $('nomecor').textContent = nome;
    [...$('cores').children].forEach(b => b.setAttribute('aria-pressed', b.title === nome));
    renderMonte();
  }

  TIPOS.forEach((t, i) => {
    const b = document.createElement('button');
    b.className = 'btn sm';
    b.textContent = t.nome;
    b.setAttribute('aria-pressed', i === 0);
    b.onclick = () => {
      tipoIdx = i;
      rx = t.id === 'coaster' ? 0.35 : 0.18;
      ry = -0.35;
      [...$('tipos').children].forEach(x => x.setAttribute('aria-pressed', x === b));
      renderMonte();
    };
    $('tipos').append(b);
  });

  ICONES.forEach(([label, svg], i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = svg || '<span style="font-weight:800;font-size:1rem">∅</span>';
    b.title = label;
    b.setAttribute('aria-label', label);
    b.setAttribute('aria-pressed', i === 0);
    b.onclick = () => {
      iconeIdx = i;
      [...$('icones').children].forEach(x => x.setAttribute('aria-pressed', x === b));
      renderMonte();
    };
    $('icones').append(b);
  });

  CORES.forEach(([n, h]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.style.background = h;
    b.title = n;
    b.setAttribute('aria-label', n);
    b.onclick = () => pinta(n, h);
    $('cores').append(b);
  });

  $('livre').oninput = e => pinta('Personalizada ' + e.target.value, e.target.value);
  ['texto', 'letra', 'tam', 'acabamento', 'relevo', 'base-cor', 'logo-pos', 'logo-estilo', 'logo-sz'].forEach(id => {
    $(id).addEventListener('input', renderMonte);
    $(id).addEventListener('change', renderMonte);
  });

  $('pausa-chave').onclick = () => {
    pausado = !pausado;
    $('pausa-chave').textContent = pausado ? 'Retomar giro' : 'Pausar giro';
  };

  $('aleatorio-chave').onclick = () => {
    const ri = Math.floor(Math.random() * TIPOS.length);
    $('tipos').children[ri].click();
    const rc = CORES[Math.floor(Math.random() * CORES.length)];
    pinta(rc[0], rc[1]);
    const ric = Math.floor(Math.random() * ICONES.length);
    $('icones').children[ric].click();
    $('acabamento').selectedIndex = Math.floor(Math.random() * $('acabamento').options.length);
    renderMonte();
  };

  const resumoTexto = () => {
    const t = TIPOS[tipoIdx].nome;
    const tam = $('tam').selectedOptions[0].text;
    const acab = $('acabamento').selectedOptions[0].text;
    const letra = $('letra').selectedOptions[0].text;
    const txt = $('texto').value.trim();
    const soLogo = logoUrl && ($('logo-pos').value === 'so' || !txt);
    const ico = iconeIdx > 0 && !logoUrl ? ` · Ícone: ${ICONES[iconeIdx][0]}` : '';
    const parteTexto = soLogo ? `Somente logo (${logoNome} — enviarei o arquivo aqui)` : (txt ? `"${txt}"` : 'Sem texto') + (logoUrl ? ` + Logo (${logoNome} — enviarei o arquivo aqui)` : '');
    return `${t} · ${parteTexto}${ico} · ${corNome} · ${acab} · ${tam}${soLogo || !txt ? '' : ' · Letra ' + letra}`;
  };

  $('add-monte').onclick = e => {
    const txt = $('texto').value.trim();
    const soLogo = logoUrl && ($('logo-pos').value === 'so' || !txt);
    const det = soLogo ? `Somente logo (${logoNome})` : (txt ? `"${txt}"${logoUrl ? ' + Logo' : ''}` : (iconeIdx > 0 ? `Ícone ${ICONES[iconeIdx][0]}` : 'Liso'));
    carrinho.push({
      nome: TIPOS[tipoIdx].nome + (logoUrl ? ' c/ logo' : ' personalizado'),
      preco: calcularPreco(),
      detalhe: `${det} · ${corNome}`
    });
    atualizarCarrinho();
    voarParaCarrinho(e.currentTarget);
    e.currentTarget.textContent = 'Adicionado!';
    setTimeout(() => e.currentTarget.textContent = 'Adicionar ao carrinho', 1000);
  };

  $('quero').onclick = () => enviar(`Olá! Quero pedir esta peça personalizada:\n${resumoTexto()}\nEstimativa vista no site: ${brl(calcularPreco())}`);

  // Inicializa o renderizador 3D do palco
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas3d, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    scene = new THREE.Scene();
    cam = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    cam.position.set(0, 0.5, 6.2);
    cam.lookAt(0, 0, 0);

    prodGroup = new THREE.Group();
    scene.add(prodGroup);

    const kL = new THREE.DirectionalLight(0xfffaf0, 1.3); kL.position.set(4, 6, 6);
    const fL = new THREE.DirectionalLight(0xd8e8ff, 0.55); fL.position.set(-5, 2, 4);
    const rL = new THREE.DirectionalLight(0xc6ff00, 0.38); rL.position.set(-2, 4, -5);
    scene.add(kL, fL, rL, new THREE.HemisphereLight(0xffffff, 0x1a1a1a, 0.65));

    canvas3d.onpointerdown = e => { ant = [e.clientX, e.clientY]; canvas3d.setPointerCapture(e.pointerId); };
    canvas3d.onpointermove = e => {
      if (!ant) return;
      ry += (e.clientX - ant[0]) * 0.012;
      rx = Math.max(-0.9, Math.min(1.1, rx + (e.clientY - ant[1]) * 0.01));
      ant = [e.clientX, e.clientY];
    };
    canvas3d.onpointerup = canvas3d.onpointercancel = () => ant = null;

    pinta(...CORES[0]);

    (function loop() {
      requestAnimationFrame(loop);
      const w = canvas3d.clientWidth, h = canvas3d.clientHeight;
      if (!w || !h) return;
      const r = renderer.getPixelRatio();
      if (canvas3d.width !== Math.floor(w * r) || canvas3d.height !== Math.floor(h * r)) {
        renderer.setSize(w, h, false);
        cam.aspect = w / h;
        cam.updateProjectionMatrix();
      }
      if (!ant && !pausado) ry += 0.006;
      prodGroup.rotation.set(rx, ry, 0);
      renderer.render(scene, cam);
    })();
  } catch (e) {
    pinta(...CORES[0]);
  }
})();

