import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mapScrollToSilkJourney } from "@/modules/profile/silk-journey";

function buildCompactSubGeometry(
  source: THREE.BufferGeometry,
  triIndices: readonly number[]
): THREE.BufferGeometry {
  const posAttr = source.getAttribute("position");
  const maxVerts = posAttr ? posAttr.count : triIndices.length;
  // Flat Int32Array remap avoids ~16k JS Map allocations & GC pauses on low-end CPUs
  const remap = new Int32Array(maxVerts).fill(-1);
  const oldIndices = new Uint32Array(Math.min(maxVerts, triIndices.length));
  const newIndices = new Uint32Array(triIndices.length);
  let vCount = 0;

  for (let i = 0; i < triIndices.length; i++) {
    const oldIdx = triIndices[i]!;
    let mapped = remap[oldIdx]!;
    if (mapped === -1) {
      mapped = vCount++;
      remap[oldIdx] = mapped;
      oldIndices[mapped] = oldIdx;
    }
    newIndices[i] = mapped;
  }

  const out = new THREE.BufferGeometry();
  for (const attrName of Object.keys(source.attributes)) {
    const srcAttr = source.getAttribute(attrName);
    if (!srcAttr) continue;
    const itemSize = srcAttr.itemSize;
    const dstArray = new Float32Array(vCount * itemSize);
    for (let i = 0; i < vCount; i++) {
      const oi = oldIndices[i]!;
      const base = i * itemSize;
      dstArray[base] = srcAttr.getX(oi);
      if (itemSize > 1) dstArray[base + 1] = srcAttr.getY(oi);
      if (itemSize > 2) dstArray[base + 2] = srcAttr.getZ(oi);
      if (itemSize > 3) dstArray[base + 3] = srcAttr.getW(oi);
    }
    out.setAttribute(attrName, new THREE.BufferAttribute(dstArray, itemSize));
  }
  out.setIndex(new THREE.BufferAttribute(newIndices, 1));
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
}

function disposeObjectResources(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
      obj.geometry.dispose();
      const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of materials) {
        if (mat instanceof THREE.MeshStandardMaterial) {
          mat.map?.dispose();
          mat.normalMap?.dispose();
          mat.roughnessMap?.dispose();
          mat.metalnessMap?.dispose();
          mat.aoMap?.dispose();
          mat.emissiveMap?.dispose();
        }
        mat.dispose();
      }
    } else if (obj instanceof THREE.Sprite) {
      obj.material.dispose();
    }
  });
}

export interface SilkJourney3DController {
  readonly setProgress: (progress: number) => void;
  readonly setPointer: (nx: number, ny: number) => void;
  readonly resize: () => void;
  readonly start: () => void;
  readonly pause: () => void;
  readonly dispose: () => void;
}

interface RealisticMonumentNode {
  readonly group: THREE.Group;
  readonly heroPivot: THREE.Group;
  readonly glowMaterials: readonly THREE.MeshStandardMaterial[];
  readonly accentSpinners: readonly THREE.Object3D[];
  readonly haloSprite: THREE.Sprite | null;
  readonly defocusVeil: THREE.Sprite | null;
  readonly basePos: THREE.Vector3;
  readonly baseScale: number;
  readonly isClimax: boolean;
  readonly isFinale: boolean;
  readonly isFrontShowcase: boolean;
  loadReveal: number;
}

interface ProceduralTextures {
  readonly silkColor: THREE.CanvasTexture | null;
  readonly silkBump: THREE.CanvasTexture | null;
  readonly hammeredBump: THREE.CanvasTexture | null;
  readonly gununganColor: THREE.CanvasTexture | null;
  readonly gununganBump: THREE.CanvasTexture | null;
  readonly softGlow: THREE.CanvasTexture | null;
  readonly velvetMist: THREE.CanvasTexture | null;
  readonly starFlare: THREE.CanvasTexture | null;
}

interface SharedPBRMaterials {
  readonly antiqueGold: THREE.MeshPhysicalMaterial;
  readonly brightGold: THREE.MeshPhysicalMaterial;
  readonly burnishedBronze: THREE.MeshPhysicalMaterial;
  readonly silverSteel: THREE.MeshPhysicalMaterial;
  readonly lacquerCrimson: THREE.MeshPhysicalMaterial;
  readonly carvedTeak: THREE.MeshStandardMaterial;
  readonly obsidianStone: THREE.MeshStandardMaterial;
  readonly silkSpool: THREE.MeshPhysicalMaterial;
  readonly gununganFace: THREE.MeshPhysicalMaterial;
}

/* ============================================================================
   1. PROCEDURAL STUDIO PMREM ENVIRONMENT MAP (Photorealistic Metallic Reflections)
   ============================================================================ */
function createSanctuaryEnvMap(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x14040a);

  const panels: Array<{
    pos: [number, number, number];
    rot: [number, number, number];
    size: [number, number];
    color: number;
  }> = [
    // Overhead warm ivory key softbox
    { pos: [0, 8, 2], rot: [Math.PI / 2, 0, 0], size: [12, 8], color: 0xfff4dd },
    // Right champagne-gold studio reflector
    { pos: [9, 2.5, 3], rot: [0, -Math.PI / 2, 0], size: [10, 7], color: 0xffd77a },
    // Left warm crimson-amber accent reflector
    { pos: [-9, 1.5, 2], rot: [0, Math.PI / 2, 0], size: [9, 6], color: 0xc92a47 },
    // Rear-top crisp silver-pearl glint strip for razor highlights on the needle blade
    { pos: [1.5, 5.5, -8], rot: [0.35, 0, 0], size: [11, 2.4], color: 0xfff8eb },
    // Front fill strip
    { pos: [-2, 3, 9], rot: [0, Math.PI, 0], size: [8, 4], color: 0xffe4b3 },
    // Warm bronze floor bounce
    { pos: [0, -7, 0], rot: [-Math.PI / 2, 0, 0], size: [14, 14], color: 0x4f2b14 }
  ];

  const disposableGeoms: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];

  for (const p of panels) {
    const g = new THREE.PlaneGeometry(p.size[0], p.size[1]);
    const m = new THREE.MeshBasicMaterial({ color: p.color, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(p.pos[0], p.pos[1], p.pos[2]);
    mesh.rotation.set(p.rot[0], p.rot[1], p.rot[2]);
    envScene.add(mesh);
    disposableGeoms.push(g);
    disposableMats.push(m);
  }

  const envRT = pmrem.fromScene(envScene, 0.035);
  for (const g of disposableGeoms) g.dispose();
  for (const m of disposableMats) m.dispose();
  pmrem.dispose();

  return envRT;
}

/* ============================================================================
   2. PROCEDURAL REALISTIC TEXTURES (Woven Silk, Hammered Gold, Gunungan Relief)
   ============================================================================ */
function createProceduralTextures(): ProceduralTextures {
  if (typeof document === "undefined") {
    return {
      silkColor: null,
      silkBump: null,
      hammeredBump: null,
      gununganColor: null,
      gununganBump: null,
      softGlow: null,
      velvetMist: null,
      starFlare: null
    };
  }

  // A. Woven twisted silk micro-fiber color + bump map
  const silkW = 256;
  const silkH = 128;
  const sc = document.createElement("canvas");
  sc.width = silkW;
  sc.height = silkH;
  const sctx = sc.getContext("2d");

  const sb = document.createElement("canvas");
  sb.width = silkW;
  sb.height = silkH;
  const sbctx = sb.getContext("2d");

  if (sctx && sbctx) {
    const baseGrad = sctx.createLinearGradient(0, 0, 0, silkH);
    baseGrad.addColorStop(0, "#7c0a1e");
    baseGrad.addColorStop(0.32, "#c61c3a");
    baseGrad.addColorStop(0.55, "#e64a63");
    baseGrad.addColorStop(0.78, "#9e1028");
    baseGrad.addColorStop(1, "#7c0a1e");
    sctx.fillStyle = baseGrad;
    sctx.fillRect(0, 0, silkW, silkH);

    sbctx.fillStyle = "#666666";
    sbctx.fillRect(0, 0, silkW, silkH);

    // Fine twisted diagonal silk fibers & micro golden weft shimmer
    for (let i = -silkH; i < silkW + silkH; i += 4) {
      const isGoldWeft = i % 20 === 0;
      sctx.strokeStyle = isGoldWeft
        ? "rgba(255, 224, 140, 0.42)"
        : i % 8 === 0
          ? "rgba(255, 190, 200, 0.28)"
          : "rgba(68, 4, 16, 0.28)";
      sctx.lineWidth = isGoldWeft ? 1.15 : 1.0;
      sctx.beginPath();
      sctx.moveTo(i, 0);
      sctx.lineTo(i + silkH * 0.65, silkH);
      sctx.stroke();

      sbctx.strokeStyle = i % 8 === 0 ? "rgba(240, 240, 240, 0.65)" : "rgba(40, 40, 40, 0.55)";
      sbctx.lineWidth = 1.4;
      sbctx.beginPath();
      sbctx.moveTo(i, 0);
      sbctx.lineTo(i + silkH * 0.65, silkH);
      sbctx.stroke();
    }
  }

  const silkColor = new THREE.CanvasTexture(sc);
  silkColor.wrapS = THREE.RepeatWrapping;
  silkColor.wrapT = THREE.RepeatWrapping;
  silkColor.repeat.set(95, 2);
  silkColor.colorSpace = THREE.SRGBColorSpace;

  const silkBump = new THREE.CanvasTexture(sb);
  silkBump.wrapS = THREE.RepeatWrapping;
  silkBump.wrapT = THREE.RepeatWrapping;
  silkBump.repeat.set(95, 2);

  // B. Hand-hammered Javanese brass/gold micro-dimple bump texture
  const hb = document.createElement("canvas");
  hb.width = 128;
  hb.height = 128;
  const hctx = hb.getContext("2d");
  if (hctx) {
    hctx.fillStyle = "#808080";
    hctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 190; i++) {
      const s1 = Math.sin(i * 19.13) * 43758.5453;
      const s2 = Math.sin(i * 73.71) * 43758.5453;
      const s3 = Math.sin(i * 31.41) * 43758.5453;
      const x = (s1 - Math.floor(s1)) * 128;
      const y = (s2 - Math.floor(s2)) * 128;
      const r = 3 + (s3 - Math.floor(s3)) * 7;
      const g = hctx.createRadialGradient(x, y, 0.5, x, y, r);
      g.addColorStop(0, "rgba(185,185,185,0.45)");
      g.addColorStop(0.7, "rgba(95,95,95,0.28)");
      g.addColorStop(1, "rgba(128,128,128,0)");
      hctx.fillStyle = g;
      hctx.beginPath();
      hctx.arc(x, y, r, 0, Math.PI * 2);
      hctx.fill();
    }
  }
  const hammeredBump = new THREE.CanvasTexture(hb);
  hammeredBump.wrapS = THREE.RepeatWrapping;
  hammeredBump.wrapT = THREE.RepeatWrapping;
  hammeredBump.repeat.set(3, 3);

  // C. Carved Gunungan / Kayon gold-leaf Kalpataru Tree-of-Life texture + relief bump
  const gw = 256;
  const gh = 384;
  const gc = document.createElement("canvas");
  gc.width = gw;
  gc.height = gh;
  const gctx = gc.getContext("2d");

  const gb = document.createElement("canvas");
  gb.width = gw;
  gb.height = gh;
  const gbctx = gb.getContext("2d");

  if (gctx && gbctx) {
    const bg = gctx.createLinearGradient(0, 0, 0, gh);
    bg.addColorStop(0, "#750c1d");
    bg.addColorStop(0.5, "#590714");
    bg.addColorStop(1, "#3b040c");
    gctx.fillStyle = bg;
    gctx.fillRect(0, 0, gw, gh);

    gbctx.fillStyle = "#505050";
    gbctx.fillRect(0, 0, gw, gh);

    const drawGoldRelief = (fn: (ctx: CanvasRenderingContext2D) => void, lineW: number) => {
      gctx.strokeStyle = "#f2ca5c";
      gctx.fillStyle = "#f2ca5c";
      gctx.lineWidth = lineW;
      gctx.lineCap = "round";
      fn(gctx);

      gbctx.strokeStyle = "#e8e8e8";
      gbctx.fillStyle = "#e8e8e8";
      gbctx.lineWidth = lineW + 1;
      gbctx.lineCap = "round";
      fn(gbctx);
    };

    // Central trunk of Kalpataru (Tree of Life)
    drawGoldRelief((ctx) => {
      ctx.beginPath();
      ctx.moveTo(gw / 2, gh * 0.84);
      ctx.lineTo(gw / 2, gh * 0.14);
      ctx.stroke();
    }, 5);

    // Symmetrical filigree branches & curled gold leaves
    for (let lvl = 0; lvl < 5; lvl++) {
      const y = gh * (0.72 - lvl * 0.115);
      const spread = 88 - lvl * 14;
      for (const dir of [-1, 1]) {
        drawGoldRelief((ctx) => {
          ctx.beginPath();
          ctx.moveTo(gw / 2, y);
          ctx.bezierCurveTo(
            gw / 2 + dir * spread * 0.45,
            y - 12,
            gw / 2 + dir * spread * 0.85,
            y - 26,
            gw / 2 + dir * spread,
            y - 8
          );
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(gw / 2 + dir * spread * 0.92, y - 10, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }, 3.2);
      }
    }

    // Stepped Temple Gate (Gapura) motif near base
    drawGoldRelief((ctx) => {
      ctx.strokeRect(gw * 0.34, gh * 0.72, gw * 0.32, gh * 0.16);
      ctx.strokeRect(gw * 0.41, gh * 0.76, gw * 0.18, gh * 0.12);
    }, 3.5);

    // Radiant Sun/Lotus crown near spire apex
    drawGoldRelief((ctx) => {
      ctx.beginPath();
      ctx.arc(gw / 2, gh * 0.18, 12, 0, Math.PI * 2);
      ctx.stroke();
    }, 3);
  }

  const gununganColor = new THREE.CanvasTexture(gc);
  gununganColor.colorSpace = THREE.SRGBColorSpace;
  const gununganBump = new THREE.CanvasTexture(gb);

  // D. Soft radial bokeh/ember glow
  const sg = document.createElement("canvas");
  sg.width = 64;
  sg.height = 64;
  const sgctx = sg.getContext("2d");
  if (sgctx) {
    const grad = sgctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255, 250, 232, 1)");
    grad.addColorStop(0.24, "rgba(255, 214, 118, 0.78)");
    grad.addColorStop(0.58, "rgba(205, 58, 86, 0.24)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    sgctx.fillStyle = grad;
    sgctx.fillRect(0, 0, 64, 64);
  }
  const softGlow = new THREE.CanvasTexture(sg);

  // D2. Soft velvet Gaussian depth-blur mist for background monuments & smooth GLB emergence
  const vm = document.createElement("canvas");
  vm.width = 128;
  vm.height = 128;
  const vmctx = vm.getContext("2d");
  if (vmctx) {
    const vGrad = vmctx.createRadialGradient(64, 64, 6, 64, 64, 64);
    vGrad.addColorStop(0, "rgba(26, 5, 13, 0.94)");
    vGrad.addColorStop(0.38, "rgba(22, 4, 11, 0.78)");
    vGrad.addColorStop(0.7, "rgba(18, 3, 8, 0.36)");
    vGrad.addColorStop(1, "rgba(18, 3, 8, 0)");
    vmctx.fillStyle = vGrad;
    vmctx.fillRect(0, 0, 128, 128);
  }
  const velvetMist = new THREE.CanvasTexture(vm);
  velvetMist.colorSpace = THREE.SRGBColorSpace;

  // E. Crisp 4-point celestial star flare for the silk needle tip
  const sf = document.createElement("canvas");
  sf.width = 128;
  sf.height = 128;
  const sfctx = sf.getContext("2d");
  if (sfctx) {
    const cx = 64;
    const cy = 64;
    const core = sfctx.createRadialGradient(cx, cy, 0, cx, cy, 26);
    core.addColorStop(0, "rgba(255, 255, 255, 1)");
    core.addColorStop(0.28, "rgba(255, 236, 178, 0.92)");
    core.addColorStop(0.7, "rgba(245, 197, 66, 0.2)");
    core.addColorStop(1, "rgba(0, 0, 0, 0)");
    sfctx.fillStyle = core;
    sfctx.fillRect(0, 0, 128, 128);

    // Sharp horizontal & vertical optical flare beams
    const drawBeam = (angle: number, len: number, width: number, alpha: number) => {
      sfctx.save();
      sfctx.translate(cx, cy);
      sfctx.rotate(angle);
      const bGrad = sfctx.createLinearGradient(-len, 0, len, 0);
      bGrad.addColorStop(0, "rgba(255,244,210,0)");
      bGrad.addColorStop(0.42, `rgba(255,232,165,${alpha * 0.55})`);
      bGrad.addColorStop(0.5, `rgba(255,255,255,${alpha})`);
      bGrad.addColorStop(0.58, `rgba(255,232,165,${alpha * 0.55})`);
      bGrad.addColorStop(1, "rgba(255,244,210,0)");
      sfctx.fillStyle = bGrad;
      sfctx.fillRect(-len, -width / 2, len * 2, width);
      sfctx.restore();
    };
    drawBeam(0, 60, 2.2, 0.95);
    drawBeam(Math.PI / 2, 60, 2.2, 0.95);
    drawBeam(Math.PI / 4, 34, 1.3, 0.5);
    drawBeam(-Math.PI / 4, 34, 1.3, 0.5);
  }
  const starFlare = new THREE.CanvasTexture(sf);

  return {
    silkColor,
    silkBump,
    hammeredBump,
    gununganColor,
    gununganBump,
    softGlow,
    velvetMist,
    starFlare
  };
}

/* ============================================================================
   3. CUSTOM GLSL WHISPER-THIN FANTASY SILK LIGHT-AURA SHADER
   ============================================================================ */
function createSilkAuraMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    uniforms: {
      uTime: { value: 0 },
      uHeadT: { value: 0.05 }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uHeadT;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      void main() {
        // Center-soft volumetric silk glow with zero hard edges
        float facing = clamp(abs(dot(normalize(vNormalView), normalize(vViewDir))), 0.0, 1.0);
        float softBeam = pow(facing, 2.45);

        // Delicate travelling fantasy shimmer waves along the thread
        float wave1 = 0.62 + 0.38 * sin(vUv.x * 58.0 - uTime * 2.9);
        float wave2 = 0.72 + 0.28 * sin(vUv.x * 116.0 - uTime * 4.4 + 1.4);

        // Extra gentle luminescence right behind the sewing needle eye
        float nearNeedle = smoothstep(uHeadT - 0.14, uHeadT, vUv.x) * step(vUv.x, uHeadT + 0.015);

        vec3 roseSilkGlow = vec3(0.92, 0.24, 0.42);
        vec3 goldDustGlow = vec3(1.0, 0.88, 0.56);
        vec3 tint = mix(roseSilkGlow, goldDustGlow, 0.48 + 0.42 * wave1 + nearNeedle * 0.35);

        float alpha = softBeam * (0.24 * wave1 * wave2 + 0.26 * nearNeedle);
        gl_FragColor = vec4(tint, alpha);
      }
    `
  });
}

/* ============================================================================
   4. REALISTIC 3D FANTASY EMBROIDERY / SILK NEEDLE ("JARUM SUTRA")
      - Needle eye (lubang jarum) sits at local z = 0 where the silk thread feeds in
      - Razor-tapered silver-platinum shaft extends forward to z = +0.92
   ============================================================================ */
interface SilkNeedleAssembly {
  readonly group: THREE.Group;
  readonly spinBody: THREE.Group;
  readonly tipFlare: THREE.Sprite;
}

function buildSilkNeedle(
  mats: SharedPBRMaterials,
  textures: ProceduralTextures
): SilkNeedleAssembly {
  const group = new THREE.Group();
  const spinBody = new THREE.Group();
  group.add(spinBody);

  // A. Sculpted elongated Needle Eye (z = -0.04 .. +0.22) with visible open eye slot
  for (const side of [-1, 1]) {
    const cheekCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, -0.045),
      new THREE.Vector3(side * 0.022, 0, 0.025),
      new THREE.Vector3(side * 0.025, 0, 0.095),
      new THREE.Vector3(side * 0.02, 0, 0.165),
      new THREE.Vector3(0, 0, 0.22)
    ]);
    const cheekMesh = new THREE.Mesh(
      new THREE.TubeGeometry(cheekCurve, 18, 0.0085, 8, false),
      mats.brightGold
    );
    spinBody.add(cheekMesh);
  }

  // Smooth rounded gold cap closing the very rear tail of the eye
  const eyeTailCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.011, 10, 10),
    mats.brightGold
  );
  eyeTailCap.position.set(0, 0, -0.046);
  spinBody.add(eyeTailCap);

  // Taut luminous crimson-gold silk loop threaded right through the eye slot!
  const eyeThreadCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, -0.075),
    new THREE.Vector3(0, 0.009, 0.03),
    new THREE.Vector3(0, 0, 0.095),
    new THREE.Vector3(0, -0.009, 0.03),
    new THREE.Vector3(0, 0, -0.075)
  ]);
  const eyeThreadLoop = new THREE.Mesh(
    new THREE.TubeGeometry(eyeThreadCurve, 20, 0.0065, 8, false),
    mats.silkSpool
  );
  spinBody.add(eyeThreadLoop);

  // B. Heirloom Engraved Filigree Gold Collar (z = 0.20 .. 0.28)
  const collarGeom = new THREE.CylinderGeometry(0.022, 0.02, 0.075, 16);
  collarGeom.rotateX(Math.PI / 2);
  const collar = new THREE.Mesh(collarGeom, mats.antiqueGold);
  collar.position.set(0, 0, 0.238);
  spinBody.add(collar);

  for (const ringZ of [0.205, 0.272]) {
    const bead = new THREE.Mesh(
      new THREE.TorusGeometry(0.025, 0.0052, 8, 24),
      mats.brightGold
    );
    bead.position.set(0, 0, ringZ);
    spinBody.add(bead);
  }

  // C. Mirror-Polished Silver-Platinum Tapered Needle Shaft (z = 0.27 .. 0.94)
  // LatheGeometry revolves around Y; we rotateX(Math.PI/2) so Y maps onto +Z
  const shaftProfile = [
    new THREE.Vector2(0.022, 0.265),
    new THREE.Vector2(0.021, 0.42),
    new THREE.Vector2(0.0175, 0.58),
    new THREE.Vector2(0.0115, 0.74),
    new THREE.Vector2(0.0055, 0.855),
    new THREE.Vector2(0.0008, 0.945)
  ];
  const shaftGeom = new THREE.LatheGeometry(shaftProfile, 22);
  shaftGeom.rotateX(Math.PI / 2);
  const shaftMesh = new THREE.Mesh(shaftGeom, mats.silverSteel);
  spinBody.add(shaftMesh);

  // D. Celestial Star-Glint right at the razor needlepoint (z = 0.945)
  const flareMat = new THREE.SpriteMaterial({
    map: textures.starFlare ?? textures.softGlow ?? undefined,
    color: 0xfff3cc,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const tipFlare = new THREE.Sprite(flareMat);
  tipFlare.position.set(0, 0, 0.95);
  tipFlare.scale.setScalar(0.46);
  group.add(tipFlare);

  // Subtle guiding golden light casting realistic highlights along silk & nearby relics
  const guideLight = new THREE.PointLight(0xffe5a8, 4.4, 11.5, 1.5);
  guideLight.position.set(0, 0.1, 0.55);
  group.add(guideLight);

  return { group, spinBody, tipFlare };
}

/* ============================================================================
   5. NINE BESPOKE REALISTIC CULTURAL-FANTASY 3D MONUMENTS (2016 -> 2026)
   ============================================================================ */
function buildFloatingLotusPlinth(
  mats: SharedPBRMaterials,
  radius: number
): THREE.Group {
  const plinth = new THREE.Group();

  // Stepped dark obsidian stone base with bevel profile
  const baseProfile = [
    new THREE.Vector2(0.01, -0.22),
    new THREE.Vector2(radius * 0.55, -0.18),
    new THREE.Vector2(radius * 0.96, -0.08),
    new THREE.Vector2(radius * 1.04, -0.02),
    new THREE.Vector2(radius * 0.88, 0.04),
    new THREE.Vector2(radius * 0.84, 0.08),
    new THREE.Vector2(0.01, 0.08)
  ];
  const stoneBase = new THREE.Mesh(
    new THREE.LatheGeometry(baseProfile, 28),
    mats.obsidianStone
  );
  plinth.add(stoneBase);

  // Inlaid antique-gold bevel rings
  const rimTop = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.88, 0.016, 10, 42),
    mats.antiqueGold
  );
  rimTop.rotation.x = Math.PI / 2;
  rimTop.position.y = 0.045;
  plinth.add(rimTop);

  const rimMid = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 1.03, 0.012, 8, 42),
    mats.burnishedBronze
  );
  rimMid.rotation.x = Math.PI / 2;
  rimMid.position.y = -0.025;
  plinth.add(rimMid);

  // 8 Sculpted Golden Lotus Petals encircling the pedestal collar
  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, 0);
  petalShape.quadraticCurveTo(0.09, 0.08, 0, 0.22);
  petalShape.quadraticCurveTo(-0.09, 0.08, 0, 0);
  const petalGeom = new THREE.ExtrudeGeometry(petalShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.006,
    bevelThickness: 0.006
  });
  petalGeom.center();

  for (let p = 0; p < 8; p++) {
    const angle = (p / 8) * Math.PI * 2;
    const petal = new THREE.Mesh(petalGeom, mats.antiqueGold);
    petal.position.set(
      Math.cos(angle) * (radius * 0.82),
      0.06,
      Math.sin(angle) * (radius * 0.82)
    );
    petal.rotation.y = -angle + Math.PI / 2;
    petal.rotation.x = -0.45;
    plinth.add(petal);
  }

  return plinth;
}

function buildMonumentByChapter(
  index: number,
  mats: SharedPBRMaterials,
  textures: ProceduralTextures,
  glowMaterials: THREE.MeshStandardMaterial[],
  accentSpinners: THREE.Object3D[]
): THREE.Group {
  const hero = new THREE.Group();

  const makeLanternCoreMat = (color: number, emissive: number, intensity = 1.25) => {
    const m = new THREE.MeshStandardMaterial({
      color,
      emissive,
      emissiveIntensity: intensity,
      roughness: 0.22,
      metalness: 0.05
    });
    glowMaterials.push(m);
    return m;
  };

  if (index === 0) {
    // 2016: Lentera Blencong Wayang (Surakarta & Siak)
    const plinth = buildFloatingLotusPlinth(mats, 0.64);
    plinth.position.y = -0.78;
    hero.add(plinth);

    // Ornate curved teak & brass hanging arch (Gayor Blencong)
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.52, -0.7, 0),
      new THREE.Vector3(-0.56, 0.15, 0),
      new THREE.Vector3(-0.28, 0.78, 0),
      new THREE.Vector3(0, 0.92, 0),
      new THREE.Vector3(0.28, 0.78, 0),
      new THREE.Vector3(0.56, 0.15, 0),
      new THREE.Vector3(0.52, -0.7, 0)
    ]);
    hero.add(new THREE.Mesh(new THREE.TubeGeometry(archCurve, 44, 0.036, 10, false), mats.carvedTeak));
    hero.add(new THREE.Mesh(new THREE.TubeGeometry(archCurve, 44, 0.018, 8, false), mats.antiqueGold));

    // Crown finial on top of the arch
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 8), mats.brightGold);
    crest.position.set(0, 1.03, 0);
    hero.add(crest);

    // Hanging bronze chain & sculpted Blencong oil lamp body
    const lamp = new THREE.Group();
    lamp.position.y = 0.06;
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.42, 8), mats.antiqueGold);
    chain.position.y = 0.62;
    lamp.add(chain);

    const lampProfile = [
      new THREE.Vector2(0.01, -0.34),
      new THREE.Vector2(0.09, -0.26),
      new THREE.Vector2(0.32, -0.14),
      new THREE.Vector2(0.36, -0.04),
      new THREE.Vector2(0.2, 0.02),
      new THREE.Vector2(0.24, 0.22),
      new THREE.Vector2(0.38, 0.28),
      new THREE.Vector2(0.14, 0.42),
      new THREE.Vector2(0.01, 0.48)
    ];
    lamp.add(new THREE.Mesh(new THREE.LatheGeometry(lampProfile, 26), mats.burnishedBronze));

    // Luminous sculptural Blencong flame heart
    const flameProfile = [
      new THREE.Vector2(0.01, -0.02),
      new THREE.Vector2(0.11, 0.05),
      new THREE.Vector2(0.09, 0.15),
      new THREE.Vector2(0.03, 0.24),
      new THREE.Vector2(0.002, 0.3)
    ];
    const flameMat = makeLanternCoreMat(0xfff4d4, 0xffad33, 1.55);
    const flame = new THREE.Mesh(new THREE.LatheGeometry(flameProfile, 18), flameMat);
    flame.position.y = -0.02;
    lamp.add(flame);

    // Sweeping gilded Garuda wing ornaments flanking the Blencong
    for (const dir of [-1, 1]) {
      const wingCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(dir * 0.22, 0.04, 0),
        new THREE.Vector3(dir * 0.44, 0.2, -0.04),
        new THREE.Vector3(dir * 0.56, 0.42, 0.02)
      ]);
      lamp.add(new THREE.Mesh(new THREE.TubeGeometry(wingCurve, 18, 0.022, 8, false), mats.brightGold));
    }

    hero.add(lamp);
    accentSpinners.push(lamp);
  } else if (index === 1) {
    // 2017: Kumparan Tenun Sutra Agung (Batang & Jawa Tengah)
    const plinth = buildFloatingLotusPlinth(mats, 0.62);
    plinth.position.y = -0.78;
    hero.add(plinth);

    // Antique-brass weaving bobbin tilted gracefully on a spindle
    const bobbinGroup = new THREE.Group();
    bobbinGroup.position.y = 0.02;
    bobbinGroup.rotation.z = -0.34;

    // Lathe-turned rosewood & gold bobbin flanges
    const flangeProfile = [
      new THREE.Vector2(0.01, -0.58),
      new THREE.Vector2(0.12, -0.54),
      new THREE.Vector2(0.36, -0.46),
      new THREE.Vector2(0.38, -0.38),
      new THREE.Vector2(0.18, -0.34),
      new THREE.Vector2(0.16, 0.34),
      new THREE.Vector2(0.38, 0.38),
      new THREE.Vector2(0.36, 0.46),
      new THREE.Vector2(0.12, 0.54),
      new THREE.Vector2(0.01, 0.58)
    ];
    bobbinGroup.add(new THREE.Mesh(new THREE.LatheGeometry(flangeProfile, 30), mats.carvedTeak));

    // Gold cap bands on both flanges
    for (const y of [-0.42, 0.42]) {
      const capRing = new THREE.Mesh(new THREE.TorusGeometry(0.375, 0.02, 10, 36), mats.brightGold);
      capRing.rotation.x = Math.PI / 2;
      capRing.position.y = y;
      bobbinGroup.add(capRing);
    }

    // Thick barrel of shimmering crimson-gold wound silk thread around bobbin core
    const woundProfile = [
      new THREE.Vector2(0.17, -0.34),
      new THREE.Vector2(0.28, -0.22),
      new THREE.Vector2(0.31, 0),
      new THREE.Vector2(0.28, 0.22),
      new THREE.Vector2(0.17, 0.34)
    ];
    bobbinGroup.add(new THREE.Mesh(new THREE.LatheGeometry(woundProfile, 30), mats.silkSpool));

    // Polished silver spindle axis piercing the bobbin
    const spindle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 1.48, 14),
      mats.silverSteel
    );
    bobbinGroup.add(spindle);
    hero.add(bobbinGroup);

    // Calibrated antique-brass loom gimbal ring orbiting slowly
    const loomRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.76, 0.022, 12, 64),
      mats.antiqueGold
    );
    loomRing.rotation.x = Math.PI * 0.26;
    loomRing.rotation.y = Math.PI * 0.18;
    hero.add(loomRing);
    accentSpinners.push(loomRing);
  } else if (index === 2) {
    // 2018: Custom 3D PBR TMII Anjungan Jawa Tengah Model (loaded asynchronously with Joglo fallback)
    const stageGroup = new THREE.Group();

    const fallbackGroup = new THREE.Group();
    fallbackGroup.name = "pos2-fallback";

    const plinth = buildFloatingLotusPlinth(mats, 0.72);
    plinth.position.y = -0.68;
    fallbackGroup.add(plinth);

    const joglo = new THREE.Group();
    joglo.position.y = -0.58;
    const floor1 = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.09, 1.06), mats.obsidianStone);
    floor1.position.y = 0.04;
    const lowerRoof = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.84, 0.24, 4),
      mats.lacquerCrimson
    );
    lowerRoof.rotation.y = Math.PI / 4;
    lowerRoof.position.y = 0.8;
    const upperRoof = new THREE.Mesh(
      new THREE.ConeGeometry(0.46, 0.56, 4),
      mats.burnishedBronze
    );
    upperRoof.rotation.y = Math.PI / 4;
    upperRoof.position.y = 1.21;
    joglo.add(floor1, lowerRoof, upperRoof);
    fallbackGroup.add(joglo);
    stageGroup.add(fallbackGroup);

    const glbSlot = new THREE.Group();
    glbSlot.name = "pos2-glb-slot";
    glbSlot.position.y = 0.02;
    glbSlot.rotation.x = 0.2;
    stageGroup.add(glbSlot);

    hero.add(stageGroup);
  } else if (index === 3) {
    // 2019: Custom 3D PBR Sindoro-Sumbing & Lengger Model (loaded asynchronously with twin-peak fallback)
    const stageGroup = new THREE.Group();

    const fallbackGroup = new THREE.Group();
    fallbackGroup.name = "pos3-fallback";

    const plinth = buildFloatingLotusPlinth(mats, 0.72);
    plinth.position.y = -0.74;
    fallbackGroup.add(plinth);

    const peakLeft = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.74, 7), mats.obsidianStone);
    peakLeft.position.set(-0.26, -0.34, -0.06);
    const peakRight = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.66, 7), mats.obsidianStone);
    peakRight.position.set(0.28, -0.38, 0.06);
    fallbackGroup.add(peakLeft, peakRight);
    stageGroup.add(fallbackGroup);

    const glbSlot = new THREE.Group();
    glbSlot.name = "pos3-glb-slot";
    glbSlot.position.y = 0.02;
    glbSlot.rotation.x = 0.18;
    stageGroup.add(glbSlot);

    hero.add(stageGroup);
  } else if (index === 4) {
    // 2020: Custom 3D PBR Semarang Irama Syariah Model (loaded asynchronously with lantern fallback)
    const stageGroup = new THREE.Group();

    const fallbackGroup = new THREE.Group();
    fallbackGroup.name = "pos4-fallback";

    const plinth = buildFloatingLotusPlinth(mats, 0.62);
    plinth.position.y = -0.78;
    fallbackGroup.add(plinth);

    const coreProfile = [
      new THREE.Vector2(0.01, -0.44),
      new THREE.Vector2(0.28, -0.34),
      new THREE.Vector2(0.36, -0.05),
      new THREE.Vector2(0.32, 0.24),
      new THREE.Vector2(0.18, 0.48),
      new THREE.Vector2(0.01, 0.62)
    ];
    const pearlCoreMat = makeLanternCoreMat(0xfff5db, 0xffbe55, 1.35);
    const lanternMesh = new THREE.Mesh(new THREE.LatheGeometry(coreProfile, 24), pearlCoreMat);
    lanternMesh.position.y = -0.1;
    fallbackGroup.add(lanternMesh);
    stageGroup.add(fallbackGroup);

    const glbSlot = new THREE.Group();
    glbSlot.name = "pos4-glb-slot";
    glbSlot.position.y = 0.04;
    stageGroup.add(glbSlot);

    hero.add(stageGroup);
  } else if (index === 5) {
    // 2021 CLIMAX: Custom 3D PBR Grand Eurofest Gold Trophy (loaded asynchronously with chalice fallback)
    const stageGroup = new THREE.Group();

    const fallbackGroup = new THREE.Group();
    fallbackGroup.name = "pos5-fallback";

    const plinth = buildFloatingLotusPlinth(mats, 0.78);
    plinth.position.y = -0.84;
    fallbackGroup.add(plinth);

    const trophy = new THREE.Group();
    trophy.position.y = -0.74;

    const cupProfile = [
      new THREE.Vector2(0.01, 0.0),
      new THREE.Vector2(0.42, 0.02),
      new THREE.Vector2(0.36, 0.12),
      new THREE.Vector2(0.16, 0.22),
      new THREE.Vector2(0.1, 0.38),
      new THREE.Vector2(0.15, 0.46),
      new THREE.Vector2(0.1, 0.56),
      new THREE.Vector2(0.32, 0.74),
      new THREE.Vector2(0.48, 1.02),
      new THREE.Vector2(0.54, 1.24),
      new THREE.Vector2(0.49, 1.26),
      new THREE.Vector2(0.43, 1.0),
      new THREE.Vector2(0.24, 0.78),
      new THREE.Vector2(0.01, 0.74)
    ];
    trophy.add(new THREE.Mesh(new THREE.LatheGeometry(cupProfile, 40), mats.brightGold));

    const bowlBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.475, 0.024, 12, 48),
      mats.lacquerCrimson
    );
    bowlBand.rotation.x = Math.PI / 2;
    bowlBand.position.y = 1.02;
    trophy.add(bowlBand);
    fallbackGroup.add(trophy);
    stageGroup.add(fallbackGroup);

    const glbSlot = new THREE.Group();
    glbSlot.name = "pos5-glb-slot";
    glbSlot.position.y = 0.04;
    stageGroup.add(glbSlot);

    hero.add(stageGroup);
  } else if (index === 6) {
    // 2022–2023: Custom 3D PBR Ramayana Crown surrounded by orbiting Bows & Arrows (split from GLB)
    const stageGroup = new THREE.Group();

    const fallbackGroup = new THREE.Group();
    fallbackGroup.name = "pos6-fallback";

    const plinth = buildFloatingLotusPlinth(mats, 0.68);
    plinth.position.y = -0.8;
    fallbackGroup.add(plinth);

    const candiProfile = [
      new THREE.Vector2(0.01, -0.72),
      new THREE.Vector2(0.46, -0.68),
      new THREE.Vector2(0.44, -0.44),
      new THREE.Vector2(0.36, -0.38),
      new THREE.Vector2(0.28, -0.06),
      new THREE.Vector2(0.2, 0.26),
      new THREE.Vector2(0.08, 0.72),
      new THREE.Vector2(0.01, 0.92)
    ];
    fallbackGroup.add(new THREE.Mesh(new THREE.LatheGeometry(candiProfile, 8), mats.obsidianStone));
    stageGroup.add(fallbackGroup);

    // Center slot for the Royal Mahkota (Crown)
    const crownSlot = new THREE.Group();
    crownSlot.name = "pos6-crown-slot";
    crownSlot.position.y = 0.06;
    stageGroup.add(crownSlot);

    // Tilted 3D celestial orbit carrying 4 golden Bows & Arrows encircling the Crown
    const orbitTilt = new THREE.Group();
    orbitTilt.position.y = 0.04;
    orbitTilt.rotation.x = 0.28;
    orbitTilt.rotation.z = -0.1;

    const orbitSpinner = new THREE.Group();
    orbitSpinner.name = "pos6-orbit-spinner";
    const orbitGuideRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.16, 0.011, 10, 84),
      mats.antiqueGold
    );
    orbitGuideRing.rotation.x = Math.PI / 2;
    orbitSpinner.add(orbitGuideRing);
    orbitTilt.add(orbitSpinner);
    accentSpinners.push(orbitSpinner);
    stageGroup.add(orbitTilt);

    hero.add(stageGroup);
  } else if (index === 7) {
    // 2024–2025: Custom 3D PBR Dance Sculpture (loaded asynchronously with Astrolabe fallback)
    const stageGroup = new THREE.Group();

    const fallbackGroup = new THREE.Group();
    fallbackGroup.name = "pos7-fallback";

    const plinth = buildFloatingLotusPlinth(mats, 0.64);
    plinth.position.y = -0.82;
    fallbackGroup.add(plinth);

    const astrolabe = new THREE.Group();
    astrolabe.position.y = 0.04;

    const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.028, 12, 72), mats.antiqueGold);
    const ringMid = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.022, 12, 64), mats.brightGold);
    const ringInner = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.018, 10, 56), mats.silverSteel);
    ringMid.rotation.y = Math.PI * 0.38;
    ringInner.rotation.x = Math.PI * 0.42;
    astrolabe.add(ringOuter, ringMid, ringInner);
    accentSpinners.push(ringMid, ringInner);

    const sealDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.06, 32),
      mats.lacquerCrimson
    );
    sealDisc.rotation.x = Math.PI / 2;
    const sealRim = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.026, 12, 42), mats.brightGold);
    const sealCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 1),
      makeLanternCoreMat(0xfff4cf, 0xf5be3c, 1.3)
    );
    astrolabe.add(sealDisc, sealRim, sealCore);
    fallbackGroup.add(astrolabe);
    stageGroup.add(fallbackGroup);

    const glbSlot = new THREE.Group();
    glbSlot.name = "pos7-glb-slot";
    glbSlot.position.y = 0.04;
    stageGroup.add(glbSlot);

    hero.add(stageGroup);
  } else {
    // 2026 FINALE: Custom 3D PBR Emblem Nirwana Art Studio Wonosobo (centered floating hero, unobstructed)
    const sanctuary = new THREE.Group();

    // Temporary lightweight fallback shown only until /models/nirwana-finale-3d.glb finishes loading
    const fallbackGroup = new THREE.Group();
    fallbackGroup.name = "finale-fallback";
    fallbackGroup.position.y = -0.92;

    const kayonShape = new THREE.Shape();
    kayonShape.moveTo(0, 0);
    kayonShape.lineTo(0.56, 0);
    kayonShape.bezierCurveTo(0.68, 0.42, 0.56, 0.94, 0.28, 1.38);
    kayonShape.quadraticCurveTo(0.1, 1.66, 0, 1.84);
    kayonShape.quadraticCurveTo(-0.1, 1.66, -0.28, 1.38);
    kayonShape.bezierCurveTo(-0.56, 0.94, -0.68, 0.42, -0.56, 0);
    kayonShape.closePath();

    const outerKayonGeom = new THREE.ExtrudeGeometry(kayonShape, {
      depth: 0.075,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.028,
      bevelThickness: 0.024
    });
    outerKayonGeom.translate(0, 0, -0.0375);
    fallbackGroup.add(new THREE.Mesh(outerKayonGeom, mats.brightGold));

    const innerPlane = new THREE.Mesh(
      new THREE.ShapeGeometry(kayonShape, 24),
      mats.gununganFace
    );
    const uvAttr = innerPlane.geometry.attributes.uv;
    if (uvAttr) {
      for (let i = 0; i < uvAttr.count; i++) {
        const x = uvAttr.getX(i);
        const y = uvAttr.getY(i);
        uvAttr.setXY(i, (x + 0.68) / 1.36, y / 1.86);
      }
      uvAttr.needsUpdate = true;
    }
    innerPlane.scale.set(0.88, 0.9, 1);
    innerPlane.position.set(0, 0.08, 0.064);
    fallbackGroup.add(innerPlane);

    const innerBack = innerPlane.clone();
    innerBack.rotation.y = Math.PI;
    innerBack.position.z = -0.064;
    fallbackGroup.add(innerBack);
    sanctuary.add(fallbackGroup);

    // Mount point for the real PBR GLB hero model (centered cleanly around y = 0)
    const glbSlot = new THREE.Group();
    glbSlot.name = "finale-glb-slot";
    sanctuary.add(glbSlot);

    // Subtle stationary golden halo resting gently behind the emblem (never spins across the front)
    const haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.22, 0.015, 12, 72),
      mats.antiqueGold
    );
    haloRing.position.set(0, 0, -0.22);
    sanctuary.add(haloRing);

    hero.add(sanctuary);
  }

  return hero;
}

/* ============================================================================
   6. MAIN 3D SCENE CONTROLLER (Three.js WebGL + Fantasy Silk + Realistic Relics)
   ============================================================================ */
export function createSilkJourney3DScene(
  canvas: HTMLCanvasElement,
  totalStops: number,
  climaxIndex: number
): SilkJourney3DController | null {
  const initialW = canvas.parentElement?.clientWidth || window.innerWidth || 1280;
  const hwCores =
    typeof navigator !== "undefined" && typeof navigator.hardwareConcurrency === "number"
      ? navigator.hardwareConcurrency
      : 8;
  // Adaptive tier: keeps mobile & low-core CPUs butter-smooth while preserving 100% of 3D visuals
  const isCompactDevice = initialW < 900 || hwCores <= 4;
  const enableAccumulationMotionBlur = !isCompactDevice;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !isCompactDevice || (window.devicePixelRatio || 1) <= 1.25,
      alpha: false,
      preserveDrawingBuffer: enableAccumulationMotionBlur,
      powerPreference: isCompactDevice ? "default" : "high-performance"
    });
  } catch {
    return null;
  }

  renderer.autoClear = !enableAccumulationMotionBlur;
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, isCompactDevice ? 1.15 : 1.5)
  );
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  const bgColor = new THREE.Color(0x120308);
  const scene = new THREE.Scene();
  scene.background = bgColor;
  // Slightly richer velvet depth fog dissolves distant monuments naturally before culling (0 blink)
  scene.fog = new THREE.FogExp2(0x120308, 0.068);

  // Ultra-lightweight 2-triangle fullscreen quad for silky scroll motion-blur accumulation
  const fadeScene = new THREE.Scene();
  const fadeCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const fadeQuadGeom = new THREE.PlaneGeometry(2, 2);
  const fadeQuadMat = new THREE.MeshBasicMaterial({
    color: 0x120308,
    transparent: true,
    opacity: 1,
    depthTest: false,
    depthWrite: false,
    toneMapped: false
  });
  fadeScene.add(new THREE.Mesh(fadeQuadGeom, fadeQuadMat));

  // Studio PMREM reflection environment for lifelike brass, silver needle & satin silk
  const envRT = createSanctuaryEnvMap(renderer);
  scene.environment = envRT.texture;

  const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 120);

  // Sculpted Theatrical Lighting Rig
  const hemiLight = new THREE.HemisphereLight(0xfff1d6, 0x24040c, 0.85);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffe8bd, 2.2);
  keyLight.position.set(5.5, 8, 7.5);
  scene.add(keyLight);

  const rimCrimsonLight = new THREE.DirectionalLight(0xc21836, 1.45);
  rimCrimsonLight.position.set(-7.5, -1.5, 3);
  scene.add(rimCrimsonLight);

  const backGoldRim = new THREE.DirectionalLight(0xffd27a, 1.05);
  backGoldRim.position.set(1.5, 4, -9);
  scene.add(backGoldRim);

  // Two shared tracking monument spotlights replace 14 static per-stop PointLights (5x lighter PBR shader)
  const sharedKeySpotlight = new THREE.PointLight(0xffe9b5, 4.7, 16, 1.35);
  scene.add(sharedKeySpotlight);

  const sharedRimSpotlight = new THREE.PointLight(0xd92646, 2.25, 13, 1.5);
  scene.add(sharedRimSpotlight);

  // Generate procedural textures & shared physical PBR materials
  const textures = createProceduralTextures();

  const mats: SharedPBRMaterials = {
    antiqueGold: new THREE.MeshPhysicalMaterial({
      color: 0xdcb142,
      emissive: 0x3b2604,
      emissiveIntensity: 0.25,
      metalness: 0.92,
      roughness: 0.24,
      bumpMap: textures.hammeredBump ?? undefined,
      bumpScale: 0.01,
      clearcoat: 0.28
    }),
    brightGold: new THREE.MeshPhysicalMaterial({
      color: 0xf7cf64,
      emissive: 0x4d3406,
      emissiveIntensity: 0.3,
      metalness: 0.95,
      roughness: 0.16,
      bumpMap: textures.hammeredBump ?? undefined,
      bumpScale: 0.006,
      clearcoat: 0.45
    }),
    burnishedBronze: new THREE.MeshPhysicalMaterial({
      color: 0x9c6b2d,
      emissive: 0x261504,
      emissiveIntensity: 0.2,
      metalness: 0.86,
      roughness: 0.34,
      bumpMap: textures.hammeredBump ?? undefined,
      bumpScale: 0.014
    }),
    silverSteel: new THREE.MeshPhysicalMaterial({
      color: 0xf5f1ea,
      emissive: 0x2c2419,
      emissiveIntensity: 0.14,
      metalness: 0.98,
      roughness: 0.07,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06
    }),
    lacquerCrimson: new THREE.MeshPhysicalMaterial({
      color: 0x8d0f24,
      emissive: 0x32030b,
      emissiveIntensity: 0.34,
      metalness: 0.14,
      roughness: 0.22,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12
    }),
    carvedTeak: new THREE.MeshStandardMaterial({
      color: 0x3f2017,
      metalness: 0.08,
      roughness: 0.56,
      bumpMap: textures.hammeredBump ?? undefined,
      bumpScale: 0.008
    }),
    obsidianStone: new THREE.MeshStandardMaterial({
      color: 0x1d1116,
      metalness: 0.25,
      roughness: 0.42,
      bumpMap: textures.hammeredBump ?? undefined,
      bumpScale: 0.012
    }),
    silkSpool: new THREE.MeshPhysicalMaterial({
      color: 0xdc2646,
      map: textures.silkColor ?? undefined,
      bumpMap: textures.silkBump ?? undefined,
      bumpScale: 0.012,
      emissive: 0x730d20,
      emissiveIntensity: 0.52,
      metalness: 0.18,
      roughness: 0.3,
      sheen: 1.0,
      sheenColor: new THREE.Color(0xffe8a6),
      sheenRoughness: 0.22,
      iridescence: 0.58,
      iridescenceIOR: 1.35
    }),
    gununganFace: new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: textures.gununganColor ?? undefined,
      bumpMap: textures.gununganBump ?? undefined,
      bumpScale: 0.018,
      emissive: 0x380811,
      emissiveIntensity: 0.35,
      metalness: 0.36,
      roughness: 0.28,
      clearcoat: 0.65
    })
  };

  // Compute graceful sinuous 3D coordinates for every monument along -Z
  const stopSpacing = 6.8;
  const monumentPoints: THREE.Vector3[] = [];
  const silkWaypoints: THREE.Vector3[] = [];

  for (let i = 0; i < totalStops; i++) {
    const isLast = i === totalStops - 1;
    // Frame monuments cleanly opposite desktop editorial text overlays (including finale on right half!)
    const x = i % 2 === 0 ? 1.85 : -1.85;
    const y = isLast ? 0.05 : Math.sin(i * 0.85) * 0.64;
    const z = -i * stopSpacing;
    monumentPoints.push(new THREE.Vector3(x, y, z));

    // Thread the fine silk curve gracefully in front & around each monument's base
    const silkOffsetX = i % 2 === 0 ? -0.45 : 0.45;
    silkWaypoints.push(new THREE.Vector3(x + silkOffsetX, y - (isLast ? 0.92 : 0.58), z + 0.62));
  }

  // Start completely off-screen at the empty bottom-left edge so the needle enters only once scroll begins
  const curveControlPoints: THREE.Vector3[] = [
    new THREE.Vector3(-5.2, -1.65, 5.2),
    new THREE.Vector3(-2.35, -1.05, 2.75),
    ...silkWaypoints,
    new THREE.Vector3(1.85, -1.05, -(totalStops - 1) * stopSpacing - 2.4)
  ];
  const silkCurve = new THREE.CatmullRomCurve3(curveControlPoints, false, "catmullrom", 0.55);

  // Precompute exact arc-length parameter t along silkCurve for every milestone waypoint
  const curveProbeSteps = isCompactDevice ? 220 : 420;
  const curveProbePts = silkCurve.getPoints(curveProbeSteps);
  const waypointCurveT: number[] = silkWaypoints.map((wp) => {
    let bestT = 0.1;
    let bestDistSq = Infinity;
    for (let s = 0; s <= curveProbeSteps; s++) {
      const dSq = curveProbePts[s]!.distanceToSquared(wp);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestT = s / curveProbeSteps;
      }
    }
    return bestT;
  });

  // A. Whisper-faint destiny trace (starts invisible at scroll=0, fades in as silk enters)
  const guideGeom = new THREE.BufferGeometry().setFromPoints(
    silkCurve.getPoints(isCompactDevice ? 150 : 260)
  );
  const guideMat = new THREE.LineBasicMaterial({
    color: 0xf0cc6e,
    transparent: true,
    opacity: 0
  });
  scene.add(new THREE.Line(guideGeom, guideMat));

  // B. REAL ULTRA-THIN WOVEN FANTASY SILK CORE (adaptive tube density cuts mobile init time ~60%)
  const mainSilkGeom = new THREE.TubeGeometry(
    silkCurve,
    isCompactDevice ? 210 : 400,
    0.0145,
    isCompactDevice ? 7 : 10,
    false
  );
  const mainSilkIndexCount = mainSilkGeom.index ? mainSilkGeom.index.count : 0;
  mainSilkGeom.setDrawRange(0, 0);
  const mainSilkMesh = new THREE.Mesh(mainSilkGeom, mats.silkSpool);
  scene.add(mainSilkMesh);

  // C. Delicate Braided Gold Micro-Filament + Airy Rose-Pearl Fantasy Wisp
  const strandSamples = isCompactDevice ? 160 : 300;
  const frames = silkCurve.computeFrenetFrames(strandSamples, false);
  const goldStrandPts: THREE.Vector3[] = [];
  const wispStrandPts: THREE.Vector3[] = [];
  for (let i = 0; i <= strandSamples; i++) {
    const t = i / strandSamples;
    const pt = silkCurve.getPointAt(t);
    const n = frames.normals[i]!;
    const b = frames.binormals[i]!;

    const a1 = t * Math.PI * 2 * (totalStops * 3.4);
    goldStrandPts.push(
      pt
        .clone()
        .addScaledVector(n, Math.cos(a1) * 0.024)
        .addScaledVector(b, Math.sin(a1) * 0.024)
    );

    const a2 = -t * Math.PI * 2 * (totalStops * 1.9) + 1.2;
    wispStrandPts.push(
      pt
        .clone()
        .addScaledVector(n, Math.cos(a2) * 0.052)
        .addScaledVector(b, Math.sin(a2) * 0.052)
    );
  }

  const goldFilamentGeom = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(goldStrandPts),
    isCompactDevice ? 175 : 340,
    0.0046,
    isCompactDevice ? 5 : 7,
    false
  );
  const goldFilamentCount = goldFilamentGeom.index ? goldFilamentGeom.index.count : 0;
  goldFilamentGeom.setDrawRange(0, 0);
  scene.add(new THREE.Mesh(goldFilamentGeom, mats.brightGold));

  const wispFilamentGeom = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(wispStrandPts),
    isCompactDevice ? 145 : 280,
    0.0032,
    isCompactDevice ? 5 : 6,
    false
  );
  const wispFilamentCount = wispFilamentGeom.index ? wispFilamentGeom.index.count : 0;
  wispFilamentGeom.setDrawRange(0, 0);
  const wispMat = new THREE.MeshBasicMaterial({
    color: 0xffe4c4,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  scene.add(new THREE.Mesh(wispFilamentGeom, wispMat));

  // D. Whisper-Thin Fantasy Glow Aura Tube (Custom GLSL Fresnel + Shimmer Shader)
  const auraGeom = new THREE.TubeGeometry(
    silkCurve,
    isCompactDevice ? 170 : 320,
    0.068,
    isCompactDevice ? 8 : 12,
    false
  );
  const auraCount = auraGeom.index ? auraGeom.index.count : 0;
  auraGeom.setDrawRange(0, 0);
  const auraShaderMat = createSilkAuraMaterial();
  scene.add(new THREE.Mesh(auraGeom, auraShaderMat));

  // E. Realistic 3D Silver-Platinum & Gold Silk Needle ("Jarum Sutra", starts hidden off-screen at scroll=0)
  const needle = buildSilkNeedle(mats, textures);
  needle.group.scale.setScalar(1.28);
  needle.group.visible = false;
  scene.add(needle.group);

  // F. Build all 9 Realistic Cultural-Fantasy Monuments
  const nodes: RealisticMonumentNode[] = monumentPoints.map((pt, idx) => {
    const isClimax = idx === climaxIndex;
    const isFinale = idx === totalStops - 1;
    const group = new THREE.Group();
    group.position.copy(pt);

    const glowMaterials: THREE.MeshStandardMaterial[] = [];
    const accentSpinners: THREE.Object3D[] = [];
    const heroPivot = buildMonumentByChapter(
      idx,
      mats,
      textures,
      glowMaterials,
      accentSpinners
    );
    group.add(heroPivot);

    // Subtle soft sanctuary aura halo behind each realistic monument
    let haloSprite: THREE.Sprite | null = null;
    if (textures.softGlow) {
      const haloMat = new THREE.SpriteMaterial({
        map: textures.softGlow,
        color: isClimax ? 0xffe296 : isFinale ? 0xffd166 : 0xe3546c,
        transparent: true,
        opacity: isClimax || isFinale ? 0.36 : 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      haloSprite = new THREE.Sprite(haloMat);
      haloSprite.position.set(0, 0.1, -0.35);
      haloSprite.scale.setScalar(isClimax || isFinale ? 3.2 : 2.35);
      group.add(haloSprite);
    }

    // Soft velvety depth-blur veil in front of monument: blurs background stops & dissolves into focus
    let defocusVeil: THREE.Sprite | null = null;
    if (textures.velvetMist) {
      const veilMat = new THREE.SpriteMaterial({
        map: textures.velvetMist,
        color: 0xffffff,
        transparent: true,
        opacity: idx === 0 ? 0 : 0.72,
        depthWrite: false
      });
      defocusVeil = new THREE.Sprite(veilMat);
      defocusVeil.position.set(0, 0.05, 1.15);
      defocusVeil.scale.setScalar(isClimax || isFinale ? 4.4 : 3.7);
      group.add(defocusVeil);
    }

    scene.add(group);
    return {
      group,
      heroPivot,
      glowMaterials,
      accentSpinners,
      haloSprite,
      defocusVeil,
      basePos: pt.clone(),
      baseScale: isClimax ? 1.06 : isFinale ? 1.04 : idx === 7 || idx === 6 || idx === 4 || idx === 3 || idx === 2 ? 1.02 : 0.94,
      isClimax,
      isFinale,
      isFrontShowcase: isFinale || idx === 7 || idx === 6 || idx === 5 || idx === 4 || idx === 3 || idx === 2,
      loadReveal: 1
    };
  });

  // Load custom web-optimized 3D PBR GLB hero models into Pos 03..09 (2018–2026)
  const gltfLoader = new GLTFLoader();
  const loadedCustomModels: THREE.Object3D[] = [];

  const mountCustomPbrModel = (opts: {
    readonly node: RealisticMonumentNode | undefined;
    readonly slotName: string;
    readonly fallbackName: string;
    readonly url: string;
    readonly targetMaxSpan: number;
    readonly rotationY: number;
    readonly onDone: () => void;
  }) => {
    const slot = opts.node?.heroPivot.getObjectByName(opts.slotName);
    const fallback = opts.node?.heroPivot.getObjectByName(opts.fallbackName);
    if (!slot) {
      opts.onDone();
      return;
    }

    gltfLoader.load(
      opts.url,
      (gltf) => {
        const model = gltf.scene;
        if (isDisposed) {
          disposeObjectResources(model);
          opts.onDone();
          return;
        }

        // Single-pass bounding box (avoids redundant 34k-vertex traversal on low-end CPUs)
        model.rotation.y = opts.rotationY;
        model.updateMatrixWorld(true);

        const rawBox = new THREE.Box3().setFromObject(model);
        const rawSize = rawBox.getSize(new THREE.Vector3());
        const rawCenter = rawBox.getCenter(new THREE.Vector3());
        const maxSpan = Math.max(rawSize.x, rawSize.y);
        const uniformScale = maxSpan > 0.001 ? opts.targetMaxSpan / maxSpan : 2.0;
        model.scale.setScalar(uniformScale);
        model.position.set(
          -rawCenter.x * uniformScale,
          -rawCenter.y * uniformScale,
          -rawCenter.z * uniformScale
        );

        model.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            const matList = Array.isArray(child.material)
              ? child.material
              : [child.material];
            for (const mat of matList) {
              if (mat instanceof THREE.MeshStandardMaterial) {
                mat.envMapIntensity = 1.4;
                mat.needsUpdate = true;
              }
            }
          }
        });

        if (fallback && fallback.parent) {
          fallback.parent.remove(fallback);
          // Dispose only fallback's private geometries; keep shared PBR materials intact for other monuments
          fallback.traverse((child) => {
            if (child instanceof THREE.Mesh) {
              child.geometry.dispose();
            }
          });
        }

        loadedCustomModels.push(model);
        slot.add(model);
        if (opts.node) {
          // Trigger silky blur-to-sharp emergence instead of a sudden 1-frame pop/blink
          opts.node.loadReveal = 0;
        }
        if (!isRunning) {
          scene.background = bgColor;
          renderer.clear(true, true, true);
          renderer.render(scene, camera);
        }
        opts.onDone();
      },
      undefined,
      () => {
        // Keep procedural fallback intact if model download fails
        opts.onDone();
      }
    );
  };

  // Serialized priority GLB queue: streams at most 1 model at a time (closest stop first) so mobile never stutters
  interface DeferredModelTask {
    readonly stopIndex: number;
    state: "idle" | "queued" | "loading" | "done";
    readonly trigger: (onDone: () => void) => void;
  }

  let activeModelLoads = 0;
  let nextQueueTimer: number | null = null;
  let latestStopFloat = 0;

  const deferredModelTasks: DeferredModelTask[] = [
    {
      stopIndex: 2,
      state: "idle",
      trigger: (onDone) =>
        mountCustomPbrModel({
          node: nodes[2],
          slotName: "pos2-glb-slot",
          fallbackName: "pos2-fallback",
          url: "/models/nirwana-2018-3d.glb",
          targetMaxSpan: 2.35,
          rotationY: -Math.PI / 2,
          onDone
        })
    },
    {
      stopIndex: 3,
      state: "idle",
      trigger: (onDone) =>
        mountCustomPbrModel({
          node: nodes[3],
          slotName: "pos3-glb-slot",
          fallbackName: "pos3-fallback",
          url: "/models/nirwana-2019-3d.glb",
          targetMaxSpan: 2.35,
          rotationY: -Math.PI / 2,
          onDone
        })
    },
    {
      stopIndex: 4,
      state: "idle",
      trigger: (onDone) =>
        mountCustomPbrModel({
          node: nodes[4],
          slotName: "pos4-glb-slot",
          fallbackName: "pos4-fallback",
          url: "/models/nirwana-2020-3d.glb",
          targetMaxSpan: 2.15,
          rotationY: -Math.PI / 2,
          onDone
        })
    },
    {
      stopIndex: 5,
      state: "idle",
      trigger: (onDone) =>
        mountCustomPbrModel({
          node: nodes[5],
          slotName: "pos5-glb-slot",
          fallbackName: "pos5-fallback",
          url: "/models/nirwana-2021-3d.glb",
          targetMaxSpan: 2.18,
          rotationY: -Math.PI / 2,
          onDone
        })
    },
    {
      stopIndex: 6,
      state: "idle",
      trigger: (onDone) => {
        const pos6Node = nodes[6];
        const pos6CrownSlot = pos6Node?.heroPivot.getObjectByName("pos6-crown-slot");
        const pos6OrbitSpinner = pos6Node?.heroPivot.getObjectByName("pos6-orbit-spinner");
        const pos6Fallback = pos6Node?.heroPivot.getObjectByName("pos6-fallback");
        if (!pos6CrownSlot || !pos6OrbitSpinner) {
          onDone();
          return;
        }

        gltfLoader.load(
          "/models/nirwana-2022-3d.glb",
          (gltf) => {
            if (isDisposed) {
              disposeObjectResources(gltf.scene);
              onDone();
              return;
            }

            let sourceMesh: THREE.Mesh | null = null;
            gltf.scene.traverse((child) => {
              if (!sourceMesh && child instanceof THREE.Mesh) {
                sourceMesh = child;
              }
            });
            if (!sourceMesh) {
              disposeObjectResources(gltf.scene);
              onDone();
              return;
            }

            const meshRef: THREE.Mesh = sourceMesh;
            const srcGeom = meshRef.geometry;
            const posAttr = srcGeom.getAttribute("position");
            const indexAttr = srcGeom.index;
            if (!posAttr || !indexAttr) {
              disposeObjectResources(gltf.scene);
              onDone();
              return;
            }

            const crownIndices: number[] = [];
            const bowIndices: number[] = [];
            for (let i = 0; i < indexAttr.count; i += 3) {
              const i0 = indexAttr.getX(i);
              const i1 = indexAttr.getX(i + 1);
              const i2 = indexAttr.getX(i + 2);
              const avgZ = (posAttr.getZ(i0) + posAttr.getZ(i1) + posAttr.getZ(i2)) / 3;
              if (avgZ > -0.04) {
                crownIndices.push(i0, i1, i2);
              } else {
                bowIndices.push(i0, i1, i2);
              }
            }

            const sharedMat = meshRef.material;
            const matList = Array.isArray(sharedMat) ? sharedMat : [sharedMat];
            for (const m of matList) {
              if (m instanceof THREE.MeshStandardMaterial) {
                m.envMapIntensity = 1.45;
                m.needsUpdate = true;
              }
            }

            if (crownIndices.length > 0) {
              const crownGeom = buildCompactSubGeometry(srcGeom, crownIndices);
              const crownBox = crownGeom.boundingBox ?? new THREE.Box3();
              const crownSize = crownBox.getSize(new THREE.Vector3());
              const crownCenter = crownBox.getCenter(new THREE.Vector3());
              const crownScale = crownSize.y > 0.001 ? 1.38 / crownSize.y : 2.2;

              const crownWrapper = new THREE.Group();
              crownWrapper.rotation.y = -Math.PI / 2;
              const crownMesh = new THREE.Mesh(crownGeom, sharedMat);
              crownMesh.scale.setScalar(crownScale);
              crownMesh.position.set(
                -crownCenter.x * crownScale,
                -crownCenter.y * crownScale,
                -crownCenter.z * crownScale
              );
              crownWrapper.add(crownMesh);
              pos6CrownSlot.add(crownWrapper);
              loadedCustomModels.push(crownWrapper);
            }

            if (bowIndices.length > 0) {
              const bowGeom = buildCompactSubGeometry(srcGeom, bowIndices);
              const bowBox = bowGeom.boundingBox ?? new THREE.Box3();
              const bowSize = bowBox.getSize(new THREE.Vector3());
              const bowCenter = bowBox.getCenter(new THREE.Vector3());
              const bowScale = bowSize.y > 0.001 ? 0.92 / bowSize.y : 1.35;
              const orbitRadius = 1.16;
              const arrowCount = 4;

              for (let k = 0; k < arrowCount; k++) {
                const angle = (k / arrowCount) * Math.PI * 2;
                const holder = new THREE.Group();
                holder.position.set(Math.cos(angle) * orbitRadius, 0, Math.sin(angle) * orbitRadius);
                holder.rotation.y = -angle - Math.PI / 2;

                const bowMesh = new THREE.Mesh(bowGeom, sharedMat);
                bowMesh.scale.setScalar(bowScale);
                bowMesh.position.set(
                  -bowCenter.x * bowScale,
                  -bowCenter.y * bowScale,
                  -bowCenter.z * bowScale
                );
                holder.add(bowMesh);
                pos6OrbitSpinner.add(holder);
                loadedCustomModels.push(holder);
              }
            }

            srcGeom.dispose();

            if (pos6Fallback && pos6Fallback.parent) {
              pos6Fallback.parent.remove(pos6Fallback);
              pos6Fallback.traverse((child) => {
                if (child instanceof THREE.Mesh) {
                  child.geometry.dispose();
                }
              });
            }

            if (pos6Node) {
              pos6Node.loadReveal = 0;
            }

            if (!isRunning) {
              scene.background = bgColor;
              renderer.clear(true, true, true);
              renderer.render(scene, camera);
            }
            onDone();
          },
          undefined,
          () => {
            // Keep procedural fallback intact if model download fails
            onDone();
          }
        );
      }
    },
    {
      stopIndex: 7,
      state: "idle",
      trigger: (onDone) =>
        mountCustomPbrModel({
          node: nodes[7],
          slotName: "pos7-glb-slot",
          fallbackName: "pos7-fallback",
          url: "/models/nirwana-2024-3d.glb",
          targetMaxSpan: 2.18,
          rotationY: -Math.PI / 2,
          onDone
        })
    },
    {
      stopIndex: totalStops - 1,
      state: "idle",
      trigger: (onDone) =>
        mountCustomPbrModel({
          node: nodes[nodes.length - 1],
          slotName: "finale-glb-slot",
          fallbackName: "finale-fallback",
          url: "/models/nirwana-finale-3d.glb",
          targetMaxSpan: 2.02,
          rotationY: -Math.PI / 2,
          onDone
        })
    }
  ];

  const pumpModelQueue = () => {
    if (isDisposed || activeModelLoads > 0) return;
    let bestTask: DeferredModelTask | null = null;
    let bestDist = Infinity;
    for (const task of deferredModelTasks) {
      if (task.state !== "queued") continue;
      const d = Math.abs(latestStopFloat - task.stopIndex);
      if (d < bestDist) {
        bestDist = d;
        bestTask = task;
      }
    }
    if (!bestTask) return;
    bestTask.state = "loading";
    activeModelLoads = 1;
    bestTask.trigger(() => {
      if (bestTask) bestTask.state = "done";
      activeModelLoads = 0;
      if (!isDisposed) {
        // Brief breathing gap lets browser paint smooth 60fps frames between sequential GLB uploads
        nextQueueTimer = window.setTimeout(pumpModelQueue, isCompactDevice ? 90 : 35);
      }
    });
  };

  const triggerNearbyModels = (currentStopFloat: number) => {
    latestStopFloat = currentStopFloat;
    const radius = isCompactDevice ? 2.05 : 2.55;
    let queuedAny = false;
    for (const task of deferredModelTasks) {
      if (task.state === "idle" && Math.abs(currentStopFloat - task.stopIndex) <= radius) {
        task.state = "queued";
        queuedAny = true;
      }
    }
    if (queuedAny) {
      pumpModelQueue();
    }
  };

  // G. Atmospheric Sanctuary Firefly Embers + Fine Silk-Trail Stardust Motes
  const totalParticles = isCompactDevice ? 190 : 320;
  const silkTrailParticles = isCompactDevice ? 90 : 145;
  const particlePositions = new Float32Array(totalParticles * 3);
  const totalDepth = totalStops * stopSpacing + 9;
  for (let i = 0; i < totalParticles; i++) {
    const s1 = Math.sin(i * 12.9898) * 43758.5453;
    const s2 = Math.sin(i * 78.233) * 43758.5453;
    const s3 = Math.sin(i * 45.164) * 43758.5453;
    const r1 = s1 - Math.floor(s1);
    const r2 = s2 - Math.floor(s2);
    const r3 = s3 - Math.floor(s3);

    if (i < silkTrailParticles) {
      // Fine stardust hugging close to the winding silk thread
      const t = (i / silkTrailParticles) * 0.94 + 0.03;
      const onCurve = silkCurve.getPointAt(t);
      particlePositions[i * 3] = onCurve.x + (r1 - 0.5) * 0.9;
      particlePositions[i * 3 + 1] = onCurve.y + (r2 - 0.5) * 0.9;
      particlePositions[i * 3 + 2] = onCurve.z + (r3 - 0.5) * 0.9;
    } else {
      // Distant drifting sanctuary bokeh embers
      particlePositions[i * 3] = (r1 - 0.5) * 16;
      particlePositions[i * 3 + 1] = (r2 - 0.5) * 10;
      particlePositions[i * 3 + 2] = 4.5 - r3 * totalDepth;
    }
  }
  const particleGeom = new THREE.BufferGeometry();
  particleGeom.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
  const particleMat = new THREE.PointsMaterial({
    color: 0xffdf8c,
    size: 0.22,
    map: textures.softGlow ?? undefined,
    transparent: true,
    opacity: 0.68,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const particles = new THREE.Points(particleGeom, particleMat);
  scene.add(particles);

  // Runtime Animation State
  let targetProgress = 0;
  let smoothProgress = 0;
  let smoothMotionBlur = 0;
  let targetPtrX = 0;
  let targetPtrY = 0;
  let smoothPtrX = 0;
  let smoothPtrY = 0;
  let rafId: number | null = null;
  let isRunning = false;
  let isDisposed = false;
  let isStackedViewport = false;
  let isShortDesktop = false;
  let viewportAspect = 16 / 9;
  const clock = new THREE.Clock();
  let elapsed = 0;

  const zForward = new THREE.Vector3(0, 0, 1);
  const desiredCamPos = new THREE.Vector3();
  const desiredLookAt = new THREE.Vector3();
  const smoothLookAt = new THREE.Vector3(0, 0, -2);
  const tempFocusPt = new THREE.Vector3();

  const computeCameraTargets = (
    focusPt: THREE.Vector3,
    finaleWeight: number,
    outCam: THREE.Vector3,
    outLook: THREE.Vector3
  ) => {
    if (isStackedViewport) {
      // Mobile portrait & narrow tablet/windowed: center monument in upper 40% cleanly above text sheet
      const narrowPullback =
        viewportAspect < 0.74 ? (0.74 - viewportAspect) * 4.2 : 0;
      const camDistZ = 6.0 + narrowPullback + finaleWeight * 0.72;
      const lookDrop = viewportAspect < 0.7 ? 1.12 + finaleWeight * 0.14 : 0.86 + finaleWeight * 0.12;

      outCam.set(
        focusPt.x * 0.94 + smoothPtrX * 0.22,
        focusPt.y - 0.52 + smoothPtrY * 0.14,
        focusPt.z + camDistZ
      );
      outLook.set(focusPt.x * 0.98, focusPt.y - lookDrop, focusPt.z);
    } else {
      // Side-by-side desktop & short non-fullscreen laptop: frame monument opposite editorial column
      const shortPullback = isShortDesktop ? 0.55 : 0;
      const camDistZ = 5.15 + shortPullback + finaleWeight * 0.35;
      const camOffsetX = focusPt.x * 0.32;
      const camOffsetY = focusPt.y + 0.28 - finaleWeight * 0.16;
      const lookX = focusPt.x * 0.62;
      const lookY = focusPt.y + 0.04;

      outCam.set(
        camOffsetX + smoothPtrX * 0.42,
        camOffsetY + smoothPtrY * 0.24,
        focusPt.z + camDistZ
      );
      outLook.set(lookX, lookY, focusPt.z);
    }
  };

  const resize = () => {
    if (isDisposed) return;
    const parent = canvas.parentElement;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : window.innerHeight;
    if (w < 10 || h < 10) return;

    viewportAspect = w / h;
    isStackedViewport = w < 1024;
    isShortDesktop = w >= 1024 && h < 740;

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, isCompactDevice ? 1.15 : 1.5)
    );
    camera.aspect = viewportAspect;
    camera.fov = isStackedViewport ? (viewportAspect < 0.65 ? 52 : 50) : isShortDesktop ? 45 : 43;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    smoothMotionBlur = 0;
    scene.background = bgColor;
    if (enableAccumulationMotionBlur) {
      renderer.clear(true, true, true);
    }
  };

  const renderFrame = () => {
    if (!isRunning || isDisposed) return;
    rafId = window.requestAnimationFrame(renderFrame);

    const dt = Math.min(0.08, Math.max(0.001, clock.getDelta()));
    elapsed += dt;

    const prevSmoothProgress = smoothProgress;
    smoothProgress += (targetProgress - smoothProgress) * 0.075;
    smoothPtrX += (targetPtrX - smoothPtrX) * 0.07;
    smoothPtrY += (targetPtrY - smoothPtrY) * 0.07;

    // Track scroll velocity for ultra-lightweight silky WebGL motion blur (0 cost at rest)
    const progressDelta = Math.abs(smoothProgress - prevSmoothProgress) / Math.max(0.014, dt);
    const targetMotion = Math.min(1, progressDelta * 3.6);
    smoothMotionBlur +=
      (targetMotion - smoothMotionBlur) * (targetMotion > smoothMotionBlur ? 0.28 : 0.12);

    // Map scroll progress with off-screen needle entry + smooth slow-down dwell at every milestone
    const mapped = mapScrollToSilkJourney(smoothProgress, totalStops);
    const stopFloat = mapped.stopFloat;

    const idxLow = Math.min(totalStops - 1, Math.floor(stopFloat));
    const idxHigh = Math.min(totalStops - 1, idxLow + 1);
    const frac = stopFloat - idxLow;
    const smoothFrac = frac * frac * (3 - 2 * frac);

    const t0 = waypointCurveT[0] ?? 0.1;
    let curveT = 0;
    if (mapped.entryProgress < 1) {
      // Smoothly stitch in from completely empty off-screen left edge (0 -> Pos 01)
      curveT = mapped.entryProgress * t0;
    } else {
      const tLow = waypointCurveT[idxLow] ?? t0;
      const tHigh = waypointCurveT[idxHigh] ?? tLow;
      curveT = tLow + (tHigh - tLow) * smoothFrac;
    }

    // Fade in subtle destiny guide line only after user starts scrolling
    guideMat.opacity = Math.min(0.12, mapped.entryProgress * 0.12);

    // Unspool ultra-thin silk core, braided micro-filaments, and thin fantasy aura right into the needle eye
    const hasSilkEntered = curveT > 0.002;
    mainSilkGeom.setDrawRange(0, hasSilkEntered ? Math.floor(curveT * mainSilkIndexCount) : 0);
    goldFilamentGeom.setDrawRange(0, hasSilkEntered ? Math.floor(curveT * goldFilamentCount) : 0);
    wispFilamentGeom.setDrawRange(0, hasSilkEntered ? Math.floor(curveT * wispFilamentCount) : 0);
    auraGeom.setDrawRange(0, hasSilkEntered ? Math.floor(curveT * auraCount) : 0);
    auraShaderMat.uniforms.uTime!.value = elapsed;
    auraShaderMat.uniforms.uHeadT!.value = curveT;

    // Position & align the 3D Sewing Needle precisely along the silk curve tangent
    needle.group.visible = hasSilkEntered;
    if (hasSilkEntered) {
      const tipPt = silkCurve.getPointAt(Math.min(0.995, curveT));
      const tangent = silkCurve.getTangentAt(Math.min(0.995, curveT)).normalize();
      needle.group.position.copy(tipPt);
      needle.group.quaternion.setFromUnitVectors(zForward, tangent);
      const entryScale = Math.min(1, mapped.entryProgress * 3.2);
      needle.group.scale.setScalar(1.28 * entryScale);
      needle.spinBody.rotation.z = elapsed * 0.85;
      const glintPulse = (0.4 + Math.sin(elapsed * 4.2) * 0.08) * entryScale;
      needle.tipFlare.scale.setScalar(glintPulse);
    }

    // Stream upcoming 3D PBR models strictly on demand as user approaches within 2.45 stops
    triggerNearbyModels(stopFloat);

    // Zero-allocation focal point interpolation + shared dynamic spotlights
    tempFocusPt.copy(monumentPoints[idxLow]!).lerp(monumentPoints[idxHigh]!, smoothFrac);
    sharedKeySpotlight.position.set(
      tempFocusPt.x + 0.55,
      tempFocusPt.y + 1.0,
      tempFocusPt.z + 2.45
    );
    sharedRimSpotlight.position.set(
      tempFocusPt.x - 1.3,
      tempFocusPt.y + 0.45,
      tempFocusPt.z - 1.6
    );

    const finaleRaw = Math.max(0, Math.min(1, stopFloat - (totalStops - 2)));
    const finaleWeight = finaleRaw * finaleRaw * (3 - 2 * finaleRaw);

    computeCameraTargets(tempFocusPt, finaleWeight, desiredCamPos, desiredLookAt);
    camera.position.lerp(desiredCamPos, 0.12);
    smoothLookAt.lerp(desiredLookAt, 0.14);
    camera.lookAt(smoothLookAt);

    // Subtle cinematic banking on curved turns (gentler on mobile portrait)
    camera.rotation.z += -tempFocusPt.x * (isStackedViewport ? 0.006 : 0.014);

    // Animate visible nearby monuments with smooth blur-to-sharp depth focus (0 hard pop/blink)
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i]!;
      const dist = Math.abs(stopFloat - i);
      const isVisible = dist <= 2.75;
      node.group.visible = isVisible;
      if (!isVisible) continue;

      // Advance silky 0.85s blur-to-sharp reveal whenever a streamed GLB finishes loading
      if (node.loadReveal < 1) {
        node.loadReveal = Math.min(1, node.loadReveal + dt * 1.25);
      }
      const revealEase = 1 - Math.pow(1 - node.loadReveal, 3);

      const proximity = Math.max(0, 1 - dist * 1.15);
      // Smooth envelope at culling horizon (dist 2.75 -> 2.1) so monuments never blink in/out
      const horizonFade = Math.min(1, Math.max(0, (2.75 - dist) / 0.65));
      // Background depth-blur amount: 0 when in focus, rises smoothly for monuments behind
      const bgDefocus = Math.min(1, Math.max(0, (dist - 0.35) / 1.15));
      const loadSoftBlur = 1 - revealEase;

      const scaleTarget =
        node.baseScale *
        (0.76 + proximity * 0.38) *
        (0.9 + 0.1 * horizonFade) *
        (0.88 + 0.12 * revealEase);
      node.group.scale.setScalar(scaleTarget);
      node.group.position.y =
        node.basePos.y -
        loadSoftBlur * 0.14 +
        Math.sin(elapsed * 1.05 + i * 1.2) * (0.08 + proximity * 0.045);

      // Gentle dignified exhibition turn (custom PBR showcase models sway front-facing so details stay clearly visible)
      if (node.isFrontShowcase) {
        node.heroPivot.rotation.y = Math.sin(elapsed * 0.48 + i * 0.7) * 0.34;
      } else {
        node.heroPivot.rotation.y = Math.sin(elapsed * 0.38 + i * 0.9) * 0.42 + elapsed * 0.14;
      }

      for (const gm of node.glowMaterials) {
        gm.emissiveIntensity =
          (0.65 + proximity * 1.05 + Math.sin(elapsed * 3.2 + i) * 0.12) * revealEase;
      }

      node.accentSpinners.forEach((spinner, sIdx) => {
        const dir = sIdx % 2 === 0 ? 1 : -1;
        spinner.rotation.y += 0.0042 * dir * (1 + proximity * 1.4);
      });

      if (node.haloSprite) {
        const baseHaloScale = node.isClimax || node.isFinale ? 3.2 : 2.35;
        // Expand halo into wider dreamy bokeh behind blurred background stops & during GLB reveal
        node.haloSprite.scale.setScalar(
          baseHaloScale * (1 + bgDefocus * 0.42 + loadSoftBlur * 0.48)
        );
        const baseOp = node.isClimax || node.isFinale ? 0.34 : 0.2;
        (node.haloSprite.material as THREE.SpriteMaterial).opacity =
          (baseOp + proximity * 0.24 + loadSoftBlur * 0.26) * horizonFade;
      }

      if (node.defocusVeil) {
        // Soft velvety blur veil covers background monuments & newly streamed GLBs, melting to 0 in focus
        const veilOpacity = Math.min(
          0.94,
          bgDefocus * 0.78 + loadSoftBlur * 0.82 + (1 - horizonFade) * 0.9
        );
        node.defocusVeil.visible = veilOpacity > 0.015;
        if (node.defocusVeil.visible) {
          const baseVeilScale = node.isClimax || node.isFinale ? 4.4 : 3.7;
          node.defocusVeil.scale.setScalar(
            baseVeilScale * (0.95 + bgDefocus * 0.35 + loadSoftBlur * 0.22)
          );
          (node.defocusVeil.material as THREE.SpriteMaterial).opacity = veilOpacity;
        }
      }
    }

    particles.rotation.z = elapsed * 0.01;
    particles.position.y = Math.sin(elapsed * 0.32) * 0.18;

    // Render with silky 2-triangle motion-blur trail on desktop while scrolling; fast native swap-chain on mobile
    if (enableAccumulationMotionBlur && smoothMotionBlur >= 0.02) {
      scene.background = null;
      fadeQuadMat.opacity = 1 - smoothMotionBlur * 0.42;
      renderer.render(fadeScene, fadeCamera);
      renderer.clearDepth();
      renderer.render(scene, camera);
    } else {
      scene.background = bgColor;
      if (enableAccumulationMotionBlur) {
        renderer.clear(true, true, true);
      }
      renderer.render(scene, camera);
    }
  };

  resize();
  sharedKeySpotlight.position.set(
    monumentPoints[0]!.x + 0.55,
    monumentPoints[0]!.y + 1.0,
    monumentPoints[0]!.z + 2.45
  );
  sharedRimSpotlight.position.set(
    monumentPoints[0]!.x - 1.3,
    monumentPoints[0]!.y + 0.45,
    monumentPoints[0]!.z - 1.6
  );
  for (let i = 0; i < nodes.length; i++) {
    nodes[i]!.group.visible = i <= 2;
  }
  triggerNearbyModels(0);
  computeCameraTargets(monumentPoints[0]!, 0, desiredCamPos, smoothLookAt);
  camera.position.copy(desiredCamPos);
  camera.lookAt(smoothLookAt);
  scene.background = bgColor;
  renderer.clear(true, true, true);
  renderer.render(scene, camera);

  // Graceful recovery if mobile browser suspends WebGL context during backgrounding
  const handleContextLost = (e: Event) => {
    e.preventDefault();
    isRunning = false;
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  };
  const handleContextRestored = () => {
    if (isDisposed) return;
    resize();
    if (!isRunning) {
      isRunning = true;
      clock.start();
      renderFrame();
    }
  };
  canvas.addEventListener("webglcontextlost", handleContextLost, false);
  canvas.addEventListener("webglcontextrestored", handleContextRestored, false);

  return {
    setProgress(progress: number) {
      targetProgress = Math.min(1, Math.max(0, progress));
      // Immediately pre-trigger models at target stop so clicking Prev/Next preloads without delay
      const targetSample = mapScrollToSilkJourney(targetProgress, totalStops);
      triggerNearbyModels(targetSample.stopFloat);
    },
    setPointer(nx: number, ny: number) {
      targetPtrX = Math.max(-1, Math.min(1, nx));
      targetPtrY = Math.max(-1, Math.min(1, ny));
    },
    resize,
    start() {
      if (isRunning || isDisposed) return;
      isRunning = true;
      smoothMotionBlur = 0;
      clock.start();
      renderFrame();
    },
    pause() {
      isRunning = false;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    },
    dispose() {
      isDisposed = true;
      isRunning = false;
      if (nextQueueTimer !== null) {
        window.clearTimeout(nextQueueTimer);
        nextQueueTimer = null;
      }
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      canvas.removeEventListener("webglcontextrestored", handleContextRestored);
      for (const m of loadedCustomModels) {
        disposeObjectResources(m);
      }
      loadedCustomModels.length = 0;
      disposeObjectResources(scene);
      fadeQuadGeom.dispose();
      fadeQuadMat.dispose();
      textures.silkColor?.dispose();
      textures.silkBump?.dispose();
      textures.hammeredBump?.dispose();
      textures.gununganColor?.dispose();
      textures.gununganBump?.dispose();
      textures.softGlow?.dispose();
      textures.velvetMist?.dispose();
      textures.starFlare?.dispose();
      envRT.dispose();
      renderer.dispose();
    }
  };
}
