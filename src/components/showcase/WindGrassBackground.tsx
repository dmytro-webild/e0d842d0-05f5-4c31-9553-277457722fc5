"use client";

import { useEffect, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { mountShaderStage } from "@/components/kit/shaderStage";
import { localMediaSrc } from "@/components/kit/mediaSrc";

const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

type WindGrassBackgroundProps = {
  children?: ReactNode;
  colors?: [string, string, string];
  haze?: string;
  grainSrc?: string;
  density?: number;
  className?: string;
  ariaLabel?: string;
};

const NOISE = `
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float terrain(vec2 p) {
  vec2 s = p * 0.2 + vec2(uTime * 0.011, -uTime * 0.007);
  return (noise(s) * 1.4 + noise(s * 2.1 + 7.3) * 0.6 + noise(s * 4.3 - 3.1) * 0.18 - 1.09) * 1.25;
}
float sunlit(vec2 p, float ground) {
  float e = 0.2;
  vec3 n = normalize(vec3(ground - terrain(p + vec2(e, 0.0)), e, ground - terrain(p + vec2(0.0, e))));
  return clamp((dot(n, normalize(vec3(-0.65, 0.5, 0.45))) - 0.15) / 0.7, 0.0, 1.0);
}
float dryness(vec2 p, float r) {
  return smoothstep(0.5, 0.85, noise(p * 0.32 + 11.0)) * 0.7 + r * 0.3;
}`;

const SHADE = `
uniform vec3 uShadow;
uniform vec3 uGrass;
uniform vec3 uHighlight;
uniform vec3 uHaze;
uniform float uHazeOn;
vec3 grassColor(float lit, float v, float shade, float dry) {
  vec3 col = mix(uShadow, uGrass, 0.2 + 0.8 * lit);
  col = mix(col, col * vec3(1.18, 1.08, 0.66), dry * 0.45);
  col = mix(col, uHighlight, lit * v * v * 0.6);
  return col * (0.34 + 0.66 * v) * shade;
}
vec3 atmosphere(vec3 col, float d) {
  float f = 1.0 - exp(-pow(max(d - 3.0, 0.0) * 0.065, 2.0));
  f = max(f * 0.58, smoothstep(19.5, 23.5, d) * 0.85);
  return mix(col * (1.0 - f * 0.55), mix(col, uHaze, f), uHazeOn);
}`;

const GROUND_VERTEX = `
uniform mat4 uViewProj;
uniform float uTime;
uniform vec3 uEye;
varying float vLit;
varying float vDry;
varying float vDist;
${NOISE}
void main() {
  vec2 p = position.xy;
  float ground = terrain(p);
  vLit = sunlit(p, ground);
  vDry = dryness(p, 0.5);
  vDist = distance(p, uEye.xz);
  gl_Position = uViewProj * vec4(p.x, ground, p.y, 1.0);
}`;

const GROUND_FRAGMENT = `
varying float vLit;
varying float vDry;
varying float vDist;
${SHADE}
void main() {
  gl_FragColor = vec4(atmosphere(grassColor(vLit, 0.4, 0.92, vDry), vDist), 1.0);
}`;

const VERTEX = `
attribute vec2 aRoot;
attribute vec3 aRand;
uniform mat4 uViewProj;
uniform float uTime;
uniform float uWind;
uniform vec4 uPointer;
uniform vec2 uSweep;
uniform vec3 uEye;
varying float vLit;
varying float vV;
varying float vShade;
varying float vDry;
varying float vDist;
${NOISE}
void main() {
  vec2 root = aRoot;
  float ground = terrain(root);
  vLit = sunlit(root, ground);

  float v = position.y;
  float dist = distance(root, uEye.xz);
  float h = (0.24 + aRand.x * 0.24) * (1.0 + smoothstep(8.0, 22.0, dist) * 0.35);
  float w = 0.016 * max(1.0, dist / 7.0) * (1.0 - v * 0.9);
  vec2 windDir = normalize(vec2(1.0, -0.3));
  float gust = noise(root * 0.2 - windDir * uTime * 0.85);
  float bend = uWind * (0.2 + gust * gust * 1.5) + sin(uTime * 2.1 + aRand.z * 6.2832 + root.x * 0.6) * 0.07;
  vec2 lean = windDir * bend + vec2(aRand.z - 0.5, aRand.x - 0.5) * 0.25;
  vec2 away = root - uPointer.xy;
  float fall = exp(-dot(away, away) / (uPointer.w * uPointer.w)) * uPointer.z;
  lean = mix(lean, normalize(away + 1e-4) * 1.7 + uSweep * 0.35, min(1.0, fall * 1.4));
  lean *= min(1.0, 1.7 / max(length(lean), 1e-4));

  float yaw = aRand.y * 6.2832;
  vec2 side = vec2(cos(yaw), sin(yaw));
  vec3 p;
  p.xz = root + side * position.x * w + lean * h * v * v;
  p.y = ground + h * v * (1.0 - 0.4 * min(1.0, dot(lean, lean)) * v);
  vV = v;
  vShade = 0.84 + fract(aRand.x * 7.13) * 0.26;
  vDry = dryness(root, aRand.z);
  vDist = distance(p.xz, uEye.xz);
  gl_Position = uViewProj * vec4(p, 1.0);
}`;

const FRAGMENT = `
varying float vLit;
varying float vV;
varying float vShade;
varying float vDry;
varying float vDist;
${SHADE}
void main() {
  gl_FragColor = vec4(atmosphere(grassColor(vLit, vV, vShade, vDry), vDist), 1.0);
}`;

const EYE = new THREE.Vector3(0, 1.9, 2.6);
const NEAR_Z = 1.7;
const FAR_Z = -21;

const fract = (n: number) => n - Math.floor(n);

const hash = (x: number, y: number) => {
  let a = fract(x * 123.34);
  let b = fract(y * 456.21);
  const d = a * (a + 45.32) + b * (b + 45.32);
  a += d;
  b += d;
  return fract(a * b);
};

const noise = (x: number, y: number) => {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const top = hash(ix, iy) + (hash(ix + 1, iy) - hash(ix, iy)) * ux;
  const bottom = hash(ix, iy + 1) + (hash(ix + 1, iy + 1) - hash(ix, iy + 1)) * ux;
  return top + (bottom - top) * uy;
};

const terrain = (x: number, z: number, time: number) => {
  const sx = x * 0.2 + time * 0.011;
  const sz = z * 0.2 - time * 0.007;
  return (noise(sx, sz) * 1.4 + noise(sx * 2.1 + 7.3, sz * 2.1 + 7.3) * 0.6 + noise(sx * 4.3 - 3.1, sz * 4.3 - 3.1) * 0.18 - 1.09) * 1.25;
};

const buildBlade = (levels: number[]) => {
  const position: number[] = [];
  levels.forEach((v) => position.push(-0.5, v, 0, 0.5, v, 0));
  position.push(0, 1, 0);
  const index: number[] = [];
  for (let i = 0; i < levels.length - 1; i++) {
    const a = i * 2;
    index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const top = (levels.length - 1) * 2;
  index.push(top, top + 1, top + 2);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setIndex(index);
  return geometry;
};

const scatter = (count: number, nearZ: number, farZ: number) => {
  const root = new Float32Array(count * 2);
  const rand = new Float32Array(count * 3);
  const reach = (z: number) => (EYE.z - z) * 0.364 * 1.8 + 0.5;
  const span = reach(farZ);
  let i = 0;
  while (i < count) {
    const z = farZ + Math.random() * (nearZ - farZ);
    const x = (Math.random() * 2 - 1) * span;
    if (Math.abs(x) > reach(z) || Math.random() > (5 / (EYE.z - z)) * Math.sqrt(Math.min(1, 7.5 / (EYE.z - z)))) continue;
    root.set([x, z], i * 2);
    rand.set([Math.random(), Math.random(), Math.random()], i * 3);
    i++;
  }
  return { root, rand };
};

const WindGrassBackground = ({ children, colors = ["#0b1a0d", "#2c5522", "#86b25a"], density = 1, haze, grainSrc, className, ariaLabel = "Wind grass background" }: WindGrassBackgroundProps) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const palette = colors.join(",");

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = window.innerWidth < 880;
    const total = Math.round((small ? 50000 : 120000) * density);
    const split = -5;
    const layers = [
      { geometry: buildBlade([0, 0.3, 0.58, 0.82]), count: Math.round(total * 0.34), nearZ: NEAR_Z, farZ: split },
      { geometry: buildBlade([0, 0.45, 0.78]), count: Math.round(total * 0.5), nearZ: split, farZ: FAR_Z },
    ].map(({ geometry, count, nearZ, farZ }) => {
      const { root, rand } = scatter(count, nearZ, farZ);
      geometry.setAttribute("aRoot", new THREE.InstancedBufferAttribute(root, 2));
      geometry.setAttribute("aRand", new THREE.InstancedBufferAttribute(rand, 3));
      geometry.instanceCount = count;
      return { geometry, count };
    });

    const [shadow, grass, highlight] = palette.split(",").map((hex) => new THREE.Color(hex).convertLinearToSRGB());
    const uniforms = {
      uViewProj: { value: new THREE.Matrix4() },
      uTime: { value: calm ? 24 : 0 },
      uWind: { value: calm ? 0.35 : 0.6 },
      uPointer: { value: new THREE.Vector4(0, -99, 0, 1.14) },
      uSweep: { value: new THREE.Vector2() },
      uEye: { value: EYE.clone() },
      uShadow: { value: shadow },
      uGrass: { value: grass },
      uHighlight: { value: highlight },
      uHaze: { value: new THREE.Color(haze ?? "#000000").convertLinearToSRGB() },
      uHazeOn: { value: haze ? 1 : 0 },
    };
    const material = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms, side: THREE.DoubleSide });
    const blades = layers.map(({ geometry }) => new THREE.Mesh(geometry, material));
    const groundGeometry = new THREE.PlaneGeometry(((EYE.z - FAR_Z) * 0.364 * 1.8 + 0.5) * 2, NEAR_Z - FAR_Z, 140, 110);
    groundGeometry.translate(0, (NEAR_Z + FAR_Z) / 2, 0);
    const groundMaterial = new THREE.ShaderMaterial({ vertexShader: GROUND_VERTEX, fragmentShader: GROUND_FRAGMENT, uniforms, side: THREE.DoubleSide });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    blades.forEach((blade) => (blade.frustumCulled = false));
    ground.frustumCulled = false;
    const mesh = new THREE.Group().add(ground, ...blades);

    const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 60);
    camera.position.copy(EYE);
    const ray = new THREE.Vector3();
    const hit = new THREE.Vector2(0, -99);
    const point = new THREE.Vector2(0, -99);
    const step = new THREE.Vector2();
    const sweep = new THREE.Vector2();
    let strength = 0;
    let aspect = 0;
    let slow = 0;

    const stop = mountShaderStage(host, mesh, 1.25, ({ time, delta, width, height, pointer }) => {
      const nextAspect = width / Math.max(1, height);
      if (nextAspect !== aspect) {
        aspect = nextAspect;
        camera.aspect = aspect;
        camera.fov = aspect < 1 ? 52 : 40;
        camera.updateProjectionMatrix();
        camera.lookAt(0, aspect < 1 ? 0.2 : 0.55, -8);
        camera.updateMatrixWorld();
        uniforms.uViewProj.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      }
      if (!calm) uniforms.uTime.value = time;

      slow = delta > 0.021 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 20 && layers[0].geometry.instanceCount > layers[0].count * 0.35) {
        layers.forEach((layer) => (layer.geometry.instanceCount = Math.round(layer.geometry.instanceCount * 0.8)));
        slow = 0;
      }

      let want = 0;
      if (!calm && pointer.on > 0.01) {
        ray.set((pointer.x / width) * 2 - 1, 1 - (pointer.y / height) * 2, 0.5).unproject(camera).sub(camera.position).normalize();
        const above = (t: number) => camera.position.y + ray.y * t - terrain(camera.position.x + ray.x * t, camera.position.z + ray.z * t, uniforms.uTime.value) - 0.2;
        for (let t = 0.5; t < 28; t += 0.2) {
          if (above(t) > 0) continue;
          let lo = t - 0.2;
          let hi = t;
          for (let i = 0; i < 6; i++) {
            const mid = (lo + hi) / 2;
            if (above(mid) > 0) lo = mid;
            else hi = mid;
          }
          hit.set(camera.position.x + ray.x * hi, camera.position.z + ray.z * hi);
          want = pointer.on * (1 - THREE.MathUtils.smoothstep(Math.hypot(hit.x - EYE.x, hit.y - EYE.z), 12, 20));
          break;
        }
      }
      if (want > 0 && strength < 0.03) {
        point.copy(hit);
        step.set(0, 0);
      } else if (want > 0) {
        step.subVectors(hit, point).multiplyScalar(1 - Math.exp(-delta * 12));
        step.clampLength(0, delta * 14);
        point.add(step);
      } else step.set(0, 0);
      strength += (want - strength) * (1 - Math.exp(-delta * (want > strength ? 6 : 3)));
      if (delta > 0) {
        const follow = 1 - Math.exp(-delta * 6);
        sweep.x += (THREE.MathUtils.clamp(step.x / delta, -4, 4) - sweep.x) * follow;
        sweep.y += (THREE.MathUtils.clamp(step.y / delta, -4, 4) - sweep.y) * follow;
      }
      const reach = 1.14 * THREE.MathUtils.clamp(Math.hypot(point.x - EYE.x, point.y - EYE.z) / 6, 1, 1.8);
      uniforms.uPointer.value.set(point.x, point.y, strength, reach);
      uniforms.uSweep.value.copy(sweep);
    }, small);

    return () => {
      stop?.();
      layers.forEach(({ geometry }) => geometry.dispose());
      material.dispose();
      groundGeometry.dispose();
      groundMaterial.dispose();
    };
  }, [density, palette, haze]);

  return (
    <section aria-label={ariaLabel} className={cn("relative isolate h-svh w-full overflow-hidden bg-background text-foreground", className)}>
      <div ref={hostRef} aria-hidden="true" className="pointer-events-none absolute inset-0" />
      {grainSrc ? <div aria-hidden="true" style={{ backgroundImage: `url("${localMediaSrc(grainSrc)}")` }} className="pointer-events-none absolute inset-0 bg-[length:16rem_16rem] opacity-35" /> : null}
      {children ? <div className="pointer-events-none relative z-10 h-full w-full">{children}</div> : null}
    </section>
  );
};

export default WindGrassBackground;
