import {
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Sparkles, Stars, useGLTF, useProgress } from "@react-three/drei";
import * as THREE from "three";
import { preloadEarthModel } from "./ThreeBackground";

type EntrancePhase = "system" | "zooming" | "switching";

type EntranceSceneProps = {
  onFocusPlanet: (planetReady: boolean) => void;
  onZoomComplete: (planetPosition: readonly [number, number, number]) => void;
  phase: EntrancePhase;
};

const PLANET_MODEL_PATH = `${import.meta.env.BASE_URL}models/planet.glb?v=3`;
// This node is the third planet after the star; change it if planet.glb uses another node name.
const EARTH_NODE_NAME = "TRAPPIST_1d_13";
const STAR_NODE_NAME = "TRAPPIST_1_0";
const PLANET_VISUAL_SCALE = 1;
const SUN_VISUAL_SCALE = 1.35;
const SHOOTING_STAR_STARTS = [
  [-5.2, 2.4, -1.2],
  [-2.4, -1.4, -2],
  [1.1, 2.1, -2.8],
] as const;

function isWithinPlanet(object: THREE.Object3D, planet: THREE.Object3D) {
  let current: THREE.Object3D | null = object;
  while (current) {
    if (current === planet) return true;
    current = current.parent;
  }
  return false;
}

function createSunGlowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Unable to create the sun glow texture.");

  const gradient = context.createRadialGradient(64, 64, 3, 64, 64, 64);
  gradient.addColorStop(0, "rgba(255,255,232,1)");
  gradient.addColorStop(0.12, "rgba(255,221,130,0.98)");
  gradient.addColorStop(0.32, "rgba(255,126,30,0.66)");
  gradient.addColorStop(0.62, "rgba(255,61,10,0.24)");
  gradient.addColorStop(1, "rgba(255,45,8,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function OrbitPaths() {
  const geometries = useMemo(
    () =>
      [1.45, 2.2, 2.95, 3.7].map((radius) => {
        const curve = new THREE.EllipseCurve(0, 0, radius, radius * 0.24, 0, Math.PI * 2);
        const points = curve
          .getPoints(160)
          .map((point) => new THREE.Vector3(point.x, point.y, -0.12));
        return new THREE.BufferGeometry().setFromPoints(points);
      }),
    [],
  );

  return (
    <>
      {geometries.map((geometry, index) => (
        <lineLoop key={index} geometry={geometry}>
          <lineBasicMaterial
            color={index === 0 ? "#f8b96d" : "#638bbd"}
            depthWrite={false}
            opacity={0.12 - index * 0.014}
            toneMapped={false}
            transparent
          />
        </lineLoop>
      ))}
    </>
  );
}

const FALLBACK_PLANETS = [
  { position: [1.18, 0.02, 0] as const, radius: 0.055, color: "#b76c43" },
  { position: [1.72, -0.04, 0] as const, radius: 0.075, color: "#d9a56d" },
  { position: [2.28, 0.025, 0] as const, radius: 0.085, color: "#2e83b8" },
  { position: [2.82, -0.025, 0] as const, radius: 0.08, color: "#d4a47b" },
  { position: [3.38, 0.04, 0] as const, radius: 0.095, color: "#b76b48" },
  { position: [3.96, -0.03, 0] as const, radius: 0.08, color: "#d7c6a5" },
  { position: [4.52, 0.02, 0] as const, radius: 0.07, color: "#aa7960" },
] as const;

function createFallbackSunTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Unable to create the sun loading texture.");

  const gradient = context.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0, "#ffe29a");
  gradient.addColorStop(0.35, "#ffb644");
  gradient.addColorStop(0.7, "#f78328");
  gradient.addColorStop(1, "#e65a22");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 512, 256);

  let seed = 41;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let index = 0; index < 620; index += 1) {
    const radius = 1 + random() * 7;
    context.beginPath();
    context.ellipse(
      random() * 512,
      random() * 256,
      radius * 1.8,
      radius,
      random() * Math.PI,
      0,
      Math.PI * 2,
    );
    context.fillStyle = index % 2 === 0 ? "rgba(255, 238, 158, 0.12)" : "rgba(173, 47, 17, 0.11)";
    context.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createFallbackEarthTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Unable to create the planet loading texture.");

  context.fillStyle = "#176ba2";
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
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function EntrancePlanetFallback({ isCompact }: { isCompact: boolean }) {
  const sunRef = useRef<THREE.Mesh>(null);
  const planetsRef = useRef<THREE.Group>(null);
  const sunTexture = useMemo(createFallbackSunTexture, []);
  const earthTexture = useMemo(createFallbackEarthTexture, []);
  const glowTexture = useMemo(createSunGlowTexture, []);

  useEffect(
    () => () => {
      sunTexture.dispose();
      earthTexture.dispose();
      glowTexture.dispose();
    },
    [earthTexture, glowTexture, sunTexture],
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (sunRef.current) sunRef.current.rotation.y += dt * 0.08;
    planetsRef.current?.children.forEach((planet, index) => {
      planet.rotation.y += dt * (0.12 + index * 0.012);
    });
  });

  return (
    <group position={isCompact ? [-0.1, 0, 0] : [-1.85, 0, 0]} scale={isCompact ? 0.7 : 1}>
      <OrbitPaths />
      <sprite position={[0, 0, -0.1]} renderOrder={-1} scale={[4.2, 4.2, 1]}>
        <spriteMaterial
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          map={glowTexture}
          opacity={0.72}
          toneMapped={false}
          transparent
        />
      </sprite>
      <mesh ref={sunRef}>
        <sphereGeometry args={[0.78, 40, 32]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#ff7a22"
          emissiveMap={sunTexture}
          emissiveIntensity={0.46}
          map={sunTexture}
          roughness={0.9}
        />
      </mesh>
      <group ref={planetsRef}>
        {FALLBACK_PLANETS.map(({ position, radius, color }, index) => (
          <group key={index} position={position}>
            <mesh>
              <sphereGeometry args={[radius, 16, 12]} />
              <meshStandardMaterial
                color={index === 2 ? "#ffffff" : color}
                map={index === 2 ? earthTexture : null}
                roughness={0.95}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

function ShootingStars() {
  const starsRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    starsRef.current?.children.forEach((star, index) => {
      star.position.x += delta * (1.1 + index * 0.18);
      star.position.y -= delta * (0.12 + index * 0.035);
      if (star.position.x > 5.5) {
        star.position.x = -6;
        star.position.y = 2.5 - ((index * 1.55) % 4.8);
      }
    });
  });

  return (
    <group ref={starsRef}>
      {SHOOTING_STAR_STARTS.map((position, index) => (
        <group key={index} position={position}>
          <mesh>
            <sphereGeometry args={[0.018, 8, 8]} />
            <meshBasicMaterial color="#fff0c4" toneMapped={false} />
          </mesh>
          <mesh position={[-0.16, 0.055, 0]} rotation={[0, 0, -0.2]}>
            <boxGeometry args={[0.34, 0.006, 0.004]} />
            <meshBasicMaterial
              color="#a8dcff"
              depthWrite={false}
              opacity={0.48}
              toneMapped={false}
              transparent
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function SpaceEnvironment() {
  const { size } = useThree();
  const isCompact = size.width <= 900;

  return (
    <>
      <ambientLight intensity={0.7} color="#b9d1ff" />
      <pointLight intensity={58} distance={22} decay={2} color="#fff0bd" position={[-5, 2, 5]} />
      <pointLight intensity={4} distance={14} decay={2} color="#3a8bff" position={[4, 1, -3]} />
      <Stars
        radius={70}
        depth={55}
        count={isCompact ? 900 : 1800}
        factor={2.4}
        saturation={0.12}
        fade
        speed={0.16}
      />
      <Sparkles
        count={isCompact ? 55 : 110}
        scale={[22, 14, 24]}
        size={1.7}
        speed={0.24}
        opacity={0.48}
        color="#9fcfff"
      />
      <ShootingStars />
    </>
  );
}

function PlanetSystem({
  onModelReady,
  onZoomComplete,
  phase,
}: Pick<EntranceSceneProps, "onZoomComplete" | "phase"> & { onModelReady: () => void }) {
  const { scene } = useGLTF(PLANET_MODEL_PATH);
  const { camera, gl, size } = useThree();
  const isCompact = size.width <= 900;
  const orbitPathsRef = useRef<THREE.Group>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const sunGlowRef = useRef<THREE.Sprite>(null);
  const sunFlaresRef = useRef<
    Array<{ sprite: THREE.Sprite; scaleX: number; scaleY: number; phase: number }>
  >([]);
  const lookAt = useRef(new THREE.Vector3());
  const zoomStartLookAt = useRef(new THREE.Vector3());
  const zoomStartCamera = useRef(new THREE.Vector3());
  const desiredLookAt = useRef(new THREE.Vector3());
  const desiredCamera = useRef(new THREE.Vector3());
  const targetPosition = useRef(new THREE.Vector3());
  const zoomElapsed = useRef(0);
  const zoomComplete = useRef(false);
  const targetPlanet = useMemo(() => scene.getObjectByName(EARTH_NODE_NAME) ?? null, [scene]);
  const star = useMemo(() => scene.getObjectByName(STAR_NODE_NAME) ?? null, [scene]);
  const orbitRoots = useMemo(() => {
    const roots: THREE.Object3D[] = [];
    scene.traverse((object) => {
      if (object.name.startsWith("Orbit_TRAPPIST_1")) roots.push(object);
    });
    return roots;
  }, [scene]);
  const planetSpinRoots = useMemo(
    () =>
      orbitRoots.flatMap((root) => {
        const planet = root.children.find((child) => child.name.startsWith("TRAPPIST_1"));
        return planet ? [planet] : [];
      }),
    [orbitRoots],
  );
  const orbitTails = useMemo(() => {
    const tails: THREE.Object3D[] = [];
    scene.traverse((object) => {
      if (object.name.toLowerCase().includes("orbit_tail")) tails.push(object);
    });
    return tails;
  }, [scene]);

  useLayoutEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    camera.fov = isCompact ? 60 : 40;
    camera.updateProjectionMatrix();
  }, [camera, isCompact]);

  useEffect(() => {
    if (!targetPlanet) {
      throw new Error(`Planet model is missing the "${EARTH_NODE_NAME}" node.`);
    }

    targetPlanet.scale.setScalar(PLANET_VISUAL_SCALE);
    if (star) star.scale.setScalar(SUN_VISUAL_SCALE);
  }, [star, targetPlanet]);

  useEffect(() => {
    onModelReady();
  }, [onModelReady]);

  useEffect(() => {
    if (!star) return;

    const surfaceTexture = createFallbackSunTexture();
    const originalMaterials: Array<{
      mesh: THREE.Mesh;
      material: THREE.Material | THREE.Material[];
    }> = [];
    const replacementMaterials: THREE.Material[] = [];
    star.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;

      const materials = Array.isArray(object.material) ? object.material : [object.material];
      const replacements = materials.map((material) => {
        if (!(material instanceof THREE.MeshStandardMaterial)) return material;

        const replacement = material.clone();
        replacement.color.set("#ffffff");
        replacement.emissive.set("#ff7a22");
        replacement.emissiveMap = surfaceTexture;
        replacement.emissiveIntensity = 0.46;
        replacement.map = surfaceTexture;
        replacement.roughness = 0.9;
        replacement.needsUpdate = true;
        replacementMaterials.push(replacement);
        return replacement;
      });

      if (replacements.some((material, index) => material !== materials[index])) {
        originalMaterials.push({ mesh: object, material: object.material });
        object.material = Array.isArray(object.material) ? replacements : replacements[0];
      }
    });

    const bounds = new THREE.Box3().setFromObject(star);
    const size = bounds.getSize(new THREE.Vector3());
    const radius = Math.max(size.x, size.y, size.z) / (2 * Math.max(star.scale.x, 0.001));
    const texture = createSunGlowTexture();
    const material = new THREE.SpriteMaterial({
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      map: texture,
      opacity: 1.25,
      toneMapped: false,
      transparent: true,
    });
    const glow = new THREE.Sprite(material);
    glow.name = "SunCoronaGlow";
    glow.scale.set(4.8, 4.8, 1);
    star.add(glow);

    const flares = Array.from({ length: 10 }, (_, index) => {
      const angle = (index / 10) * Math.PI * 2;
      const scaleX = radius * (0.62 + (index % 3) * 0.12);
      const scaleY = radius * (0.18 + (index % 2) * 0.05);
      const flareMaterial = new THREE.SpriteMaterial({
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        map: texture,
        opacity: 0.82,
        rotation: angle,
        toneMapped: false,
        transparent: true,
      });
      const sprite = new THREE.Sprite(flareMaterial);
      sprite.name = `SunFlare_${index + 1}`;
      sprite.position.set(Math.cos(angle) * radius * 0.82, Math.sin(angle) * radius * 0.82, 0);
      sprite.scale.set(scaleX, scaleY, 1);
      star.add(sprite);
      return { sprite, scaleX, scaleY, phase: index * 0.73 };
    });

    const flareLight = new THREE.PointLight(0xff762e, 84, 42, 2);
    star.add(flareLight);
    sunGlowRef.current = glow;
    sunFlaresRef.current = flares;

    return () => {
      star.remove(glow);
      star.remove(flareLight);
      flares.forEach(({ sprite }) => {
        star.remove(sprite);
        sprite.material.dispose();
      });
      originalMaterials.forEach(({ mesh, material }) => {
        mesh.material = material;
      });
      replacementMaterials.forEach((material) => material.dispose());
      material.dispose();
      texture.dispose();
      surfaceTexture.dispose();
      sunGlowRef.current = null;
      sunFlaresRef.current = [];
    };
  }, [star]);

  useEffect(() => {
    const maxAnisotropy = Math.min(gl.capabilities.getMaxAnisotropy(), 16);
    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => {
        if (!material.map) return;
        material.map.anisotropy = maxAnisotropy;
        material.map.needsUpdate = true;
      });
    });
  }, [gl, scene]);

  useEffect(() => {
    if (phase !== "zooming") return;
    zoomElapsed.current = 0;
    zoomComplete.current = false;
    zoomStartCamera.current.copy(camera.position);
    zoomStartLookAt.current.copy(lookAt.current);
  }, [camera, phase]);

  useLayoutEffect(() => {
    const planetRoots = orbitRoots.filter((root) => root.name.startsWith("Orbit_TRAPPIST_1"));
    planetRoots.forEach((root) => {
      root.visible = phase !== "switching" || isWithinPlanet(targetPlanet ?? scene, root);
    });
    orbitTails.forEach((tail) => {
      tail.visible = false;
    });
    if (star) star.visible = phase !== "switching";
    if (orbitPathsRef.current) orbitPathsRef.current.visible = phase !== "switching";
  }, [orbitRoots, orbitTails, phase, scene, star, targetPlanet]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    targetPlanet?.getWorldPosition(targetPosition.current);

    if (phase === "zooming" || phase === "switching") {
      desiredLookAt.current.set(
        targetPosition.current.x - 0.14,
        targetPosition.current.y,
        targetPosition.current.z,
      );
      desiredCamera.current.copy(desiredLookAt.current).add(new THREE.Vector3(0, 0, 0.62));

      if (phase === "zooming") {
        zoomElapsed.current = Math.min(zoomElapsed.current + dt, 1.8);
        const progress = zoomElapsed.current / 1.8;
        const eased = progress * progress * (3 - 2 * progress);
        camera.position.lerpVectors(zoomStartCamera.current, desiredCamera.current, eased);
        lookAt.current.lerpVectors(zoomStartLookAt.current, desiredLookAt.current, eased);
        if (progress === 1 && !zoomComplete.current) {
          zoomComplete.current = true;
          onZoomComplete([
            targetPosition.current.x,
            targetPosition.current.y,
            targetPosition.current.z,
          ]);
        }
      } else {
        const cameraEase = 1 - Math.exp(-4.2 * dt);
        camera.position.lerp(desiredCamera.current, cameraEase);
        lookAt.current.lerp(desiredLookAt.current, cameraEase);
      }
    } else {
      desiredLookAt.current.set(0.9, 0, 0);
      desiredCamera.current.set(0.9, 0.45, 6);
      const cameraEase = 1 - Math.exp(-2.4 * dt);
      camera.position.lerp(desiredCamera.current, cameraEase);
      lookAt.current.lerp(desiredLookAt.current, cameraEase);
    }
    camera.lookAt(lookAt.current);

    if (star) star.rotation.y += dt * 0.08;
    planetSpinRoots.forEach((planet, index) => {
      planet.rotation.y += dt * (0.12 + index * 0.012);
    });

    if (sunGlowRef.current) {
      const pulse = 1 + Math.sin(performance.now() * 0.0014) * 0.045;
      sunGlowRef.current.scale.set(4.8 * pulse, 4.8 * pulse, 1);
      sunGlowRef.current.material.opacity = 1.25 + (pulse - 1) * 1.8;
    }

    const flareTime = performance.now() * 0.0018;
    sunFlaresRef.current.forEach(({ sprite, scaleX, scaleY, phase }) => {
      const pulse = 1 + Math.sin(flareTime + phase) * 0.16;
      sprite.scale.set(scaleX * pulse, scaleY * (1 + Math.cos(flareTime * 0.76 + phase) * 0.22), 1);
      sprite.material.opacity = 0.7 + (pulse - 1) * 1.4;
    });

    if (haloRef.current && targetPlanet) {
      haloRef.current.position.copy(targetPosition.current);
      const isFocusing = phase === "zooming" || phase === "switching";
      const haloScale = isFocusing ? 1.06 : 0;
      haloRef.current.scale.setScalar(
        THREE.MathUtils.damp(haloRef.current.scale.x, haloScale, 7, dt),
      );
    }
  });

  return (
    <>
      <group position={isCompact ? [-0.1, 0, 0] : [-1.85, 0, 0]} scale={isCompact ? 0.7 : 1}>
        <group ref={orbitPathsRef}>
          <OrbitPaths />
        </group>
        <primitive dispose={null} object={scene} />
      </group>
      <mesh ref={haloRef} visible>
        <sphereGeometry args={[0.062, 24, 24]} />
        <meshBasicMaterial
          color="#54c9ff"
          depthWrite={false}
          opacity={phase === "zooming" || phase === "switching" ? 0.12 : 0}
          side={THREE.BackSide}
          toneMapped={false}
          transparent
        />
      </mesh>
    </>
  );
}

export default function EntranceScene({
  onFocusPlanet,
  onZoomComplete,
  phase,
}: EntranceSceneProps) {
  const isExiting = phase === "switching";
  const isZooming = phase === "zooming";
  const [planetReady, setPlanetReady] = useState(false);
  const { progress } = useProgress();
  const markPlanetReady = useCallback(() => setPlanetReady(true), []);
  const isPlanetLoading = !planetReady;
  const isCompact = typeof window !== "undefined" && window.innerWidth <= 900;

  useEffect(() => {
    void preloadEarthModel().catch((error) => {
      console.error(
        `Unable to preload the Earth model from ${import.meta.env.BASE_URL}models/scene-models.glb?v=2.`,
        error,
      );
    });
  }, []);

  return (
    <>
      <Canvas
        className={`entrance-canvas ${isExiting ? "is-exiting" : ""}`}
        camera={{
          fov: isCompact ? 60 : 40,
          near: 0.05,
          far: 100,
          position: [0.9, 0.45, 6],
        }}
        dpr={typeof window !== "undefined" && window.innerWidth <= 900 ? [1, 1.1] : [1, 1.5]}
        gl={{
          alpha: true,
          antialias: false,
          powerPreference: isCompact ? "low-power" : "high-performance",
        }}
        onCreated={({ gl: renderer }) => {
          renderer.outputColorSpace = THREE.SRGBColorSpace;
          renderer.toneMapping = THREE.ACESFilmicToneMapping;
          renderer.toneMappingExposure = 1.35;
        }}
      >
        <SpaceEnvironment />
        {!planetReady && !isExiting && <EntrancePlanetFallback isCompact={isCompact} />}
        <Suspense fallback={null}>
          <PlanetSystem
            onModelReady={markPlanetReady}
            onZoomComplete={onZoomComplete}
            phase={phase}
          />
        </Suspense>
      </Canvas>
      <section
        aria-label="Entrance ke presentasi"
        aria-hidden={isExiting}
        className={`entrance-overlay entrance-${phase} ${isExiting ? "is-exiting" : ""}`}
      >
        <header className="entrance-navbar">
          <a className="entrance-brand" href="#home" aria-label="GradAsi — kembali ke awal">
            <span className="entrance-brand-mark">G</span>
            <span>
              GRADASI <i>/</i> PLANETARY SYSTEM
            </span>
          </a>
          <span className="entrance-status">
            <i />
            {isZooming
              ? "LOCKING ON PLANET III"
              : isPlanetLoading
                ? `LOADING PLANET · ${Math.round(progress)}%`
                : "SYSTEM ONLINE"}
          </span>
        </header>
        {!isExiting && (
          <button
            aria-label="Fokuskan kamera ke planet ketiga"
            className="entrance-instruction"
            onClick={() => onFocusPlanet(planetReady)}
            disabled={isZooming}
            type="button"
          >
            <span className="entrance-orbit-mark" />
            <p>
              {isZooming
                ? "Focusing on the third planet..."
                : isPlanetLoading
                  ? "Continue to Earth while the system loads"
                  : "Select the third planet to continue"}
            </p>
            <span>
              {isZooming
                ? "FOCUSING · PLANET III"
                : isPlanetLoading
                  ? `PLANET MODEL · ${Math.round(progress)}%`
                  : "TRAPPIST-1 SYSTEM · 7 WORLDS"}
            </span>
          </button>
        )}
        <footer className="entrance-footer">
          <span>ARYASATYA NARYAMA ASSIGNMENT</span>
          <span>06°56′ S&nbsp;&nbsp; 107°36′ E</span>
        </footer>
      </section>
    </>
  );
}

export function EarthFocusOverlay({ onEnterPresentation }: { onEnterPresentation: () => void }) {
  return (
    <section aria-label="Earth in focus" className="entrance-overlay entrance-focused">
      <header className="entrance-navbar">
        <a className="entrance-brand" href="#home" aria-label="GradAsi — kembali ke awal">
          <span className="entrance-brand-mark">G</span>
          <span>
            GRADASI <i>/</i> PLANETARY SYSTEM
          </span>
        </a>
        <span className="entrance-status">
          <i />
          EARTH IN FOCUS
        </span>
      </header>
      <div className="entrance-copy">
        <p className="entrance-eyebrow">A HOME WORTH PROTECTING · 03</p>
        <h1>
          One planet.
          <br />
          <em>One shared future.</em>
        </h1>
        <p className="entrance-description">Explore the dynamic state of our planet.</p>
        <button className="entrance-cta" onClick={onEnterPresentation}>
          Save The Earth <span aria-hidden="true">↗</span>
        </button>
        <span className="entrance-footnote">SIDANG KONVERSI KKN TEMATIK · GRADASI</span>
      </div>
      <footer className="entrance-footer">
        <span>ARYASATYA NARYAMA ASSIGNMENT</span>
        <span>06°56′ S&nbsp;&nbsp; 107°36′ E</span>
      </footer>
    </section>
  );
}
