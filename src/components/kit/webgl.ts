import * as THREE from "three";

let probed: boolean | undefined;

export const canUseWebGL = () => {
  if (probed !== undefined) return probed;
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    probed = !!gl;
  } catch {
    probed = false;
  }
  return probed;
};

const ownCanvas = new WeakSet<THREE.WebGLRenderer>();

export const createRenderer = (params?: THREE.WebGLRendererParameters) => {
  if (!canUseWebGL()) return null;
  try {
    const renderer = new THREE.WebGLRenderer(params);
    if (!params?.canvas) ownCanvas.add(renderer);
    return renderer;
  } catch (error) {
    console.warn("WebGL unavailable, showing the still version", error);
    return null;
  }
};

export const releaseRenderer = (renderer: THREE.WebGLRenderer | null | undefined) => {
  if (!renderer) return;
  renderer.dispose();
  if (ownCanvas.has(renderer) || !renderer.domElement.isConnected) renderer.forceContextLoss();
};
