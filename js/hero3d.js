/* =========================================================
   HERO 3D — TORUS KNOT COM LÍQUIDO REALISTA INTERATIVO
   ========================================================= */
(() => {
  try {
    const c = $('cena');
    const R = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, powerPreference: 'high-performance', precision: 'highp' });
    R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 3));
    const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, .1, 100);
    cam.position.set(0, 1.6, 9);
    cam.lookAt(0, 0, 0);

    const u = {
      nivel: { value: .16 },
      tx: { value: 0 },
      tz: { value: 0 },
      t: { value: 0 },
      amp: { value: .018 },
      agito: { value: 0 }
    };

    const liquido = new THREE.ShaderMaterial({
      uniforms: u,
      side: THREE.DoubleSide,
      transparent: true,
      vertexShader: `
        varying vec3 vPos, vNorm, vView;
        void main() {
          vec4 w = modelMatrix * vec4(position, 1.0);
          vPos = w.xyz;
          vNorm = normalize(mat3(modelMatrix) * normal);
          vView = cameraPosition - w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }
      `,
      fragmentShader: `
        precision highp float;
        uniform float nivel, tx, tz, t, amp, agito;
        varying vec3 vPos, vNorm, vView;

        float onda(vec2 xz, float time) {
          float w = 0.0;
          w += sin(xz.x * 3.4 + time * 5.2) * 0.45;
          w += cos(xz.y * 4.1 - time * 4.6) * 0.38;
          w += sin((xz.x * 2.7 + xz.y * 2.9) + time * 6.8) * 0.24;
          w += cos((xz.x * 5.6 - xz.y * 4.8) - time * 8.1) * 0.14;
          return w;
        }

        float hash31(vec3 p) {
          p = fract(p * vec3(443.897, 441.423, 437.195));
          p += dot(p, p.yzx + 19.19);
          return fract((p.x + p.y) * p.z);
        }

        float bolhas(vec3 p, float time) {
          vec3 q = p * 5.5;
          q.y -= time * (0.9 + agito * 1.4);
          q.x += sin(q.y * 1.4 + time * 2.2) * 0.25;
          vec3 id = floor(q);
          vec3 f = fract(q) - 0.5;
          float rnd = hash31(id);
          vec3 offset = (vec3(rnd, fract(rnd * 17.3), fract(rnd * 31.7)) - 0.5) * 0.55;
          float d = length(f - offset);
          float raio = mix(0.04, 0.11, fract(rnd * 7.1));
          return (1.0 - smoothstep(raio * 0.25, raio, d)) * step(0.72 - agito * 0.25, rnd);
        }

        void main() {
          float waveVal = onda(vPos.xz, t);
          float h = nivel + tx * vPos.x + tz * vPos.z + amp * waveVal;
          if (vPos.y > h) discard;

          vec3 V = normalize(vView);
          vec3 L1 = normalize(vec3(0.45, 0.82, 0.55));
          vec3 L2 = normalize(vec3(-0.65, 0.35, -0.45));
          float depth = max(0.0, h - vPos.y);

          // Paleta verde-limão realista: núcleo profundo -> borda luminosa
          vec3 deepCol = vec3(0.24, 0.44, 0.01);
          vec3 midCol  = vec3(0.68, 0.96, 0.02);
          vec3 topCol  = vec3(0.90, 1.00, 0.48);

          if (!gl_FrontFacing) {
            // Superfície superior do líquido com normal calculada pelas ondas
            float eps = 0.04;
            float dhx = tx + amp * (onda(vPos.xz + vec2(eps, 0.0), t) - waveVal) / eps;
            float dhz = tz + amp * (onda(vPos.xz + vec2(0.0, eps), t) - waveVal) / eps;
            vec3 Ntop = normalize(vec3(-dhx, 1.0, -dhz));

            float diff = 0.48 + 0.52 * max(dot(Ntop, L1), 0.0);
            float fresnel = pow(max(1.0 - max(dot(Ntop, V), 0.0), 0.0001), 3.0);
            vec3 H1 = normalize(L1 + V);
            float spec1 = pow(max(dot(Ntop, H1), 0.0001), 96.0);
            vec3 H2 = normalize(L2 + V);
            float spec2 = pow(max(dot(Ntop, H2), 0.0001), 36.0);

            // Espuma sutil nas cristas quando agitado
            float crista = smoothstep(0.35, 1.05, waveVal) * (0.18 + agito * 0.65);
            vec3 surf = mix(midCol, topCol, 0.55 + fresnel * 0.45) * diff;
            surf += vec3(1.0, 1.0, 0.92) * (spec1 * 1.15 + spec2 * 0.25 + crista * 0.45);
            gl_FragColor = vec4(surf, 0.95);
            return;
          }

          // Volume submerso visto através do vidro
          vec3 N = normalize(vNorm);
          float NdotV = max(dot(N, V), 0.0);
          float fresnel = pow(max(1.0 - NdotV, 0.0001), 2.8);

          // Absorção Beer-Lambert por profundidade
          float absorb = exp(-depth * 0.85);
          vec3 bodyCol = mix(deepCol, midCol, absorb);

          // Subsurface scattering (brilho translúcido quando a luz atravessa)
          float sss = pow(max(dot(V, -L1 + N * 0.45), 0.0001), 3.0) * 0.45;
          float diff1 = 0.32 + 0.68 * max(dot(N, L1), 0.0);
          float diff2 = 0.22 * max(dot(N, L2), 0.0);

          // Cáusticas internas animadas
          float caust = sin(vPos.x * 7.5 + t * 3.1 + sin(vPos.z * 6.0 - t * 2.4))
                      * cos(vPos.y * 6.5 - t * 2.7 + cos(vPos.x * 5.2));
          caust = pow(max(0.0001, caust * 0.5 + 0.5), 3.0) * exp(-depth * 0.65) * 0.26;

          // Menisco luminoso na linha d'água
          float menisco = 1.0 - smoothstep(0.0, 0.11, depth);
          float espuma = (1.0 - smoothstep(0.0, 0.055, depth)) * (0.28 + agito * 0.55) * (0.65 + 0.35 * sin(vPos.x * 18.0 + vPos.z * 16.0 + t * 7.0));

          // Micro-bolhas subindo no líquido
          float b = bolhas(vPos, t) * smoothstep(0.0, 0.14, depth);

          // Especular molhado nas paredes internas
          vec3 H1 = normalize(L1 + V);
          float spec = pow(max(dot(N, H1), 0.0001), 80.0) * 0.85;

          vec3 cor = bodyCol * (diff1 + diff2)
                   + topCol * (sss + caust + menisco * 0.42)
                   + vec3(0.95, 1.0, 0.80) * (fresnel * 0.35 + espuma * 0.45 + b * 0.55)
                   + vec3(1.0) * spec;

          float alpha = mix(0.92, 0.99, fresnel + menisco * 0.3);
          gl_FragColor = vec4(cor, alpha);
        }
      `
    });

    // Casca de vidro / resina transparente com Fresnel realista e reflexos nítidos
    const vidro = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec3 vNorm, vView;
        void main() {
          vec4 w = modelMatrix * vec4(position, 1.0);
          vNorm = normalize(mat3(modelMatrix) * normal);
          vView = cameraPosition - w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }
      `,
      fragmentShader: `
        precision highp float;
        varying vec3 vNorm, vView;
        void main() {
          vec3 N = normalize(vNorm);
          vec3 V = normalize(vView);
          vec3 L1 = normalize(vec3(0.5, 0.85, 0.6));
          vec3 L2 = normalize(vec3(-0.7, -0.2, 0.5));
          float fresnel = pow(max(1.0 - max(dot(N, V), 0.0), 0.0001), 3.4);
          float spec1 = pow(max(dot(N, normalize(L1 + V)), 0.0001), 140.0);
          float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0001), 60.0);
          vec3 col = mix(vec3(0.88, 1.0, 0.72), vec3(1.0), 0.65) * (fresnel * 0.85)
                   + vec3(1.0) * (spec1 * 1.35 + spec2 * 0.35);
          float alpha = clamp(0.05 + fresnel * 0.48 + spec1 * 0.75 + spec2 * 0.2, 0.0, 0.92);
          gl_FragColor = vec4(col, alpha);
        }
      `
    });

    const G = new THREE.Group();
    const malhaLiq = new THREE.Mesh(new THREE.TorusKnotGeometry(1.35, .455, 240, 40), liquido);
    const malhaVidro = new THREE.Mesh(new THREE.TorusKnotGeometry(1.35, .52, 240, 40), vidro);
    malhaVidro.renderOrder = 2;
    G.add(malhaLiq, malhaVidro);
    S.add(G);

    let ant = null, gy = 0, gx = 0, vx = 0, vz = 0, t = 0, antes = 0, agitoSuave = 0;
    let targetTx = 0, targetTz = 0, sensorRecebido = false, listenersAtivos = false;
    let baseBeta = null, ultGamma = null, ultBeta = null, ultGx = null, ultGy = null, ultGz = null;
    const pctEl = $('pct');

    function marcarSensorAtivo() {
      if (sensorRecebido) return;
      sensorRecebido = true;
      if (pctEl) {
        pctEl.classList.remove('sensor-btn');
        pctEl.textContent = 'Mexa o celular ou arraste';
      }
    }

    function ativarSensores() {
      if (listenersAtivos) return;
      listenersAtivos = true;

      addEventListener('deviceorientation', e => {
        if (e.gamma == null || e.beta == null) return;
        marcarSensorAtivo();
        if (baseBeta === null) baseBeta = Math.max(15, Math.min(75, e.beta));
        const g = Math.max(-60, Math.min(60, e.gamma));
        const b = Math.max(-55, Math.min(55, e.beta - baseBeta));
        // Inclinação contínua do nível do líquido acompanhando a gravidade
        targetTx = (g / 42) * 0.72;
        targetTz = (b / 42) * 0.68;
        // Impulso extra quando vira o celular rápido
        if (ultGamma !== null) {
          const dg = Math.max(-18, Math.min(18, g - ultGamma));
          const db = Math.max(-18, Math.min(18, b - ultBeta));
          vx = Math.max(-5.5, Math.min(5.5, vx + dg * 0.14));
          vz = Math.max(-5.5, Math.min(5.5, vz + db * 0.14));
        }
        ultGamma = g;
        ultBeta = b;
      }, true);

      addEventListener('devicemotion', e => {
        const a = e.acceleration;
        const ag = e.accelerationIncludingGravity;
        if (a && (a.x != null || a.y != null || a.z != null)) {
          const ax = a.x || 0, ay = a.y || 0, az = a.z || 0;
          const mag = Math.hypot(ax, ay, az);
          if (mag > 0.45) {
            marcarSensorAtivo();
            vx = Math.max(-5.5, Math.min(5.5, vx - ax * 0.58));
            vz = Math.max(-5.5, Math.min(5.5, vz + (az + ay * 0.4) * 0.48));
          }
        }
        // Fallback para aparelhos sem giroscópio dedicado (usa acelerômetro com gravidade)
        if (ag && ag.x != null && ag.y != null) {
          const gxNow = ag.x || 0, gyNow = ag.y || 0, gzNow = ag.z || 0;
          if (ultGx !== null) {
            const dx = gxNow - ultGx, dy = gyNow - ultGy, dz = gzNow - ultGz;
            if (Math.hypot(dx, dy, dz) > 0.6) {
              marcarSensorAtivo();
              vx = Math.max(-5.5, Math.min(5.5, vx - dx * 0.42));
              vz = Math.max(-5.5, Math.min(5.5, vz + (dz + dy * 0.35) * 0.38));
            }
          }
          if (ultGamma === null) {
            targetTx = Math.max(-0.72, Math.min(0.72, (-gxNow / 7.5) * 0.72));
            targetTz = Math.max(-0.68, Math.min(0.68, ((gzNow + 5.0) / 7.5) * 0.68));
          }
          ultGx = gxNow; ultGy = gyNow; ultGz = gzNow;
        }
      }, true);
    }

    // Sempre registra os listeners imediatamente (funciona direto no Android e em sessões já autorizadas do iOS)
    if ('DeviceOrientationEvent' in window || 'DeviceMotionEvent' in window) {
      ativarSensores();
    }

    // No iPhone (iOS 13+), a Apple exige um toque do usuário para liberar o sensor pela primeira vez
    const precisaPermissao =
      (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') ||
      (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function');

    let pedindoPermissao = false;
    async function pedirPermissaoSensor() {
      if (sensorRecebido || pedindoPermissao) return;
      pedindoPermissao = true;
      try {
        if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
          await DeviceOrientationEvent.requestPermission().catch(() => {});
        }
        if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
          await DeviceMotionEvent.requestPermission().catch(() => {});
        }
        ativarSensores();
      } finally {
        pedindoPermissao = false;
      }
    }

    if (precisaPermissao) {
      // Só mostra o aviso se o sensor ainda não começou a enviar dados sozinho
      setTimeout(() => {
        if (!sensorRecebido && pctEl) {
          pctEl.textContent = 'Toque na tela para ativar sensor 3D';
          pctEl.classList.add('sensor-btn');
          pctEl.onclick = pedirPermissaoSensor;
        }
      }, 350);
      // Qualquer primeiro toque em qualquer lugar da página já libera o sensor no iOS
      const onPrimeiroToque = () => {
        if (sensorRecebido) {
          removeEventListener('touchend', onPrimeiroToque, true);
          removeEventListener('click', onPrimeiroToque, true);
          return;
        }
        pedirPermissaoSensor();
      };
      addEventListener('touchend', onPrimeiroToque, true);
      addEventListener('click', onPrimeiroToque, true);
    }

    c.onpointerdown = e => {
      if (precisaPermissao && !sensorRecebido) pedirPermissaoSensor();
      ant = [e.clientX, e.clientY];
      c.style.cursor = 'grabbing';
      c.setPointerCapture(e.pointerId);
    };
    c.onpointermove = e => {
      if (!ant) return;
      const dx = e.clientX - ant[0], dy = e.clientY - ant[1];
      ant = [e.clientX, e.clientY];
      gy += dx * .01;
      gx = Math.max(-.85, Math.min(.85, gx + dy * .008));
      vx = Math.max(-4.5, Math.min(4.5, vx + dx * .038));
      vz = Math.max(-4.5, Math.min(4.5, vz + dy * .038));
    };
    c.onpointerup = c.onpointercancel = () => { ant = null; c.style.cursor = 'grab'; };

    (function quadro(ms) {
      requestAnimationFrame(quadro);
      const w = c.clientWidth, h = c.clientHeight, dt = Math.min((ms - antes) / 1000, .03);
      antes = ms;
      if (!w || !h) return;
      const r = Math.min(window.devicePixelRatio || 1, 3);
      if (R.getPixelRatio() !== r) R.setPixelRatio(r);
      if (c.width !== Math.floor(w * r) || c.height !== Math.floor(h * r)) {
        R.setSize(w, h, false);
        cam.aspect = w / h;
        cam.position.z = cam.aspect < 1.05 ? 9.0 / Math.max(cam.aspect, 0.78) : 9.0;
        cam.updateProjectionMatrix();
      }
      t += dt;
      // Física de oscilação com amortecimento fluido (acompanha inclinação do celular)
      vx += (-34 * (u.tx.value - targetTx) - 1.65 * vx) * dt; u.tx.value += vx * dt;
      vz += (-34 * (u.tz.value - targetTz) - 1.65 * vz) * dt; u.tz.value += vz * dt;
      const energia = Math.min((Math.abs(vx) + Math.abs(vz)) * 0.24 + (Math.abs(u.tx.value - targetTx) + Math.abs(u.tz.value - targetTz)) * 0.4, 1.0);
      agitoSuave += (energia - agitoSuave) * Math.min(1, dt * 6);
      u.agito.value = calmo ? 0 : agitoSuave;
      u.amp.value = (calmo ? 0 : .018) + agitoSuave * .12;
      u.t.value = t;
      G.rotation.set(gx, gy + (calmo ? 0 : t * .18), 0);
      R.render(S, cam);
    })(0);
  } catch (e) {
    $('cena').hidden = true;
    $('pct').hidden = true;
  }
})();

