import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

type ThreeBackgroundProps = {
  activeSlide: number;
  focusEarth?: boolean;
  earthHandoffPosition?: readonly [number, number, number];
  revealEarth?: boolean;
  onEarthError?: () => void;
};

type CameraCue = {
  cameraPosition: readonly [number, number, number];
  earthRotation: readonly [number, number, number];
  lookAtTarget: readonly [number, number, number];
};

const EARTH_MODEL_PATH = `${import.meta.env.BASE_URL}models/scene-models.glb?v=2`;
const EARTH_ALBEDO_PATH = `${import.meta.env.BASE_URL}models/earth-albedo.jpg?v=2`;
const EARTH_DIAMETER = 7.4;
const DUST_PARTICLE_COUNT = 360;
let earthModelPromise: ReturnType<GLTFLoader["loadAsync"]> | null = null;

export function preloadEarthModel() {
  if (!earthModelPromise) {
    earthModelPromise = new GLTFLoader().loadAsync(EARTH_MODEL_PATH).catch((error) => {
      earthModelPromise = null;
      throw error;
    });
  }
  return earthModelPromise;
}

type OrbitBeacon = {
  radius: number;
  speed: number;
  phase: number;
  mesh: THREE.Mesh;
};

const SLIDE_CUES: readonly CameraCue[] = [
  {
    cameraPosition: [0, 0.25, 18],
    lookAtTarget: [-2.2, 0, 0],
    earthRotation: [0.08, -0.12, 0],
  },
  {
    cameraPosition: [2.4, -0.25, 10.4],
    lookAtTarget: [0, 0, 0],
    earthRotation: [0.14, 0.75, 0.04],
  },
  {
    cameraPosition: [0, -2.35, 12.2],
    lookAtTarget: [0, 0, 0],
    earthRotation: [0.28, 1.05, 0],
  },
  {
    cameraPosition: [7.2, 1.8, 10.5],
    lookAtTarget: [0, 0, 0],
    earthRotation: [-0.18, -0.92, 0.18],
  },
  {
    cameraPosition: [2.8, 0.4, 9.6],
    lookAtTarget: [0, 0, 0],
    earthRotation: [0.12, 1.95, -0.08],
  },
  {
    cameraPosition: [-2.6, -0.2, 10.3],
    lookAtTarget: [0, 0, 0],
    earthRotation: [0.08, 2.45, 0.06],
  },
  {
    cameraPosition: [0, 0.7, 18.5],
    lookAtTarget: [0, 0, 0],
    earthRotation: [0.12, 0.18, 0],
  },
  {
    cameraPosition: [0, 0.35, 20],
    lookAtTarget: [0, 0, 0],
    earthRotation: [-0.08, -0.2, 0],
  },
];

const EARTH_FOCUS_CUE: CameraCue = {
  cameraPosition: [0, 0.3, 10.5],
  lookAtTarget: [-4, 0, 0],
  earthRotation: [0.08, -0.12, 0],
};
const EARTH_HANDOFF_CUE: CameraCue = {
  cameraPosition: [0, 0.3, 0.62],
  lookAtTarget: [0, 0, 0],
  earthRotation: [0.08, -0.12, 0],
};
const EARTH_HANDOFF_SCALE = 0.024;
const EARTH_REVEAL_DURATION = 1.35;

function lerpAngle(current: number, target: number, alpha: number) {
  const difference =
    THREE.MathUtils.euclideanModulo(target - current + Math.PI, Math.PI * 2) - Math.PI;
  return current + difference * alpha;
}

function createEarthPlaceholderTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Unable to create the Earth loading texture.");

  const ocean = context.createLinearGradient(0, 0, 512, 256);
  ocean.addColorStop(0, "#287fb0");
  ocean.addColorStop(0.55, "#155d94");
  ocean.addColorStop(1, "#0b3d72");
  context.fillStyle = ocean;
  context.fillRect(0, 0, 512, 256);

  const continents = [
    [
      [42, 48],
      [72, 36],
      [101, 42],
      [126, 62],
      [116, 77],
      [139, 91],
      [121, 112],
      [98, 102],
      [83, 125],
      [68, 109],
      [52, 94],
      [38, 72],
    ],
    [
      [126, 112],
      [151, 119],
      [163, 145],
      [153, 169],
      [148, 193],
      [134, 216],
      [123, 194],
      [119, 169],
      [111, 145],
    ],
    [
      [223, 67],
      [244, 56],
      [261, 70],
      [258, 91],
      [244, 111],
      [236, 136],
      [220, 159],
      [209, 137],
      [212, 110],
      [202, 91],
    ],
    [
      [245, 58],
      [277, 43],
      [319, 46],
      [351, 58],
      [386, 57],
      [421, 76],
      [411, 96],
      [379, 102],
      [361, 122],
      [331, 113],
      [304, 126],
      [278, 108],
      [258, 94],
    ],
    [
      [369, 157],
      [397, 149],
      [421, 164],
      [417, 181],
      [395, 190],
      [376, 179],
    ],
  ];
  continents.forEach((points, index) => {
    context.beginPath();
    points.forEach(([x, y], pointIndex) => {
      if (pointIndex === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });
    context.closePath();
    context.fillStyle = index % 2 === 0 ? "#70a765" : "#8a9e60";
    context.fill();
    context.strokeStyle = "rgba(186, 190, 122, 0.48)";
    context.lineWidth = 2;
    context.stroke();
  });

  context.fillStyle = "rgba(226, 237, 239, 0.72)";
  context.fillRect(0, 0, 512, 9);
  context.fillRect(0, 247, 512, 9);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createBokehTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Unable to create the ambient bokeh texture.");

  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255,255,255,0.9)");
  gradient.addColorStop(0.18, "rgba(255,255,255,0.36)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createDustField(
  texture: THREE.Texture,
  pixelRatio: number,
  particleCount = DUST_PARTICLE_COUNT,
): THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> {
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  const sizes = new Float32Array(particleCount);
  const phases = new Float32Array(particleCount);
  const drifts = new Float32Array(particleCount * 3);
  const palette = [0xfbbf24, 0x38bdf8, 0xf8fafc];

  for (let index = 0; index < particleCount; index += 1) {
    const positionOffset = index * 3;
    const layer = index % 3;
    const radius =
      layer === 0
        ? 4.8 + Math.random() * 1.8
        : layer === 1
          ? 7.4 + Math.random() * 2.8
          : 11 + Math.random() * 5.5;
    const vertical = Math.random() * 2 - 1;
    const azimuth = Math.random() * Math.PI * 2;
    const horizontal = Math.sqrt(1 - vertical * vertical);
    positions[positionOffset] = radius * horizontal * Math.cos(azimuth);
    positions[positionOffset + 1] = radius * vertical;
    positions[positionOffset + 2] = radius * horizontal * Math.sin(azimuth);

    const color = new THREE.Color(palette[Math.floor(Math.random() * palette.length)]);
    colors[positionOffset] = color.r;
    colors[positionOffset + 1] = color.g;
    colors[positionOffset + 2] = color.b;

    sizes[index] = 0.045 + Math.random() * 0.1 + (layer === 0 ? 0.025 : 0);
    phases[index] = Math.random() * Math.PI * 2;
    drifts[positionOffset] = 0.035 + Math.random() * 0.11;
    drifts[positionOffset + 1] = 0.035 + Math.random() * 0.11;
    drifts[positionOffset + 2] = 0.02 + Math.random() * 0.08;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
  geometry.setAttribute("aDrift", new THREE.BufferAttribute(drifts, 3));

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uGlowTexture: { value: texture },
      uOpacity: { value: 0.82 },
    },
    vertexShader: `
      attribute vec3 color;
      attribute float aSize;
      attribute float aPhase;
      attribute vec3 aDrift;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;

      void main() {
        vec3 floatedPosition = position;
        floatedPosition.x += sin(uTime * 0.17 + aPhase) * aDrift.x;
        floatedPosition.y += cos(uTime * 0.14 + aPhase * 1.23) * aDrift.y;
        floatedPosition.z += sin(uTime * 0.11 + aPhase * 0.81) * aDrift.z;

        vec4 viewPosition = modelViewMatrix * vec4(floatedPosition, 1.0);
        gl_Position = projectionMatrix * viewPosition;
        gl_PointSize = aSize * uPixelRatio * (300.0 / max(-viewPosition.z, 1.0));
        vColor = color;
      }
    `,
    fragmentShader: `
      uniform sampler2D uGlowTexture;
      uniform float uOpacity;
      varying vec3 vColor;

      void main() {
        float glow = texture2D(uGlowTexture, gl_PointCoord).a;
        float alpha = glow * uOpacity;
        if (alpha < 0.012) discard;
        gl_FragColor = vec4(vColor, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });

  return new THREE.Points(geometry, material);
}

function createStarGeometry() {
  const shape = new THREE.Shape();
  const points = 4;

  for (let index = 0; index < points * 2; index += 1) {
    const angle = (index * Math.PI) / points - Math.PI / 2;
    const radius = index % 2 === 0 ? 0.18 : 0.045;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (index === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  return new THREE.ShapeGeometry(shape);
}

function createOrbitalSystem() {
  const system = new THREE.Group();
  const beacons: OrbitBeacon[] = [];
  const starGeometry = createStarGeometry();
  const orbits = [
    { radius: 4.55, color: 0x06b6d4, tilt: [0.48, 0.18, 0.08], speed: 0.16 },
    { radius: 4.82, color: 0x6366f1, tilt: [-0.62, 0.82, 0.12], speed: -0.12 },
    { radius: 5.08, color: 0xf59e0b, tilt: [0.3, -0.72, 0.46], speed: 0.1 },
  ] as const;

  for (const [index, orbitConfig] of orbits.entries()) {
    const orbit = new THREE.Group();
    orbit.rotation.set(orbitConfig.tilt[0], orbitConfig.tilt[1], orbitConfig.tilt[2]);

    const mesh = new THREE.Mesh(
      starGeometry,
      new THREE.MeshBasicMaterial({
        color: orbitConfig.color,
        toneMapped: false,
      }),
    );
    orbit.add(mesh);
    system.add(orbit);
    beacons.push({
      radius: orbitConfig.radius,
      speed: orbitConfig.speed,
      phase: index * 2.1,
      mesh,
    });
  }

  return { system, beacons };
}

function disposeObject(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((object) => {
    if (object instanceof THREE.Sprite) {
      materials.add(object.material);
      Object.values(object.material).forEach((value) => {
        if (value instanceof THREE.Texture) textures.add(value);
      });
    }

    if (
      object instanceof THREE.Mesh ||
      object instanceof THREE.Points ||
      object instanceof THREE.Line
    ) {
      geometries.add(object.geometry);
      const objectMaterials = Array.isArray(object.material) ? object.material : [object.material];
      objectMaterials.forEach((material) => {
        materials.add(material);
        Object.values(material).forEach((value) => {
          if (value instanceof THREE.Texture) textures.add(value);
        });
      });
    }
  });

  geometries.forEach((geometry) => geometry.dispose());
  textures.forEach((texture) => texture.dispose());
  materials.forEach((material) => material.dispose());
}

export default function ThreeBackground({
  activeSlide,
  focusEarth = false,
  earthHandoffPosition,
  revealEarth = false,
  onEarthError,
}: ThreeBackgroundProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const slideRef = useRef(activeSlide);
  const focusRef = useRef(focusEarth);
  const revealRef = useRef(revealEarth);
  const handoffPositionRef = useRef(new THREE.Vector3());
  slideRef.current = activeSlide;
  focusRef.current = focusEarth;
  revealRef.current = revealEarth;
  if (earthHandoffPosition) {
    handoffPositionRef.current.fromArray(earthHandoffPosition);
  } else {
    handoffPositionRef.current.set(0, 0, 0);
  }

  const layer =
    typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("layer");

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: false,
        powerPreference: "low-power",
      });
    } catch (error) {
      console.error("Three.js background could not initialize WebGL.", error);
      onEarthError?.();
      return;
    }

    let mounted = true;
    let mixer: THREE.AnimationMixer | null = null;
    let hasModelAnimation = false;

    const getPixelRatio = () =>
      Math.min(window.devicePixelRatio || 1, window.innerWidth <= 900 ? 1 : 1.25);
    const pixelRatio = getPixelRatio();
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x070b14, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    host.appendChild(renderer.domElement);
    host.dataset.threeBackgroundReady = "true";

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      42,
      window.innerWidth / window.innerHeight,
      0.1,
      120,
    );
    if (focusEarth && !revealEarth) {
      camera.position.set(
        handoffPositionRef.current.x - 0.14,
        handoffPositionRef.current.y,
        handoffPositionRef.current.z + EARTH_HANDOFF_CUE.cameraPosition[2],
      );
    } else {
      camera.position.set(...(focusEarth ? EARTH_FOCUS_CUE : SLIDE_CUES[0]).cameraPosition);
    }

    scene.add(new THREE.AmbientLight(0x71819b, 0.36));
    const warmKeyLight = new THREE.DirectionalLight(0xffd69a, 2.5);
    warmKeyLight.position.set(-7, 8, 9);
    scene.add(warmKeyLight);
    const blueRimLight = new THREE.PointLight(0x5daaff, 28, 34, 2);
    blueRimLight.position.set(6, 2, -9);
    scene.add(blueRimLight);

    const earthOrientation = new THREE.Group();
    const earthSpin = new THREE.Group();
    earthOrientation.add(earthSpin);
    scene.add(earthOrientation);
    const placeholderMaterial = new THREE.MeshStandardMaterial({
      map: createEarthPlaceholderTexture(),
      roughness: 0.92,
    });
    const placeholderEarth = new THREE.Mesh(
      new THREE.SphereGeometry(EARTH_DIAMETER / 2, 48, 32),
      placeholderMaterial,
    );
    placeholderEarth.name = "EarthLoadingFallback";
    placeholderEarth.scale.setScalar(focusEarth && !revealEarth ? EARTH_HANDOFF_SCALE : 1);
    earthSpin.add(placeholderEarth);
    new THREE.TextureLoader().load(
      EARTH_ALBEDO_PATH,
      (texture) => {
        if (!mounted || !placeholderEarth.parent) {
          texture.dispose();
          return;
        }
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
        placeholderMaterial.map?.dispose();
        placeholderMaterial.map = texture;
        placeholderMaterial.needsUpdate = true;
      },
      undefined,
      (error) =>
        console.error(
          `Unable to load the Earth fallback texture from ${EARTH_ALBEDO_PATH}.`,
          error,
        ),
    );

    const bokehTexture = createBokehTexture();
    const dustField = createDustField(
      bokehTexture,
      pixelRatio,
      window.innerWidth <= 900 ? DUST_PARTICLE_COUNT / 2 : DUST_PARTICLE_COUNT,
    );
    const { system: orbitalSystem, beacons } = createOrbitalSystem();
    earthOrientation.add(orbitalSystem);
    scene.add(dustField);
    const earthModelPath = EARTH_MODEL_PATH;

    const pointer = new THREE.Vector2();
    const smoothPointer = new THREE.Vector2();
    const desiredCameraPosition = new THREE.Vector3();
    const desiredLookAt = new THREE.Vector3();
    const smoothLookAt = new THREE.Vector3();
    const handoffCameraPosition = new THREE.Vector3();
    const focusCameraPosition = new THREE.Vector3(...EARTH_FOCUS_CUE.cameraPosition);
    const handoffLookAt = new THREE.Vector3();
    const focusLookAt = new THREE.Vector3(...EARTH_FOCUS_CUE.lookAtTarget);
    let earthModelRoot: THREE.Group | null = null;
    let earthModelBaseScale = 1;
    const earthModelCenterOffset = new THREE.Vector3();
    const earthOrigin = new THREE.Vector3();
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;

      pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.y = 1 - (event.clientY / window.innerHeight) * 2;
    };
    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      const nextPixelRatio = getPixelRatio();
      renderer.setPixelRatio(nextPixelRatio);
      dustField.material.uniforms.uPixelRatio.value = nextPixelRatio;
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("resize", onResize);

    const earthModelTask = preloadEarthModel();
    earthModelTask
      .then((gltf) => {
        const model = gltf.scene;
        if (!mounted) return;

        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        const maxDimension = Math.max(size.x, size.y, size.z);
        if (bounds.isEmpty() || !Number.isFinite(maxDimension) || maxDimension <= 0) {
          console.error(`Earth model at ${earthModelPath} has no usable geometry.`);
          onEarthError?.();
          disposeObject(model);
          return;
        }

        const scale = EARTH_DIAMETER / maxDimension;
        const normalizedModel = new THREE.Group();
        earthModelBaseScale = scale;
        const initialRevealProgress = focusRef.current && !revealRef.current ? 0 : 1;
        const initialEarthScale =
          EARTH_HANDOFF_SCALE + (1 - EARTH_HANDOFF_SCALE) * initialRevealProgress;
        normalizedModel.scale.setScalar(scale * initialEarthScale);
        earthModelCenterOffset.copy(center).multiplyScalar(-scale);
        normalizedModel.position.copy(earthModelCenterOffset).multiplyScalar(initialEarthScale);
        normalizedModel.add(model);
        earthSpin.add(normalizedModel);
        earthModelRoot = normalizedModel;
        earthSpin.remove(placeholderEarth);
        disposeObject(placeholderEarth);

        model.traverse((object) => {
          if (!(object instanceof THREE.Mesh)) return;
          const meshMaterials = Array.isArray(object.material)
            ? object.material
            : [object.material];
          meshMaterials.forEach((material) => {
            if (
              !(material instanceof THREE.MeshStandardMaterial) &&
              !(material instanceof THREE.MeshPhongMaterial)
            ) {
              return;
            }

            const mapName = `${material.name} ${material.map?.name ?? ""}`.toLowerCase();
            if (material.emissiveMap || /night|city/.test(mapName)) {
              material.emissiveMap ??= material.map;
              material.emissive.set(0xffc766);
              if (material instanceof THREE.MeshStandardMaterial) {
                material.emissiveIntensity = Math.max(material.emissiveIntensity, 0.85);
              }
            }
          });
        });

        hasModelAnimation = gltf.animations.length > 0;
        if (hasModelAnimation) {
          mixer = new THREE.AnimationMixer(model);
          gltf.animations.forEach((clip) => mixer?.clipAction(clip).play());
        }
        host.dataset.earthReady = "true";
      })
      .catch((error) => {
        if (!mounted) return;
        console.error(`Unable to load the Earth model from ${earthModelPath}.`, error);
        host.dataset.earthError = "true";
        onEarthError?.();
      });

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let animationFrame = 0;
    let previousFrame = performance.now();
    let lastFrameAt = 0;
    const minimumFrameInterval = window.innerWidth <= 900 ? 1000 / 30 : 1000 / 45;
    let elapsed = 0;
    let earthDrift = 0;
    let revealStartedAt: number | null = revealEarth || !focusEarth ? 0 : null;
    let revealProgress = revealEarth || !focusEarth ? 1 : 0;
    let revealHasStarted = revealEarth || !focusEarth;
    const animate = (now: number) => {
      animationFrame = window.requestAnimationFrame(animate);
      if (now - lastFrameAt < minimumFrameInterval) return;
      lastFrameAt = now;
      const delta = Math.min((now - previousFrame) / 1000, 0.05);
      previousFrame = now;
      elapsed += delta;
      handoffCameraPosition.set(
        handoffPositionRef.current.x - 0.14,
        handoffPositionRef.current.y,
        handoffPositionRef.current.z + EARTH_HANDOFF_CUE.cameraPosition[2],
      );
      handoffLookAt.set(
        handoffPositionRef.current.x - 0.14,
        handoffPositionRef.current.y,
        handoffPositionRef.current.z,
      );
      earthOrientation.position.lerpVectors(
        handoffPositionRef.current,
        earthOrigin,
        revealProgress,
      );
      if (!revealHasStarted && revealRef.current) {
        revealHasStarted = true;
        revealStartedAt = elapsed;
      }
      if (revealHasStarted && revealProgress < 1) {
        const progress = THREE.MathUtils.clamp(
          (elapsed - (revealStartedAt ?? elapsed)) / EARTH_REVEAL_DURATION,
          0,
          1,
        );
        revealProgress = progress * progress * (3 - 2 * progress);
        const earthScale = EARTH_HANDOFF_SCALE + (1 - EARTH_HANDOFF_SCALE) * revealProgress;
        earthModelRoot?.scale.setScalar(earthModelBaseScale * earthScale);
        earthModelRoot?.position.copy(earthModelCenterOffset).multiplyScalar(earthScale);
        if (placeholderEarth.parent) placeholderEarth.scale.setScalar(earthScale);
      }
      const cue = focusRef.current
        ? EARTH_FOCUS_CUE
        : (SLIDE_CUES[slideRef.current] ?? SLIDE_CUES[0]);
      const motionScale = reducedMotion ? 0.18 : 1;
      const cameraEase = 1 - Math.exp(-(reducedMotion ? 5.5 : 2.8) * delta);
      const rotationEase = 1 - Math.exp(-2.4 * delta);

      smoothPointer.lerp(pointer, 1 - Math.exp(-3.2 * delta));
      if (focusRef.current) {
        desiredCameraPosition.copy(handoffCameraPosition).lerp(focusCameraPosition, revealProgress);
        desiredLookAt.copy(handoffLookAt).lerp(focusLookAt, revealProgress);
      } else {
        desiredCameraPosition.set(...cue.cameraPosition);
        desiredLookAt.set(...cue.lookAtTarget);
      }
      desiredCameraPosition.x += smoothPointer.x * 0.28;
      desiredCameraPosition.y += smoothPointer.y * 0.18;
      desiredLookAt.x += smoothPointer.x * 0.12;
      desiredLookAt.y += smoothPointer.y * 0.08;
      const focusEase = focusRef.current && revealHasStarted ? 1 : cameraEase;
      camera.position.lerp(desiredCameraPosition, focusEase);
      smoothLookAt.lerp(desiredLookAt, focusEase);
      camera.lookAt(smoothLookAt);

      if (!hasModelAnimation) earthDrift += delta * 0.012 * motionScale;
      earthOrientation.rotation.x = lerpAngle(
        earthOrientation.rotation.x,
        cue.earthRotation[0] + Math.sin(elapsed * 0.12) * 0.012 * motionScale,
        rotationEase,
      );
      earthOrientation.rotation.y = lerpAngle(
        earthOrientation.rotation.y,
        cue.earthRotation[1] + earthDrift,
        rotationEase,
      );
      earthOrientation.rotation.z = lerpAngle(
        earthOrientation.rotation.z,
        cue.earthRotation[2],
        rotationEase,
      );
      mixer?.update(delta);

      dustField.material.uniforms.uTime.value = elapsed * motionScale;
      dustField.rotation.y = elapsed * 0.004 * motionScale;
      dustField.rotation.x = Math.sin(elapsed * 0.035) * 0.025 * motionScale;

      beacons.forEach((beacon) => {
        const angle = elapsed * beacon.speed * motionScale + beacon.phase;
        const x = Math.cos(angle) * beacon.radius;
        const y = Math.sin(angle) * beacon.radius;
        beacon.mesh.position.set(x, y, 0);
        beacon.mesh.rotation.z = angle * 0.5;
        const pulse = 0.96 + Math.sin(elapsed * 1.8 + beacon.phase) * 0.05;
        beacon.mesh.scale.setScalar(pulse);
      });

      renderer.render(scene, camera);
    };

    animationFrame = window.requestAnimationFrame(animate);

    return () => {
      mounted = false;
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
      mixer?.stopAllAction();
      disposeObject(scene);
      renderer.dispose();
      renderer.domElement.remove();
      delete host.dataset.threeBackgroundReady;
      delete host.dataset.earthReady;
      delete host.dataset.earthError;
    };
  }, []);

  if (layer === "foreground") return null;

  return (
    <div
      aria-hidden="true"
      className="three-background bg-layer fixed inset-0 z-0 pointer-events-none"
      ref={hostRef}
      style={{
        opacity: focusEarth && !revealEarth ? 0 : 1,
        transition: "opacity 1.35s cubic-bezier(0.2, 0.7, 0.2, 1)",
      }}
    />
  );
}
