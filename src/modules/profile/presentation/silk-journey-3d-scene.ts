import * as THREE from "three";

export interface SilkJourney3DController {
  readonly setProgress: (progress: number) => void;
  readonly setPointer: (nx: number, ny: number) => void;
  readonly resize: () => void;
  readonly start: () => void;
  readonly pause: () => void;
  readonly dispose: () => void;
}

interface MilestoneNode3D {
  readonly group: THREE.Group;
  readonly coreMesh: THREE.Mesh;
  readonly coreMat: THREE.MeshStandardMaterial;
  readonly rings: readonly THREE.Object3D[];
  readonly basePos: THREE.Vector3;
  readonly baseScale: number;
  readonly isClimax: boolean;
  readonly isFinale: boolean;
}

function createSoftParticleTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const size = 64;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0, "rgba(255, 249, 224, 1)");
  grad.addColorStop(0.32, "rgba(245, 197, 66, 0.85)");
  grad.addColorStop(0.7, "rgba(180, 32, 54, 0.22)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function buildMilestoneSculpture(
  index: number,
  totalStops: number,
  climaxIndex: number,
  goldMat: THREE.MeshStandardMaterial,
  darkGoldMat: THREE.MeshStandardMaterial,
  pos: THREE.Vector3
): MilestoneNode3D {
  const isClimax = index === climaxIndex;
  const isFinale = index === totalStops - 1;
  const group = new THREE.Group();
  group.position.copy(pos);

  const rings: THREE.Object3D[] = [];

  const coreMat = new THREE.MeshStandardMaterial({
    color: isClimax ? 0xf5c542 : isFinale ? 0xe5b93b : 0x9e1227,
    emissive: isClimax ? 0x6b4706 : isFinale ? 0x4f0a16 : 0x3b050f,
    emissiveIntensity: isClimax ? 0.55 : 0.3,
    metalness: isClimax || isFinale ? 0.88 : 0.56,
    roughness: isClimax ? 0.16 : 0.26,
    flatShading: true
  });

  let coreGeom: THREE.BufferGeometry;
  if (isClimax) {
    coreGeom = new THREE.DodecahedronGeometry(0.68, 0);
  } else if (isFinale) {
    // Stylized 3D Gunungan diamond-spire silhouette
    coreGeom = new THREE.ConeGeometry(0.62, 1.55, 6);
  } else if (index % 3 === 0) {
    coreGeom = new THREE.OctahedronGeometry(0.56, 0);
  } else if (index % 3 === 1) {
    coreGeom = new THREE.IcosahedronGeometry(0.52, 0);
  } else {
    coreGeom = new THREE.OctahedronGeometry(0.54, 1);
  }

  const coreMesh = new THREE.Mesh(coreGeom, coreMat);
  if (isFinale) {
    coreMesh.position.y = 0.2;
  }
  group.add(coreMesh);

  // Sculpted orbital halo rings tailored to each bend's story
  if (isClimax) {
    // 2021 Grand Eurofest International Gold Medal: Triple gyroscopic gold crown + starburst rays
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.036, 14, 72), goldMat);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(1.28, 0.024, 12, 72), darkGoldMat);
    const r3 = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.016, 12, 72), goldMat);
    r1.rotation.x = Math.PI * 0.35;
    r2.rotation.y = Math.PI * 0.42;
    r3.rotation.x = -Math.PI * 0.25;
    r3.rotation.z = Math.PI * 0.2;
    group.add(r1, r2, r3);
    rings.push(r1, r2, r3);

    const crownGroup = new THREE.Group();
    const shardGeom = new THREE.OctahedronGeometry(0.11, 0);
    for (let k = 0; k < 8; k++) {
      const angle = (k / 8) * Math.PI * 2;
      const shard = new THREE.Mesh(shardGeom, goldMat);
      shard.position.set(Math.cos(angle) * 1.18, Math.sin(angle) * 1.18, 0);
      shard.scale.set(0.7, 1.7, 0.7);
      shard.rotation.z = angle + Math.PI / 2;
      crownGroup.add(shard);
    }
    group.add(crownGroup);
    rings.push(crownGroup);

    const climaxLight = new THREE.PointLight(0xffd97d, 3.2, 10, 1.6);
    group.add(climaxLight);
  } else if (isFinale) {
    // 2026 Muara Nirwana: Layered Gunungan Sanctuary base + glowing golden aura ring
    const baseCrystal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.78, 0.42, 0.22, 6),
      darkGoldMat
    );
    baseCrystal.position.y = -0.68;
    group.add(baseCrystal);

    const haloOuter = new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.03, 14, 72), goldMat);
    const haloInner = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.02, 12, 64), darkGoldMat);
    haloInner.rotation.x = Math.PI * 0.38;
    group.add(haloOuter, haloInner);
    rings.push(haloOuter, haloInner);

    const finaleLight = new THREE.PointLight(0xf5c542, 2.8, 10, 1.6);
    group.add(finaleLight);
  } else {
    const primaryRing = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.026, 12, 60), goldMat);
    primaryRing.rotation.x = Math.PI * 0.32 + index * 0.2;
    group.add(primaryRing);
    rings.push(primaryRing);

    if (index === 3) {
      // 2019: 6 golden petals for the 6 milestones of 2019
      const petalRing = new THREE.Group();
      const petalGeom = new THREE.OctahedronGeometry(0.11, 0);
      for (let p = 0; p < 6; p++) {
        const a = (p / 6) * Math.PI * 2;
        const petal = new THREE.Mesh(petalGeom, goldMat);
        petal.position.set(Math.cos(a) * 0.92, Math.sin(a) * 0.92, 0);
        petalRing.add(petal);
      }
      group.add(petalRing);
      rings.push(petalRing);
    } else if (index === 7) {
      // 2024-2025: Digital-Heritage wireframe lattice
      const lattice = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.96, 0),
        new THREE.MeshBasicMaterial({
          color: 0xd4af37,
          wireframe: true,
          transparent: true,
          opacity: 0.48
        })
      );
      group.add(lattice);
      rings.push(lattice);
    } else {
      const secondaryRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.12, 0.015, 10, 56),
        darkGoldMat
      );
      secondaryRing.rotation.y = Math.PI * 0.45;
      secondaryRing.rotation.x = -Math.PI * 0.2;
      group.add(secondaryRing);
      rings.push(secondaryRing);
    }
  }

  return {
    group,
    coreMesh,
    coreMat,
    rings,
    basePos: pos.clone(),
    baseScale: isClimax ? 1.08 : isFinale ? 1.05 : 0.9,
    isClimax,
    isFinale
  };
}

export function createSilkJourney3DScene(
  canvas: HTMLCanvasElement,
  totalStops: number,
  climaxIndex: number
): SilkJourney3DController | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance"
    });
  } catch {
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x160409);
  scene.fog = new THREE.FogExp2(0x160409, 0.044);

  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 110);

  // Theatrical Javanese Sanctuary Lighting
  const hemiLight = new THREE.HemisphereLight(0xfff1d6, 0x26050d, 0.9);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffe8ba, 2.0);
  keyLight.position.set(5, 7, 8);
  scene.add(keyLight);

  const rimCrimsonLight = new THREE.DirectionalLight(0xb8142c, 1.35);
  rimCrimsonLight.position.set(-7, -2, 3);
  scene.add(rimCrimsonLight);

  // Shared metallic gold materials
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf5c542,
    emissive: 0x473105,
    emissiveIntensity: 0.35,
    metalness: 0.9,
    roughness: 0.18
  });

  const darkGoldMat = new THREE.MeshStandardMaterial({
    color: 0xc5961c,
    emissive: 0x2f1d03,
    emissiveIntensity: 0.25,
    metalness: 0.85,
    roughness: 0.28
  });

  // Compute sinuous 3D coordinates for every stop along -Z
  const stopSpacing = 6.4;
  const stopPoints: THREE.Vector3[] = [];
  for (let i = 0; i < totalStops; i++) {
    const isLast = i === totalStops - 1;
    // Place 3D artifacts opposite desktop left/right editorial story cards
    const x = isLast ? 0 : i % 2 === 0 ? 1.85 : -1.85;
    const y = Math.sin(i * 0.9) * 0.72;
    const z = -i * stopSpacing;
    stopPoints.push(new THREE.Vector3(x, y, z));
  }

  // Extend subtle lead-in & finale tail for the winding 3D silk curve
  const curveControlPoints: THREE.Vector3[] = [
    new THREE.Vector3(0, 0.6, 3.2),
    ...stopPoints,
    new THREE.Vector3(0, -0.3, -(totalStops - 1) * stopSpacing - 2.6)
  ];
  const silkCurve = new THREE.CatmullRomCurve3(curveControlPoints, false, "catmullrom", 0.55);

  // 1. Subtle guide trace showing the winding trajectory ahead in the velvet mist
  const guidePoints = silkCurve.getPoints(240);
  const guideGeom = new THREE.BufferGeometry().setFromPoints(guidePoints);
  const guideMat = new THREE.LineBasicMaterial({
    color: 0xd4af37,
    transparent: true,
    opacity: 0.18
  });
  const guideLine = new THREE.Line(guideGeom, guideMat);
  scene.add(guideLine);

  // 2. Main 3D Crimson-Gold Satin Silk Ribbon (unspools dynamically with scroll progress)
  const mainTubeGeom = new THREE.TubeGeometry(silkCurve, 260, 0.068, 12, false);
  const mainTubeIndexCount = mainTubeGeom.index ? mainTubeGeom.index.count : 0;
  mainTubeGeom.setDrawRange(0, 0);
  const mainTubeMat = new THREE.MeshStandardMaterial({
    color: 0xb8142c,
    emissive: 0x520714,
    emissiveIntensity: 0.45,
    metalness: 0.58,
    roughness: 0.26
  });
  const mainTubeMesh = new THREE.Mesh(mainTubeGeom, mainTubeMat);
  scene.add(mainTubeMesh);

  // 3. Companion Helical Golden Silk Filament spiraling around the main sash
  const helixSamples = 220;
  const helixPoints: THREE.Vector3[] = [];
  const frames = silkCurve.computeFrenetFrames(helixSamples, false);
  for (let i = 0; i <= helixSamples; i++) {
    const t = i / helixSamples;
    const pt = silkCurve.getPointAt(t);
    const normal = frames.normals[i]!;
    const binormal = frames.binormals[i]!;
    const angle = t * Math.PI * 2 * (totalStops * 1.6);
    const r = 0.2;
    const offset = new THREE.Vector3()
      .addScaledVector(normal, Math.cos(angle) * r)
      .addScaledVector(binormal, Math.sin(angle) * r);
    helixPoints.push(pt.clone().add(offset));
  }
  const helixCurve = new THREE.CatmullRomCurve3(helixPoints);
  const helixTubeGeom = new THREE.TubeGeometry(helixCurve, 240, 0.019, 8, false);
  const helixIndexCount = helixTubeGeom.index ? helixTubeGeom.index.count : 0;
  helixTubeGeom.setDrawRange(0, 0);
  const helixTubeMat = new THREE.MeshStandardMaterial({
    color: 0xf5c542,
    emissive: 0x6b4706,
    emissiveIntensity: 0.5,
    metalness: 0.92,
    roughness: 0.16
  });
  const helixTubeMesh = new THREE.Mesh(helixTubeGeom, helixTubeMat);
  scene.add(helixTubeMesh);

  // 4. Luminous 3D Golden Shuttle Orb gliding at the drawn tip of the silk thread
  const shuttleGroup = new THREE.Group();
  const shuttleCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 18, 18),
    new THREE.MeshBasicMaterial({ color: 0xfff5d1 })
  );
  const shuttleRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.018, 10, 40),
    goldMat
  );
  const shuttleLight = new THREE.PointLight(0xffd97d, 4.5, 11, 1.5);
  shuttleGroup.add(shuttleCore, shuttleRing, shuttleLight);
  scene.add(shuttleGroup);

  // 5. Build all 9 3D milestone sculptures
  const nodes: MilestoneNode3D[] = stopPoints.map((pt, idx) => {
    const node = buildMilestoneSculpture(
      idx,
      totalStops,
      climaxIndex,
      goldMat,
      darkGoldMat,
      pt
    );
    scene.add(node.group);
    return node;
  });

  // 6. Atmospheric Golden Dust Motes ("Kunang-Kunang Emas")
  const particleCount = 240;
  const particlePositions = new Float32Array(particleCount * 3);
  const totalDepth = totalStops * stopSpacing + 8;
  for (let i = 0; i < particleCount; i++) {
    // Deterministic pseudo-random distribution for consistent SSR/client aesthetics
    const s1 = Math.sin(i * 12.9898) * 43758.5453;
    const s2 = Math.sin(i * 78.233) * 43758.5453;
    const s3 = Math.sin(i * 45.164) * 43758.5453;
    const r1 = s1 - Math.floor(s1);
    const r2 = s2 - Math.floor(s2);
    const r3 = s3 - Math.floor(s3);
    particlePositions[i * 3] = (r1 - 0.5) * 14;
    particlePositions[i * 3 + 1] = (r2 - 0.5) * 9;
    particlePositions[i * 3 + 2] = 4 - r3 * totalDepth;
  }
  const particleGeom = new THREE.BufferGeometry();
  particleGeom.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
  const particleTex = createSoftParticleTexture();
  const particleMat = new THREE.PointsMaterial({
    color: 0xf5c542,
    size: 0.28,
    map: particleTex ?? undefined,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const particles = new THREE.Points(particleGeom, particleMat);
  scene.add(particles);

  // Runtime state
  let targetProgress = 0;
  let smoothProgress = 0;
  let targetPtrX = 0;
  let targetPtrY = 0;
  let smoothPtrX = 0;
  let smoothPtrY = 0;
  let rafId: number | null = null;
  let isRunning = false;
  let isDisposed = false;
  let isMobileViewport = false;
  const clock = new THREE.Clock();

  const desiredCamPos = new THREE.Vector3();
  const desiredLookAt = new THREE.Vector3();
  const smoothLookAt = new THREE.Vector3(0, 0, -2);

  const resize = () => {
    if (isDisposed) return;
    const parent = canvas.parentElement;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : window.innerHeight;
    if (w < 10 || h < 10) return;
    isMobileViewport = w < 1024;
    camera.aspect = w / h;
    camera.fov = isMobileViewport ? 54 : 45;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };

  const renderFrame = () => {
    if (!isRunning || isDisposed) return;
    rafId = window.requestAnimationFrame(renderFrame);

    const elapsed = clock.getElapsedTime();
    // Smooth damping on scroll progress & pointer parallax
    smoothProgress += (targetProgress - smoothProgress) * 0.085;
    smoothPtrX += (targetPtrX - smoothPtrX) * 0.07;
    smoothPtrY += (targetPtrY - smoothPtrY) * 0.07;

    // Map 0..1 progress cleanly across all stops
    const stopFloat = smoothProgress * (totalStops - 1);
    const curveT = Math.min(0.985, Math.max(0.02, 0.055 + smoothProgress * 0.885));

    // Unspool 3D silk sash + companion golden helix along scroll
    const mainDrawCount = Math.floor(curveT * mainTubeIndexCount);
    mainTubeGeom.setDrawRange(0, mainDrawCount);
    const helixDrawCount = Math.floor(curveT * helixIndexCount);
    helixTubeGeom.setDrawRange(0, helixDrawCount);

    // Move luminous shuttle orb to the drawn tip of the 3D silk curve
    const tipPt = silkCurve.getPointAt(curveT);
    shuttleGroup.position.copy(tipPt);
    shuttleRing.rotation.x = elapsed * 1.9;
    shuttleRing.rotation.y = elapsed * 1.4;

    // Interpolate current focal stop coordinates smoothly
    const idxLow = Math.min(totalStops - 1, Math.floor(stopFloat));
    const idxHigh = Math.min(totalStops - 1, idxLow + 1);
    const frac = stopFloat - idxLow;
    const smoothFrac = frac * frac * (3 - 2 * frac);

    const focusPt = stopPoints[idxLow]!.clone().lerp(stopPoints[idxHigh]!, smoothFrac);

    // Cinematic 3D camera flight: glides along winding path with gentle banking & offset
    // On desktop, offset camera slightly so the active sculpture frames opposite the story card
    const camOffsetX = isMobileViewport ? focusPt.x * 0.22 : focusPt.x * 0.35;
    const camOffsetY = isMobileViewport ? focusPt.y - 0.45 : focusPt.y + 0.35;
    const camDistZ = isMobileViewport ? 5.6 : 5.1;

    desiredCamPos.set(
      camOffsetX + smoothPtrX * 0.48,
      camOffsetY + smoothPtrY * 0.32,
      focusPt.z + camDistZ
    );
    camera.position.lerp(desiredCamPos, 0.12);

    // On mobile, shift lookAt slightly downward so 3D sculpture floats cleanly in upper half above the card
    desiredLookAt.set(
      isMobileViewport ? focusPt.x * 0.85 : focusPt.x * 0.65,
      isMobileViewport ? focusPt.y - 0.85 : focusPt.y,
      focusPt.z
    );
    smoothLookAt.lerp(desiredLookAt, 0.14);
    camera.lookAt(smoothLookAt);

    // Gentle cinematic camera bank proportional to lateral curve swing
    camera.rotation.z += -focusPt.x * 0.016;

    // Animate every 3D milestone sculpture based on scroll proximity
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i]!;
      const dist = Math.abs(stopFloat - i);
      const proximity = Math.max(0, 1 - dist * 1.12);

      const scaleTarget = node.baseScale * (0.78 + proximity * 0.4);
      node.group.scale.setScalar(scaleTarget);
      node.group.position.y =
        node.basePos.y + Math.sin(elapsed * 1.15 + i * 1.1) * (0.1 + proximity * 0.06);

      const spinSpeed = 0.28 + proximity * 0.55;
      node.coreMesh.rotation.y = elapsed * spinSpeed + i;
      node.coreMesh.rotation.x = Math.sin(elapsed * 0.5 + i) * 0.22;
      node.coreMat.emissiveIntensity =
        (node.isClimax ? 0.45 : 0.22) + proximity * (node.isClimax ? 0.72 : 0.6);

      node.rings.forEach((ring, rIdx) => {
        const dir = rIdx % 2 === 0 ? 1 : -1;
        ring.rotation.z += 0.0045 * dir * (1 + proximity * 1.6);
        ring.rotation.y += 0.003 * -dir * (1 + proximity * 1.2);
      });
    }

    // Subtle floating motion on golden dust motes
    particles.rotation.z = elapsed * 0.014;
    particles.position.y = Math.sin(elapsed * 0.35) * 0.22;

    renderer.render(scene, camera);
  };

  resize();
  // Position camera immediately at stop 0 on first frame (zero jarring initial fly-in)
  camera.position.set(
    isMobileViewport ? stopPoints[0]!.x * 0.22 : stopPoints[0]!.x * 0.35,
    isMobileViewport ? stopPoints[0]!.y - 0.45 : stopPoints[0]!.y + 0.35,
    stopPoints[0]!.z + (isMobileViewport ? 5.6 : 5.1)
  );
  smoothLookAt.set(
    isMobileViewport ? stopPoints[0]!.x * 0.85 : stopPoints[0]!.x * 0.65,
    isMobileViewport ? stopPoints[0]!.y - 0.85 : stopPoints[0]!.y,
    stopPoints[0]!.z
  );
  camera.lookAt(smoothLookAt);
  renderer.render(scene, camera);

  return {
    setProgress(progress: number) {
      targetProgress = Math.min(1, Math.max(0, progress));
    },
    setPointer(nx: number, ny: number) {
      targetPtrX = Math.max(-1, Math.min(1, nx));
      targetPtrY = Math.max(-1, Math.min(1, ny));
    },
    resize,
    start() {
      if (isRunning || isDisposed) return;
      isRunning = true;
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
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      particleTex?.dispose();
      renderer.dispose();
    }
  };
}
