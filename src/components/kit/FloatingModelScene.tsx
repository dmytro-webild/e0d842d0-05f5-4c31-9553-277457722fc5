"use client";

import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, createPortal, useFrame, useThree } from "@react-three/fiber";
import { Environment, Float, Lightformer, useGLTF } from "@react-three/drei";
import type { MotionValue } from "motion/react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { useWebildHold } from "./webildReady";
import ModelErrorBoundary from "./ModelErrorBoundary";
import { canUseWebGL } from "./webgl";

type SceneProps = {
  progress: MotionValue<number>;
  spin: MotionValue<number>;
  started: boolean;
  active: boolean;
  reduce: boolean;
  scale?: number;
  shadow?: boolean;
  reflect?: boolean;
  env?: "studio" | "room" | string;
};
type FloatingModelSceneProps = SceneProps & ({ src: string; model?: never } | { model: ReactNode; src?: never });
type RigProps = Omit<SceneProps, "active" | "env"> & { ready: () => void };

const METAL = /metal|steel|chrome|silver|gold|alumin|brass|copper|titan/i;
const ORIGIN = new THREE.Vector3();
const INTRO = 1.25;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export const modelFit = (w: number, h: number, share: number, wide: number, small: boolean, p: number) => {
  const card = share < 0.85 || w < h * 1.5;
  if (card) return Math.min(h * 0.8, (w * 0.86) / wide);
  return Math.min(h * (small ? 0.44 - 0.06 * p : 0.55), (w * 0.42) / wide);
};

const owned = new WeakMap<THREE.Object3D, { build: number; rig: ReturnType<typeof buildRig> }>();

const FLIP = new THREE.Matrix4().makeScale(1, -1, 1);
const TMP = new THREE.Matrix4();

const mirrorOf = (holder: THREE.Object3D) => {
  const root = holder.clone(true);
  const made = new Map<THREE.Material, THREE.Material>();
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    const swap = (m: THREE.Material) => {
      let copy = made.get(m);
      if (!copy) {
        copy = m.clone();
        copy.transparent = true;
        copy.depthWrite = false;
        copy.side = THREE.DoubleSide;
        made.set(m, copy);
      }
      return copy;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material);
  });
  const base = new Map([...made.values()].map((m) => [m, m.opacity]));
  return { root, fade: (k: number) => base.forEach((o, m) => (m.opacity = o * k)) };
};

let blobTexture: THREE.CanvasTexture | null = null;
const blob = () => {
  if (blobTexture) return blobTexture;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "#fff");
  g.addColorStop(0.4, "#8a8a8a");
  g.addColorStop(1, "#000");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  blobTexture = new THREE.CanvasTexture(c);
  return blobTexture;
};

const buildRig = (source: THREE.Object3D, own = false) => {
  if (own) {
    source.removeFromParent();
    source.position.set(0, 0, 0);
  }
  const scene = own ? source : source.clone(true);
  scene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(scene);
  const dims = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  scene.position.sub(center);
  const holder = new THREE.Group();
  holder.add(scene);
  holder.scale.setScalar(1 / Math.max(dims.y, 1e-6));
  const seen = new Set<THREE.Material>();
  scene.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((m) => {
      if (seen.has(m)) return;
      seen.add(m);
      const material = m as THREE.MeshPhysicalMaterial;
      if (METAL.test(material.name) && material.metalness < 0.5) material.metalness = 1;
      material.aoMapIntensity = 0;
      if (material.transmission > 0) {
        material.transmission = 0;
        material.transparent = true;
        material.opacity = Math.min(material.opacity, 0.12);
        material.depthWrite = false;
      }
    });
  });
  return {
    holder,
    wide: Math.max(dims.x, dims.z) / Math.max(dims.y, 1e-6),
    flat: Math.min(dims.x, dims.y, dims.z) < 0.25 * Math.max(dims.x, dims.y, dims.z),
    foot: [dims.x / Math.max(dims.y, 1e-6), dims.z / Math.max(dims.y, 1e-6)] as const,
  };
};

function Model({ src, ...rest }: RigProps & { src: string }) {
  const gltf = useGLTF(src, false);
  return <Rig source={gltf.scene} {...rest} />;
}

const shapeOf = (root: THREE.Object3D) => {
  let id = "";
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    id += mesh.isMesh ? `${mesh.id}:${mesh.geometry.id},` : `${o.id},`;
  });
  return id;
};

function CodeModel({ model, ...rest }: RigProps & { model: ReactNode }) {
  const holder = useMemo(() => new THREE.Group(), []);
  const [build, setBuild] = useState(0);
  const seen = useRef("");
  useFrame(() => {
    if (!holder.children.length) return;
    const id = shapeOf(holder);
    if (id === seen.current) return;
    seen.current = id;
    setBuild((n) => n + 1);
  });
  return (
    <>
      {createPortal(model, holder)}
      {build > 0 && <Rig source={holder} build={build} {...rest} />}
    </>
  );
}

function Rig({ source, build, progress, spin, started, reduce, ready, scale = 1, shadow = true, reflect = false }: RigProps & { source: THREE.Object3D; build?: number }) {
  const rig = useMemo(() => {
    if (build === undefined) return buildRig(source);
    const hit = owned.get(source);
    if (hit?.build === build) return hit.rig;
    const next = buildRig(source, true);
    owned.set(source, { build, rig: next });
    return next;
  }, [source, build]);
  const reflection = useMemo(() => (reflect ? mirrorOf(rig.holder) : null), [rig, reflect]);
  const turn = useRef<THREE.Group>(null);
  const mirror = useRef<THREE.Group>(null);
  const ground = useRef<THREE.Mesh>(null);
  const groundMaterial = useMemo(() => new THREE.MeshBasicMaterial({ color: "#1c1813", alphaMap: blob(), transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), []);
  const introAt = useRef<number | null>(null);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    const offProgress = progress.on("change", () => invalidate());
    const offSpin = spin.on("change", () => invalidate());
    invalidate();
    return () => {
      offProgress();
      offSpin();
    };
  }, [progress, spin, started, invalidate]);

  useFrame((state) => {
    const group = turn.current;
    if (!group) return;
    const vp = state.viewport.getCurrentViewport(state.camera, ORIGIN);
    const small = state.size.width < 880;
    const raw = reduce ? 0 : clamp01(progress.get());
    const p = 1 - (1 - raw) * (1 - raw);
    const size = modelFit(vp.width, vp.height, state.size.width / (typeof window === "undefined" ? state.size.width : window.innerWidth), rig.wide, small, p);
    let e = 0;
    if (started) {
      if (introAt.current === null) introAt.current = performance.now() / 1000;
      const t = reduce ? 1 : clamp01((performance.now() / 1000 - introAt.current) / INTRO);
      e = 1 - Math.pow(1 - t, 3);
      if (t < 1) state.invalidate();
      else ready();
    }
    group.visible = started;
    group.scale.setScalar(size * scale * (0.7 + 0.3 * e));
    const yaw = rig.flat ? Math.sin(p * Math.PI * 2) * 0.6 + spin.get() * 0.25 : p * Math.PI * 2 + spin.get();
    group.rotation.set(Math.sin(p * Math.PI) * 0.15, yaw - (1 - e) * Math.PI * 0.75, 0);
    const mesh = ground.current;
    if (mesh) {
      const s = size * scale * (0.7 + 0.3 * e);
      mesh.position.set(0, -s * 0.53, 0);
      mesh.scale.set(s * Math.max(rig.foot[0], 0.5) * 1.3, s * Math.max(rig.foot[1], 0.5) * 1.3, 1);
      mesh.visible = started;
      groundMaterial.opacity = 0.42 * e * (1 - p);
      const glass = mirror.current;
      if (glass && reflection) {
        const floor = -s * 0.53;
        group.updateWorldMatrix(true, false);
        glass.matrix.makeTranslation(0, floor, 0).multiply(FLIP).multiply(TMP.makeTranslation(0, -floor, 0)).multiply(group.matrixWorld);
        glass.visible = started;
        reflection.fade(0.08 * e * (1 - p));
      }
    }
  });

  return (
    <>
      <Float enabled={!reduce} rotationIntensity={0.5} floatingRange={[-0.05, 0.05]} floatIntensity={2} speed={2}>
        <group ref={turn} visible={false}>
          <primitive object={rig.holder} />
        </group>
      </Float>
      {reflection && (
        <group ref={mirror} matrixAutoUpdate={false} visible={false}>
          <primitive object={reflection.root} />
        </group>
      )}
      {shadow && (
        <mesh ref={ground} visible={false} renderOrder={-1} material={groundMaterial} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[1, 1]} />
        </mesh>
      )}
    </>
  );
}

function Room() {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const target = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = target.texture;
    scene.environmentIntensity = 0.9;
    pmrem.dispose();
    return () => {
      scene.environment = null;
      target.dispose();
    };
  }, [gl, scene]);
  return null;
}

function Studio() {
  return (
    <Environment resolution={512} frames={1}>
      <color attach="background" args={[0.62, 0.62, 0.64]} />
      <Lightformer form="rect" intensity={2.4} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[8, 3, 1]} />
      <Lightformer form="rect" intensity={2.6} position={[-6, 0.5, 1]} rotation-y={Math.PI / 2} scale={[1.5, 9, 1]} />
      <Lightformer form="rect" intensity={2.6} position={[6, 0.5, 1]} rotation-y={-Math.PI / 2} scale={[1.5, 9, 1]} />
      <Lightformer form="rect" intensity={1.2} position={[0, 2.5, 8]} scale={[9, 1.2, 1]} />
      <Lightformer form="rect" intensity={0.8} position={[0, -2.5, 8]} scale={[9, 0.6, 1]} />
      <Lightformer form="rect" intensity={2.4} position={[-3, 2, -6]} scale={[2, 7, 1]} />
      <Lightformer form="rect" intensity={1.8} position={[4, -1, -6]} scale={[2, 5, 1]} />
      <Lightformer form="rect" color={0x1a1a1a} intensity={1} position={[0, -6, 0]} rotation-x={-Math.PI / 2} scale={[12, 6, 1]} />
    </Environment>
  );
}

export default function FloatingModelScene({ src, model, progress, spin, started, active, reduce, scale, shadow, reflect, env = "room" }: FloatingModelSceneProps) {
  const ready = useWebildHold(undefined, active);
  const webgl = canUseWebGL();
  useEffect(() => {
    if (!webgl) ready();
  }, [webgl, ready]);
  if (!webgl) return null;
  return (
    <ModelErrorBoundary fallback={null} onError={() => ready()}>
      <Canvas
        frameloop={active ? (reduce ? "demand" : "always") : "never"}
        dpr={typeof window !== "undefined" && window.innerWidth < 880 ? [1, 1.5] : [1, 2]}
        camera={{ position: [2, 0, 10], fov: 35, near: 0.1, far: 60 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.NeutralToneMapping;
          gl.toneMappingExposure = 1;
          gl.outputColorSpace = THREE.SRGBColorSpace;
        }}
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      >
        <Suspense fallback={null}>
          {env === "studio" ? <Studio /> : env === "room" ? <Room /> : <Environment files={env} />}
          <directionalLight position={[3, 6, 4]} intensity={0.6} />
          {model ? <CodeModel model={model} progress={progress} spin={spin} started={started} reduce={reduce} scale={scale} shadow={shadow} reflect={reflect} ready={ready} /> : <Model src={src ?? ""} progress={progress} spin={spin} started={started} reduce={reduce} scale={scale} shadow={shadow} reflect={reflect} ready={ready} />}
        </Suspense>
      </Canvas>
    </ModelErrorBoundary>
  );
}
