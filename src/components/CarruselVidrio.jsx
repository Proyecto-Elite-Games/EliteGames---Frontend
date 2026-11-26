import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

/*
  Carrusel "vidrio líquido" (lente de refracción) con Three.js.
  Props:
    juegos        -> arreglo de juegos { id, titulo, categoria, imagen? | portada? | img? }
    wheelVertical -> true: la rueda vertical del mouse también mueve el carrusel
                     (bloquea el scroll de la página mientras el mouse está encima)
*/

const ASPECT = 1.509;
const STAGE = '#0b0f19'; // mismo color de fondo de la página, para que no se vea la caja

const portadaDe = (j) => j.imagen || j.portada || j.img || j.imagenUrl || j.cover || '';

const hash = (s) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
};

function envolver(g, texto, x, y, ancho, alto) {
  const palabras = String(texto).split(' ');
  const lineas = [];
  let linea = '';
  for (const p of palabras) {
    const prueba = linea ? `${linea} ${p}` : p;
    if (g.measureText(prueba).width > ancho && linea) {
      lineas.push(linea);
      linea = p;
    } else {
      linea = prueba;
    }
  }
  lineas.push(linea);
  lineas.forEach((l, i) => g.fillText(l, x, y + i * alto));
}

// Portada generada cuando el juego no trae imagen
function portadaCanvas(j) {
  const c = document.createElement('canvas');
  c.width = 604;
  c.height = 400;
  const g = c.getContext('2d');
  const hue = hash(String(j.titulo || 'juego')) % 360;
  const grad = g.createLinearGradient(0, 0, c.width, c.height);
  grad.addColorStop(0, `hsl(${hue},70%,38%)`);
  grad.addColorStop(1, `hsl(${(hue + 70) % 360},75%,12%)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, c.width, c.height);

  g.fillStyle = 'rgba(255,255,255,0.08)';
  g.beginPath();
  g.arc(c.width * 0.85, c.height * 0.2, 150, 0, Math.PI * 2);
  g.fill();

  g.fillStyle = 'rgba(255,255,255,0.75)';
  g.font = '600 22px Inter, Arial, sans-serif';
  g.textBaseline = 'alphabetic';
  g.fillText(String(j.categoria || j.genero || 'GENERAL').toUpperCase(), 36, 54);

  g.fillStyle = '#ffffff';
  g.font = '800 54px Inter, Arial, sans-serif';
  envolver(g, j.titulo || '', 36, c.height - 120, c.width - 72, 60);
  return c;
}

const VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const FRAG = `
precision highp float;
uniform sampler2D tMap;
uniform vec2 uRes;
uniform vec2 uPad;
uniform float uLens;
varying vec2 vUv;

vec2 toTex(vec2 uv) { return (uv * uRes + uPad) / (uRes + 2.0 * uPad); }
vec2 toUv(vec2 p, float aspect) { return vec2(p.x / aspect, p.y) + 0.5; }

void main() {
  float aspect = uRes.x / uRes.y;
  vec2 p = vUv - 0.5;
  p.x *= aspect;

  // lente centrada, rotada 65 grados en sentido horario
  float ang = radians(65.0);
  float ca = cos(ang);
  float sa = sin(ang);
  vec2 q = vec2(ca * p.x + sa * p.y, -sa * p.x + ca * p.y);
  vec2 halfSize = vec2(0.565, 1.0) * max(1.0, aspect / (1440.0 / 1028.0));
  vec2 n = q / halfSize;
  float d = length(n);

  float influence = (1.0 - smoothstep(0.93, 1.0, d)) * uLens;
  float rim = smoothstep(0.578, 1.0, d);
  float az = atan(n.y, n.x);

  vec2 dir = normalize(p + vec2(1e-5));
  vec2 tang = vec2(-dir.y, dir.x);
  float w = 0.55 * sin(2.0 * az) + 0.25 * sin(az);
  vec2 off = tang * w * rim * 0.6 * influence;

  vec2 ps = p + off;
  float rMax = max(length(p), 0.7825);
  float rs = length(ps);
  if (rs > rMax) ps *= rMax / rs;
  off = ps - p;

  // dispersion cromatica en los bordes
  float sm = smoothstep(0.55, 1.0, d);
  vec3 acc = vec3(0.0);
  vec3 wsum = vec3(0.0);
  for (int i = 0; i < 12; i++) {
    float t = float(i) / 11.0;
    vec3 wt = vec3(
      exp(-pow(t - 0.0, 2.0) / (2.0 * 0.38 * 0.38)),
      exp(-pow(t - 0.5, 2.0) / (2.0 * 0.38 * 0.38)),
      exp(-pow(t - 1.0, 2.0) / (2.0 * 0.38 * 0.38))
    );
    vec2 pp = ps + off * (float(i) * 0.004) * sm;
    vec3 c = texture2D(tMap, toTex(toUv(pp, aspect))).rgb;
    acc += c * wt;
    wsum += wt;
  }
  vec3 col = acc / wsum;

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

export default function CarruselVidrio({ juegos = [], wheelVertical = true }) {
  const hostRef = useRef(null);
  const [fallback, setFallback] = useState(false);

  const clave = juegos.map((j) => `${j.id}|${j.titulo}|${portadaDe(j)}`).join('~');

  useEffect(() => {
    const host = hostRef.current;
    if (!host || juegos.length === 0) return undefined;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'high-performance' });
      if (!renderer.getContext()) throw new Error('sin WebGL');
    } catch (e) {
      setFallback(true);
      return undefined;
    }
    setFallback(false);

    const canvas = renderer.domElement;
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', 'Carrusel de juegos más vendidos. Usa las flechas para navegar.');
    canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab;outline:none;';
    host.appendChild(canvas);
    renderer.setClearColor(new THREE.Color(STAGE), 1);

    // ---------- Pasada 1: tira plana hacia un render target con relleno ----------
    const sceneA = new THREE.Scene();
    const camA = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
    const rt = new THREE.WebGLRenderTarget(16, 16, { depth: false });

    const geo = new THREE.PlaneGeometry(1, 1);
    const textures = [];
    const materials = juegos.map((j) => {
      const tex = new THREE.CanvasTexture(portadaCanvas(j));
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      textures.push(tex);
      return new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
    });

    let disposed = false;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    juegos.forEach((j, i) => {
      const url = portadaDe(j);
      if (!url) return;
      loader.load(
        url,
        (tex) => {
          if (disposed) {
            tex.dispose();
            return;
          }
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = 4;
          const ar = tex.image.width / tex.image.height;
          if (ar > ASPECT) {
            tex.repeat.x = ASPECT / ar;
            tex.offset.x = (1 - tex.repeat.x) / 2;
          } else {
            tex.repeat.y = ar / ASPECT;
            tex.offset.y = (1 - tex.repeat.y) / 2;
          }
          const vieja = materials[i].map;
          materials[i].map = tex;
          materials[i].needsUpdate = true;
          textures.push(tex);
          if (vieja) vieja.dispose();
        },
        undefined,
        () => {}
      );
    });

    // Tres copias de la lista (repetida si hay pocos juegos)
    const N = juegos.length;
    const L = N * Math.ceil(8 / N);
    const meshes = [];
    for (let k = -1; k <= 1; k++) {
      for (let j = 0; j < L; j++) {
        const m = new THREE.Mesh(geo, materials[j % N]);
        m.userData = { j, k };
        sceneA.add(m);
        meshes.push(m);
      }
    }

    // ---------- Pasada 2: quad a pantalla completa con el lente ----------
    const sceneB = new THREE.Scene();
    const camB = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quadMat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: {
        tMap: { value: rt.texture },
        uRes: { value: new THREE.Vector2(1, 1) },
        uPad: { value: new THREE.Vector2(0, 0) },
        uLens: { value: reduce ? 1 : 0 },
      },
      depthTest: false,
      depthWrite: false,
    });
    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const quad = new THREE.Mesh(quadGeo, quadMat);
    quad.frustumCulled = false;
    sceneB.add(quad);

    // ---------- Medidas ----------
    let W = 1, H = 1, padX = 0, padY = 0, cw = 100, ch = 66, gap = 14, step = 114, total = step * L;
    const resize = () => {
      const r = host.getBoundingClientRect();
      W = Math.max(1, r.width);
      H = Math.max(1, r.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      padX = 0.44 * W;
      padY = 0.44 * H;
      const phone = W <= 640;
      cw = phone ? 0.64 * W : Math.min(0.205 * W, 470);
      ch = cw / ASPECT;
      gap = phone ? 10 : 14;
      step = cw + gap;
      total = step * L;

      renderer.setPixelRatio(dpr);
      renderer.setSize(W, H, false);

      // limita el area del render target para no gastar demasiada memoria de GPU
      const area = (W + 2 * padX) * (H + 2 * padY) * dpr * dpr;
      const k = Math.min(1, Math.sqrt((4096 * 4096 * 0.6) / area));
      rt.setSize(Math.ceil((W + 2 * padX) * dpr * k), Math.ceil((H + 2 * padY) * dpr * k));

      camA.left = -(W / 2 + padX);
      camA.right = W / 2 + padX;
      camA.top = H / 2 + padY;
      camA.bottom = -(H / 2 + padY);
      camA.updateProjectionMatrix();

      quadMat.uniforms.uRes.value.set(W, H);
      quadMat.uniforms.uPad.value.set(padX, padY);
    };
    resize();

    // ---------- Estado de interaccion ----------
    let target = 0, cur = 0, vel = 0;
    let dragging = false, lastX = 0;
    let lastInput = performance.now();
    let snapArmed = false;
    let hover = false, focused = false;
    let sc = 0;
    let entry = reduce ? 999 : 0;

    const marcarInput = () => {
      lastInput = performance.now();
      snapArmed = true;
    };
    const snapIndex = () => Math.round(target / step) * step;

    const onDown = (e) => {
      dragging = true;
      lastX = e.clientX;
      vel = 0;
      marcarInput();
      try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* noop */ }
      canvas.style.cursor = 'grabbing';
    };
    const onMove = (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      target -= dx;
      vel = vel * 0.5 + -dx * 0.5;
      marcarInput();
      if (reduce) cur = target;
    };
    const onUp = (e) => {
      if (!dragging) return;
      dragging = false;
      try { canvas.releasePointerCapture(e.pointerId); } catch (_) { /* noop */ }
      canvas.style.cursor = 'grab';
      if (reduce) vel = 0;
      marcarInput();
    };
    const onWheel = (e) => {
      const factor = e.deltaMode === 1 ? 16 : 1;
      const dx = e.deltaX * factor;
      const dy = e.deltaY * factor;
      const horizontal = Math.abs(dx) > Math.abs(dy);
      if (!horizontal && !wheelVertical) return;
      e.preventDefault();
      target += horizontal ? dx : dy;
      marcarInput();
      if (reduce) cur = target;
    };
    const onKey = (e) => {
      if (e.key === 'ArrowRight') target = snapIndex() + step;
      else if (e.key === 'ArrowLeft') target = snapIndex() - step;
      else if (e.key === 'Home') target = 0;
      else return;
      e.preventDefault();
      vel = 0;
      marcarInput();
      if (reduce) cur = target;
    };
    const onEnter = () => { hover = true; };
    const onLeave = () => { hover = false; };
    const onFocus = () => { focused = true; };
    const onBlur = () => { focused = false; };

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('lostpointercapture', onUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('keydown', onKey);
    canvas.addEventListener('pointerenter', onEnter);
    canvas.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('focus', onFocus);
    canvas.addEventListener('blur', onBlur);

    // ---------- Bucle unico ----------
    let raf = 0;
    let last = 0;
    let onScreen = true;
    let docVisible = !document.hidden;
    let activo = true;

    const wrap = (v) => ((((v + total / 2) % total) + total) % total) - total / 2;

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const f = dt * 60;

      if (entry < 10) entry += dt;

      if (!reduce) {
        if (!dragging && Math.abs(vel) > 0.05) {
          target += vel * f;
          vel *= Math.pow(0.865, f);
          lastInput = now;
        } else if (!dragging) {
          vel = 0;
        }
        if (!dragging && vel === 0 && snapArmed && now - lastInput > 120) {
          target = snapIndex();
          snapArmed = false;
        }
        if (!dragging && !hover && !focused && now - lastInput > 1800) {
          target += 0.48 * f;
        }
      }

      const prev = cur;
      if (reduce) cur = target;
      else cur += (target - cur) * (1 - Math.pow(1 - 0.09, f));

      const speed = f > 0 ? Math.abs(cur - prev) / f : 0;
      const objetivo = Math.min(speed / 60, 1) * 0.07;
      const coef = objetivo > sc ? 0.25 : 0.06;
      sc += (objetivo - sc) * (1 - Math.pow(1 - coef, f));

      const grow = reduce ? 1 : 0.35 + 0.65 * easeOut(clamp01((entry - 0.7) / 0.8));
      quadMat.uniforms.uLens.value = reduce ? 1 : easeOut(clamp01((entry - 1.0) / 1.0));

      const limite = W / 2 + padX + cw;
      for (const m of meshes) {
        const { j, k } = m.userData;
        const x = wrap(j * step - cur) + k * total;
        if (Math.abs(x) > limite) {
          m.visible = false;
          continue;
        }
        m.visible = true;
        const delay = clamp01((x + W / 2) / W) * 0.5;
        const rise = reduce ? 0 : (1 - easeOut(clamp01((entry - delay) / 0.7))) * H * 0.6;
        m.position.set(x, -rise, 0);
        m.scale.set(cw * (1 - sc), ch * (1 - sc) * grow, 1);
      }

      renderer.setRenderTarget(rt);
      renderer.render(sceneA, camA);
      renderer.setRenderTarget(null);
      renderer.render(sceneB, camB);
    };

    const start = () => {
      if (raf || disposed || !onScreen || !docVisible || !activo) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };
    const actualizar = () => (onScreen && docVisible && activo ? start() : stop());

    const io = new IntersectionObserver((entries) => {
      onScreen = entries[0].isIntersecting;
      actualizar();
    });
    io.observe(host);

    const onVis = () => {
      docVisible = !document.hidden;
      actualizar();
    };
    document.addEventListener('visibilitychange', onVis);

    const onMsg = (e) => {
      if (e.origin !== window.location.origin) return;
      if (e.data && typeof e.data.active === 'boolean') {
        activo = e.data.active;
        actualizar();
      }
    };
    window.addEventListener('message', onMsg);

    const ro = new ResizeObserver(() => {
      resize();
      if (reduce) frame(performance.now()), stop(), actualizar();
    });
    ro.observe(host);

    start();

    // ---------- Limpieza ----------
    return () => {
      disposed = true;
      stop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('message', onMsg);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('lostpointercapture', onUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('keydown', onKey);
      canvas.removeEventListener('pointerenter', onEnter);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('focus', onFocus);
      canvas.removeEventListener('blur', onBlur);
      sceneA.clear();
      sceneB.clear();
      geo.dispose();
      quadGeo.dispose();
      quadMat.dispose();
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      rt.dispose();
      renderer.dispose();
      if (canvas.parentNode === host) host.removeChild(canvas);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave, wheelVertical]);

  const itemsFallback = fallback
    ? juegos.map((j) => ({
        id: j.id,
        titulo: j.titulo,
        src: portadaDe(j) || portadaCanvas(j).toDataURL('image/jpeg', 0.85),
      }))
    : [];

  return (
    <section style={{ width: '100%' }}>
      <div
        ref={hostRef}
        style={{
          position: 'relative',
          width: '100%',
          height: 'clamp(340px, 46vw, 520px)',
          backgroundColor: STAGE,
          overflow: 'hidden',
        }}
      >
        {fallback && (
          <div style={{ display: 'flex', gap: '14px', height: '100%', alignItems: 'center', overflowX: 'auto', padding: '0 16px' }}>
            {itemsFallback.map((it) => (
              <img
                key={it.id}
                src={it.src}
                alt={it.titulo}
                style={{ height: '60%', aspectRatio: String(ASPECT), objectFit: 'cover', flex: '0 0 auto' }}
              />
            ))}
          </div>
        )}
      </div>
      <p style={{ textAlign: 'center', color: '#94a3b8', fontSize: '0.75rem', marginTop: '12px' }}>
        Desplaza o arrastra para explorar
      </p>
    </section>
  );
}