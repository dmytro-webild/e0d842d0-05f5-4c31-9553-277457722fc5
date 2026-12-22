declare module "*.css";
declare module "*.svg";
declare module "*.png";

declare module "matter-js";
declare module "maplibre-gl";
declare module "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
declare module "maplibre-gl/dist/maplibre-gl.css";

declare global {
  interface Window {
    __getVisualEditScript?: () => string
    __webildEditorInitialized?: boolean
  }
}

export {}
