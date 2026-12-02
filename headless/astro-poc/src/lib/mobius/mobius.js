import * as THREE from 'three';
import { ParametricGeometry } from 'three/addons/geometries/ParametricGeometry.js';

export const LOOP_DURATION = 18;

const TAU = Math.PI * 2;
const MAIN_RADIUS = 3.05;
const MAIN_WIDTH = 0.95;
const PARTICLE_COUNT = 44;
const TRAIL_LENGTH = 64;
const PALETTE = {
  paper: '#fbfaf5',
  mint: '#e6f1ec',
  navy: '#242d52',
  gold: '#dca84c',
  cream: '#fdf6e1',
};

/** u is intentionally unbounded: a 2π trip swaps sides, 4π returns home. */
function mobiusPoint(u, v, target, radius = MAIN_RADIUS) {
  const half = u * 0.5;
  const radial = radius + v * Math.cos(half);
  return target.set(
    radial * Math.cos(u),
    v * Math.sin(half),
    radial * Math.sin(u),
  );
}

class MobiusBoundary extends THREE.Curve {
  constructor(radius, width) {
    super();
    this.radius = radius;
    this.width = width;
  }

  getPoint(t, target = new THREE.Vector3()) {
    return mobiusPoint(t * TAU * 2, this.width, target, this.radius);
  }
}

function ribbonGeometry(radius, width, slices = 160, stacks = 18) {
  return new ParametricGeometry((u, v, target) => {
    mobiusPoint(u * TAU, (v * 2 - 1) * width, target, radius);
  }, slices, stacks);
}

function lineLoop(points, color, opacity) {
  return new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }),
  );
}

function boundaryMesh(radius, width, thickness, material) {
  return new THREE.Mesh(
    new THREE.TubeGeometry(new MobiusBoundary(radius, width), 360, thickness, 7, true),
    material,
  );
}

function createMainMaterial() {
  const uniforms = {
    uPhase: { value: 0 },
    uBackColor: { value: new THREE.Color(PALETTE.mint) },
    uGold: { value: new THREE.Color(PALETTE.gold) },
  };
  const material = new THREE.MeshPhysicalMaterial({
    color: PALETTE.navy,
    side: THREE.DoubleSide,
    roughness: 0.3,
    metalness: 0.08,
    clearcoat: 0.6,
    clearcoatRoughness: 0.25,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  material.userData.uniforms = uniforms;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = `varying vec2 vMathUv;\n${shader.vertexShader}`;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      '#include <uv_vertex>\nvMathUv = uv;',
    );
    shader.fragmentShader = `
      varying vec2 vMathUv;
      uniform float uPhase;
      uniform vec3 uBackColor;
      uniform vec3 uGold;
      ${shader.fragmentShader}
    `;
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
       float mathFlow = pow(0.5 + 0.5 * cos(vMathUv.x * 12.56637 - uPhase * 2.0), 18.0);
       vec3 frontColor = mix(diffuseColor.rgb, uGold, mathFlow * 0.40);
       vec3 backColor = mix(uBackColor, uGold, mathFlow * 0.20);
       diffuseColor.rgb = gl_FrontFacing ? frontColor : backColor;`,
    );
  };
  material.customProgramCacheKey = () => 'mobius-paper-physical-v1';
  return material;
}

function createSurfaceDrafting() {
  const drafting = new THREE.Group();
  const ribPositions = [];
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  for (let i = 0; i < 72; i += 1) {
    const u = (i / 72) * TAU;
    mobiusPoint(u, -MAIN_WIDTH * 0.97, a);
    mobiusPoint(u, MAIN_WIDTH * 0.97, b);
    ribPositions.push(a.x, a.y, a.z, b.x, b.y, b.z);
  }
  const ribGeometry = new THREE.BufferGeometry();
  ribGeometry.setAttribute('position', new THREE.Float32BufferAttribute(ribPositions, 3));
  drafting.add(new THREE.LineSegments(ribGeometry, new THREE.LineBasicMaterial({
    color: PALETTE.paper, transparent: true, opacity: 0.18, depthWrite: false,
  })));

  [-0.62, -0.3, 0, 0.3, 0.62].forEach((lane) => {
    const points = [];
    const turns = lane === 0 ? 1 : 2;
    for (let i = 0; i < 360; i += 1) {
      points.push(mobiusPoint((i / 360) * TAU * turns, lane * MAIN_WIDTH, new THREE.Vector3()));
    }
    drafting.add(lineLoop(points, PALETTE.paper, lane === 0 ? 0.24 : 0.13));
  });
  return drafting;
}

function createDiagram() {
  const diagram = new THREE.Group();
  const ring = [];
  for (let i = 0; i < 256; i += 1) {
    const angle = (i / 256) * TAU;
    ring.push(new THREE.Vector3(Math.cos(angle) * 5.28, 0, Math.sin(angle) * 5.28));
  }
  diagram.add(lineLoop(ring, PALETTE.navy, 0.1));

  const ticks = [];
  for (let i = 0; i < 96; i += 1) {
    const angle = (i / 96) * TAU;
    const inner = i % 8 === 0 ? 5.1 : 5.19;
    const outer = 5.32;
    ticks.push(
      Math.cos(angle) * inner, 0, Math.sin(angle) * inner,
      Math.cos(angle) * outer, 0, Math.sin(angle) * outer,
    );
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(ticks, 3));
  diagram.add(new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({
    color: PALETTE.navy, transparent: true, opacity: 0.14, depthWrite: false,
  })));
  return diagram;
}

function createPolyhedron(geometry, color) {
  const group = new THREE.Group();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.32,
    metalness: color === PALETTE.gold ? 0.22 : 0.04,
    clearcoat: 0.35,
  }));
  mesh.castShadow = true;
  group.add(mesh);
  group.add(new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry),
    new THREE.LineBasicMaterial({ color: PALETTE.navy, transparent: true, opacity: 0.65 }),
  ));
  return group;
}

/** Mounts the full sculpture. The returned API keeps embedding and cleanup simple. */
export function createMobiusScene(container, { reducedMotion = false, framing = 'page' } = {}) {
  if (!container) throw new Error('A container element is required.');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 120);
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', {
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  if (!context) throw new Error('WebGL 2 unavailable');
  const renderer = new THREE.WebGLRenderer({ canvas, context });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.className = 'webgl-canvas';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight('#fff9e9', '#bdD5cb', 2.15));
  const keyLight = new THREE.DirectionalLight('#fff5df', 3.25);
  keyLight.position.set(-4, 7, 11);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -8;
  keyLight.shadow.camera.right = 8;
  keyLight.shadow.camera.top = 8;
  keyLight.shadow.camera.bottom = -8;
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 30;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.radius = 4;
  scene.add(keyLight);

  const mintFill = new THREE.DirectionalLight('#d9f1e8', 1.45);
  mintFill.position.set(6, -2, 7);
  scene.add(mintFill);
  const rimLight = new THREE.DirectionalLight('#ffffff', 1.1);
  rimLight.position.set(0, 5, -7);
  scene.add(rimLight);

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(32, 32),
    new THREE.ShadowMaterial({ color: PALETTE.navy, opacity: 0.075 }),
  );
  shadowPlane.position.z = -5.2;
  shadowPlane.receiveShadow = true;
  scene.add(shadowPlane);

  const artwork = new THREE.Group();
  artwork.rotation.order = 'YXZ';
  scene.add(artwork);

  const goldMaterial = new THREE.MeshPhysicalMaterial({
    color: PALETTE.gold,
    roughness: 0.3,
    metalness: 0.28,
    clearcoat: 0.45,
    clearcoatRoughness: 0.25,
  });
  const mintMaterial = new THREE.MeshPhysicalMaterial({
    color: PALETTE.mint,
    side: THREE.DoubleSide,
    roughness: 0.42,
    metalness: 0.02,
    clearcoat: 0.25,
  });
  const navyMaterial = new THREE.MeshPhysicalMaterial({
    color: PALETTE.navy,
    roughness: 0.32,
    metalness: 0.08,
  });

  const mainMaterial = createMainMaterial();
  const mainRibbon = new THREE.Mesh(ribbonGeometry(MAIN_RADIUS, MAIN_WIDTH, 200, 24), mainMaterial);
  mainRibbon.castShadow = true;
  artwork.add(mainRibbon);
  artwork.add(createSurfaceDrafting());

  const mainEdge = boundaryMesh(MAIN_RADIUS, MAIN_WIDTH, 0.034, goldMaterial);
  mainEdge.castShadow = true;
  artwork.add(mainEdge);

  const innerRibbon = new THREE.Mesh(ribbonGeometry(1.7, 0.2, 160, 8), goldMaterial);
  innerRibbon.castShadow = true;
  artwork.add(innerRibbon);
  artwork.add(boundaryMesh(1.7, 0.2, 0.017, navyMaterial));

  const outerRibbon = new THREE.Mesh(ribbonGeometry(4.34, 0.2, 180, 8), mintMaterial);
  outerRibbon.castShadow = true;
  artwork.add(outerRibbon);
  artwork.add(boundaryMesh(4.34, 0.2, 0.018, goldMaterial));

  const orbitalThread = new THREE.Mesh(
    new THREE.TorusKnotGeometry(4.25, 0.024, 320, 7, 2, 3),
    goldMaterial,
  );
  orbitalThread.geometry.rotateX(Math.PI / 2);
  orbitalThread.castShadow = true;
  artwork.add(orbitalThread);

  const diagram = createDiagram();
  artwork.add(diagram);

  const polyhedra = [
    createPolyhedron(new THREE.IcosahedronGeometry(0.28, 0), PALETTE.mint),
    createPolyhedron(new THREE.OctahedronGeometry(0.32, 0), PALETTE.gold),
    createPolyhedron(new THREE.TetrahedronGeometry(0.31, 0), PALETTE.paper),
  ];
  polyhedra.forEach((solid) => artwork.add(solid));

  const beadGeometry = new THREE.SphereGeometry(0.064, 10, 8);
  const beads = new THREE.InstancedMesh(beadGeometry, goldMaterial, PARTICLE_COUNT);
  beads.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  beads.frustumCulled = false;
  artwork.add(beads);
  const beadTransform = new THREE.Object3D();

  const trails = [];
  for (let i = 0; i < 4; i += 1) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL_LENGTH * 3), 3));
    const trail = new THREE.Line(geometry, new THREE.LineBasicMaterial({
      color: i % 2 ? PALETTE.navy : PALETTE.gold,
      transparent: true,
      opacity: i % 2 ? 0.24 : 0.38,
      depthWrite: false,
    }));
    trail.frustumCulled = false;
    trails.push(trail);
    artwork.add(trail);
  }

  const point = new THREE.Vector3();
  let paused = reducedMotion;
  let simulationTime = 0;
  let accumulator = 0;
  let baseDistance = 16.5;
  let disposed = false;
  const clock = new THREE.Clock();
  const STEP = 1 / 60;

  function sample(time) {
    const cycle = ((time % LOOP_DURATION) + LOOP_DURATION) % LOOP_DURATION;
    const phase = (cycle / LOOP_DURATION) * TAU;

    artwork.rotation.x = 0.76 + Math.sin(phase) * 0.09;
    artwork.rotation.y = Math.sin(phase) * 0.34;
    artwork.rotation.z = -0.16 + Math.cos(phase) * 0.055;
    const breath = 1 + Math.sin(phase * 2) * 0.018;
    artwork.scale.setScalar(breath);
    mainMaterial.userData.uniforms.uPhase.value = phase;
    orbitalThread.rotation.y = -phase * 2;
    orbitalThread.rotation.z = phase;
    diagram.rotation.y = -phase;

    polyhedra.forEach((solid, index) => {
      const angle = phase + index * (TAU / 3) + 0.45;
      const radius = 5.12 + index * 0.08;
      solid.position.set(
        Math.cos(angle) * radius,
        Math.sin(angle * 2 + index) * 1.15,
        Math.sin(angle) * radius,
      );
      solid.rotation.set(phase * (index + 1), -phase * 2 + index, phase + index * 0.7);
    });

    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      const lane = ((i % 7) - 3) * MAIN_WIDTH * 0.15;
      const u = phase * 2 + (i / PARTICLE_COUNT) * TAU * 2;
      mobiusPoint(u, lane, point);
      beadTransform.position.copy(point);
      beadTransform.scale.setScalar(i % 8 === 0 ? 1.45 : 0.72 + (i % 3) * 0.16);
      beadTransform.updateMatrix();
      beads.setMatrixAt(i, beadTransform.matrix);
    }
    beads.instanceMatrix.needsUpdate = true;

    trails.forEach((trail, index) => {
      const positions = trail.geometry.attributes.position.array;
      const lane = (index - 1.5) * MAIN_WIDTH * 0.32;
      const head = phase * 2 + index * 1.57;
      for (let j = 0; j < TRAIL_LENGTH; j += 1) {
        mobiusPoint(head - j * 0.025, lane, point);
        positions[j * 3] = point.x;
        positions[j * 3 + 1] = point.y;
        positions[j * 3 + 2] = point.z;
      }
      trail.geometry.attributes.position.needsUpdate = true;
    });

    camera.position.set(Math.sin(phase) * 0.38, 0.22 + Math.cos(phase) * 0.2, baseDistance);
    camera.lookAt(0, 0, 0);
  }

  function resize() {
    if (disposed) return;
    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);
    camera.aspect = width / height;
    // Give the rotating outer thread room on all sides in the square homepage slot.
    baseDistance = framing === 'embed'
      ? 22.4 / Math.min(1, camera.aspect)
      : 16.5 / Math.min(1, camera.aspect / 1.15);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    sample(simulationTime);
    renderer.render(scene, camera);
  }

  function setPlaying(shouldPlay) {
    if (disposed || shouldPlay === !paused) return;
    paused = !shouldPlay;
    clock.getDelta();
    renderer.setAnimationLoop(shouldPlay ? animate : null);
  }

  function animate() {
    const delta = Math.min(clock.getDelta(), 0.08);
    accumulator += delta;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      simulationTime += STEP;
    }
    sample(simulationTime);
    renderer.render(scene, camera);
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  resize();
  if (!paused) renderer.setAnimationLoop(animate);

  return {
    get playing() { return !paused; },
    setPlaying,
    play() { setPlaying(true); },
    pause() { setPlaying(false); },
    seek(time) {
      const value = Number(time);
      simulationTime = Number.isFinite(value) && value > 0 ? value : 0;
      accumulator = 0;
      setPlaying(false);
      sample(simulationTime);
      renderer.render(scene, camera);
    },
    metrics() {
      return {
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        points: renderer.info.render.points,
        pixelRatio: renderer.getPixelRatio(),
      };
    },
    dispose() {
      disposed = true;
      renderer.setAnimationLoop(null);
      resizeObserver.disconnect();
      const geometries = new Set();
      const materials = new Set();
      scene.traverse((object) => {
        if (object.geometry) geometries.add(object.geometry);
        if (Array.isArray(object.material)) object.material.forEach((material) => materials.add(material));
        else if (object.material) materials.add(object.material);
      });
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
