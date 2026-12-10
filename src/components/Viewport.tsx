import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import {
  AdditiveBlending,
  AmbientLight,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  DirectionalLight,
  Fog,
  GridHelper,
  Group,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  SRGBColorSpace,
  Scene,
  TetrahedronGeometry,
  Vector3,
  WebGLRenderer,
} from "three";
import { drawnBySoftware, getPace, noteGraphics, onPace } from "../lib/pace";
import { LILAC } from "../three/fillable";
import { OBJECTS, type ObjectInstance } from "../three/objects";

const NIGHT = 0x15121c;
const AXIS_X = 0xe0556b;
const AXIS_Y = 0x7fbf4d;
/** With no mouse or key for this long, the app counts as left alone. */
const LEFT_ALONE_MS = 30_000;

function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.5, "rgba(255,255,255,0.35)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

export interface ViewportHandle {
  /** One beat: call it when a finished task lands in the object. */
  kick: () => void;
}

interface Props {
  objectId: string;
  /** 0 to 1: how much of the object is filled. */
  progress: number;
  /** A moment in the full object's action, for sound. */
  onCue: (name: string) => void;
  /** The id of the object once it is full, or null when it stops being full. */
  onFull: (objectId: string | null) => void;
  ref?: Ref<ViewportHandle>;
}

export function Viewport({ objectId, progress, onCue, onFull, ref }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const cueRef = useRef(onCue);
  cueRef.current = onCue;
  const fullRef = useRef(onFull);
  fullRef.current = onFull;
  const targetRef = useRef(progress);
  targetRef.current = progress;
  const objectRef = useRef(objectId);
  objectRef.current = objectId;
  const kickRef = useRef(-1e9);

  useImperativeHandle(ref, () => ({ kick: () => (kickRef.current = performance.now()) }), []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return; // No WebGL: the list works on its own.
    }
    // A computer that cannot keep up is not asked for the extra pixels of a dense
    // screen, and at the lightest pace it draws fewer frames. The picture never
    // goes below the screen's own pixels: stretching a smaller one costs a weak
    // computer more than it saves, and it looks soft.
    const gl = renderer.getContext();
    const card = gl.getExtension("WEBGL_debug_renderer_info");
    noteGraphics(card ? String(gl.getParameter(card.UNMASKED_RENDERER_WEBGL)) : "");
    // With no graphics card at work every frame is paid for by the processor. The
    // object then rests until something happens to it, the way a 3D editor's own
    // viewport does, instead of turning all day.
    const still = drawnBySoftware();
    let resting = false;
    let stale = true; // the picture has to be drawn again, whatever else is true
    let pace = getPace();
    const sharpness = () => Math.min(window.devicePixelRatio, pace === 0 ? 2 : pace === 1 ? 1.5 : 1);
    renderer.setPixelRatio(sharpness());
    renderer.setClearColor(0x000000, 0);
    const canvas = renderer.domElement;
    // Out of flow, so the canvas's own pixel size can never affect layout.
    canvas.style.position = "absolute";
    canvas.style.inset = "0";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    host.appendChild(canvas);

    const scene = new Scene();
    scene.fog = new Fog(NIGHT, 6.5, 17);
    const camera = new PerspectiveCamera(30, 1, 0.1, 60);
    const target = new Vector3(0, -0.1, 0);

    scene.add(new AmbientLight(0xffffff, 0.65));
    const key = new DirectionalLight(0xffffff, 2.3);
    key.position.set(2.5, 3, 4);
    scene.add(key);
    const rim = new DirectionalLight(LILAC, 2);
    rim.position.set(-3, 1.5, -3);
    scene.add(rim);

    // Everything turns together, which reads as orbiting the camera.
    const world = new Group();
    scene.add(world);
    const holder = new Group(); // takes the beat when a task lands
    world.add(holder);

    // Viewport floor: grid, the two axis lines, and the object's glow on the ground.
    const floorY = -1.08;
    const grid = new GridHelper(40, 80, LILAC, LILAC);
    grid.position.y = floorY;
    const gridMat = grid.material as LineBasicMaterial;
    gridMat.transparent = true;
    gridMat.opacity = 0.17;
    world.add(grid);

    const axisGeoX = new BufferGeometry().setFromPoints([
      new Vector3(-20, floorY + 0.003, 0),
      new Vector3(20, floorY + 0.003, 0),
    ]);
    const axisGeoY = new BufferGeometry().setFromPoints([
      new Vector3(0, floorY + 0.003, -20),
      new Vector3(0, floorY + 0.003, 20),
    ]);
    const axisMatX = new LineBasicMaterial({ color: AXIS_X, transparent: true, opacity: 0.8 });
    const axisMatY = new LineBasicMaterial({ color: AXIS_Y, transparent: true, opacity: 0.7 });
    world.add(new Line(axisGeoX, axisMatX), new Line(axisGeoY, axisMatY));

    const glowTex = glowTexture();
    const glowGeo = new CircleGeometry(2.4, 48);
    const glowMat = new MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: AdditiveBlending,
      fog: false,
    });
    const glow = new Mesh(glowGeo, glowMat);
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = floorY + 0.006;
    world.add(glow);

    // Dust hanging in the air gives the space some depth.
    const DUST = 150;
    const dustPos = new Float32Array(DUST * 3);
    for (let i = 0; i < DUST; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 14;
      dustPos[i * 3 + 1] = -0.9 + Math.random() * 4.2;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 14;
    }
    const dustGeo = new BufferGeometry();
    dustGeo.setAttribute("position", new BufferAttribute(dustPos, 3));
    const dustMat = new PointsMaterial({
      color: LILAC,
      size: 1.7,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    });
    const dust = new Points(dustGeo, dustMat);
    world.add(dust);

    // When the object fills, shards burst out of it once.
    const burstGeo = new TetrahedronGeometry(0.07);
    const burstMat = new MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: AdditiveBlending,
      fog: false,
    });
    const burst = Array.from({ length: 30 }, () => {
      const mesh = new Mesh(burstGeo, burstMat);
      mesh.visible = false;
      world.add(mesh);
      return { mesh, v: new Vector3() };
    });
    let burstAt = -1;

    // The object on show. Switching it empties the fill so the new one fills up again.
    let inst: ObjectInstance | null = null;
    let loadedId = "";
    let shown = 0;
    let fullStart = -1;
    const load = (id: string) => {
      if (inst) {
        holder.remove(inst.root);
        inst.dispose();
      }
      if (fullStart >= 0) fullRef.current(null);
      const def = OBJECTS.find((o) => o.id === id) ?? OBJECTS[0];
      inst = def.build();
      holder.add(inst.root);
      glowMat.color.setHex(def.color);
      burstMat.color.setHex(def.color);
      loadedId = id;
      shown = 0;
      fullStart = -1;
    };
    const cue = (name: string) => cueRef.current(name);

    const resize = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (w === 0 || h === 0) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // In a tall, narrow viewport pull back so the object still fits side to side.
      const pull = Math.max(1, 0.92 / camera.aspect);
      camera.position.set(0, 0.75 * pull, 5.5 * pull);
      camera.lookAt(target);
      camera.updateProjectionMatrix();
      stale = true;
    };
    const redraw = () => (stale = true);
    document.addEventListener("visibilitychange", redraw);
    window.addEventListener("focus", redraw);
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();
    const offPace = onPace((next) => {
      pace = next;
      renderer.setPixelRatio(sharpness());
      resize();
    });

    // Orbit: drag to spin, release to coast back into the idle turn.
    let rotY = -0.5;
    let rotX = 0;
    let vel = 0;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let lastMove = 0;

    const onDown = (e: PointerEvent) => {
      if (dragging) return;
      dragging = true;
      canvas.setPointerCapture(e.pointerId);
      lastX = e.clientX;
      lastY = e.clientY;
      lastMove = performance.now();
      vel = 0;
      host.style.cursor = "grabbing";
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const now = performance.now();
      const dx = (e.clientX - lastX) * 0.011;
      const dy = (e.clientY - lastY) * 0.006;
      const dt = Math.max(0.008, (now - lastMove) / 1000);
      rotY += dx;
      rotX = Math.max(-0.35, Math.min(0.5, rotX + dy));
      vel = Math.max(-9, Math.min(9, dx / dt));
      lastX = e.clientX;
      lastY = e.clientY;
      lastMove = now;
    };
    const onUp = () => {
      dragging = false;
      host.style.cursor = "grab";
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    const start = performance.now();
    let last = start;
    let raf = 0;

    // When the app was last touched. Left alone for a while with nothing happening
    // to the object, its slow turn is drawn half as often; the first touch brings
    // the full picture back.
    let touched = start;
    let quiet = false;
    const touch = () => (touched = performance.now());
    const TOUCHES = ["pointermove", "pointerdown", "keydown", "wheel"] as const;
    TOUCHES.forEach((name) => window.addEventListener(name, touch, { passive: true }));
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      // Draw about 60 times a second at most, however fast the screen refreshes,
      // and half that while another window has the focus or the computer is struggling.
      const away = quiet && now - touched > LEFT_ALONE_MS;
      if (now - last < (document.hasFocus() && pace < 2 && !away ? 12.6 : 31)) return;
      if (
        resting &&
        !stale &&
        !dragging &&
        objectRef.current === loadedId &&
        targetRef.current === shown &&
        now - kickRef.current > 1400
      ) {
        last = now;
        return;
      }
      const elapsed = (now - last) / 1000;
      const dt = Math.min(0.05, elapsed);
      last = now;
      const calm = reduceMotion.matches;

      if (objectRef.current !== loadedId) load(objectRef.current);
      const obj = inst!;

      // Fill eases toward the real progress. It uses real elapsed time, so after the
      // window has been hidden (frames paused) it is already caught up when shown again.
      const goal = targetRef.current;
      shown = calm ? goal : shown + (goal - shown) * (1 - Math.exp(-Math.min(elapsed, 2) * 4.5));
      if (Math.abs(goal - shown) < 0.0005) shown = goal;
      obj.setFill(shown);

      if (!dragging) {
        // Linger on the front and back, where shapes read best; move quickly through the side views.
        const idle = calm || still ? 0 : 0.17 + 0.95 * Math.sin(rotY) ** 2;
        vel += (idle - vel) * (1 - Math.exp(-dt * 2.2));
        rotY += vel * dt;
        rotX += (0 - rotX) * (1 - Math.exp(-dt * 2.5));
      }
      world.rotation.set(rotX, rotY, 0);

      // Full: the object starts doing its own thing.
      if (goal >= 1 && shown > 0.99) {
        if (fullStart < 0) {
          fullStart = now;
          fullRef.current(loadedId);
          if (!calm) {
            burstAt = now;
            for (const p of burst) {
              // A random direction, biased upward.
              const a = Math.random() * Math.PI * 2;
              const up = 0.2 + Math.random() * 0.9;
              const out = Math.sqrt(1 - Math.min(1, up * up) * 0.6);
              p.v.set(Math.cos(a) * out, up, Math.sin(a) * out).multiplyScalar(1.5 + Math.random() * 1.8);
              p.mesh.position.set(0, 0, 0);
              p.mesh.visible = true;
            }
          }
        }
      } else if (fullStart >= 0) {
        fullStart = -1;
        fullRef.current(null);
      }
      obj.update({
        t: (now - start) / 1000,
        dt,
        fullT: fullStart < 0 ? -1 : (now - fullStart) / 1000,
        calm,
        cue,
      });

      if (burstAt >= 0) {
        const bt = (now - burstAt) / 1000;
        if (bt > 1.4) {
          burstAt = -1;
          burst.forEach((p) => (p.mesh.visible = false));
        } else {
          for (const p of burst) {
            p.v.y -= 2.4 * dt;
            p.mesh.position.addScaledVector(p.v, dt);
            p.mesh.rotation.x += dt * 7;
            p.mesh.rotation.y += dt * 5;
          }
          burstMat.opacity = 0.95 * (1 - bt / 1.4);
        }
      }

      if (!calm) dust.rotation.y = ((now - start) / 1000) * 0.012;

      // A finished task lands as one beat.
      let scale = 1;
      let flash = obj.flash;
      if (!calm) {
        const k = (now - kickRef.current) / 1000;
        if (k >= 0 && k < 1.4) {
          scale += 0.13 * Math.exp(-5.5 * k) * Math.sin(15 * k);
          flash = Math.max(flash, Math.exp(-4 * k));
        }
      }
      holder.scale.setScalar(scale);
      for (const part of obj.parts) part.solid.emissiveIntensity = 0.16 + 0.6 * flash;
      glowMat.opacity = shown * (0.42 + 0.3 * flash);

      renderer.render(scene, camera);
      stale = false;
      // Nothing is happening to the object but its own slow turn.
      quiet = !dragging && shown === goal && fullStart < 0 && burstAt < 0 && now - kickRef.current > 1400;
      resting = still && quiet && Math.abs(vel) < 0.004 && Math.abs(rotX) < 0.004;
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      offPace();
      document.removeEventListener("visibilitychange", redraw);
      window.removeEventListener("focus", redraw);
      TOUCHES.forEach((name) => window.removeEventListener(name, touch));
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      inst?.dispose();
      if (fullStart >= 0) fullRef.current(null);
      [axisGeoX, axisGeoY, glowGeo, dustGeo, burstGeo, grid.geometry].forEach((g) => g.dispose());
      [axisMatX, axisMatY, glowMat, dustMat, burstMat, gridMat].forEach((m) => m.dispose());
      glowTex.dispose();
      renderer.dispose();
      // Give the graphics memory back now rather than whenever the browser gets round to it.
      renderer.forceContextLoss();
      canvas.remove();
    };
  }, []);

  const def = OBJECTS.find((o) => o.id === objectId) ?? OBJECTS[0];
  const pct = Math.round(progress * 100);

  return (
    <div
      ref={hostRef}
      role="img"
      aria-label={`A low-poly ${def.name.toLowerCase()} in a 3D viewport, ${pct}% filled. Drag to turn it.`}
      className="absolute inset-0 cursor-grab touch-none select-none"
    />
  );
}
