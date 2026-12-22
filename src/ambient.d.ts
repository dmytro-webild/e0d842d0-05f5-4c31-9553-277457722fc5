/* eslint-disable @typescript-eslint/no-explicit-any */
declare namespace Matter {
  export interface Vector {
    x: number;
    y: number;
  }
  export interface Body {
    position: Vector;
    angle: number;
    isSleeping: boolean;
    [key: string]: any;
  }
  export interface Constraint {
    pointA: Vector;
    [key: string]: any;
  }
  export interface Engine {
    [key: string]: any;
  }
  export interface World {
    [key: string]: any;
  }
  export interface Render {
    [key: string]: any;
  }
  export interface Runner {
    [key: string]: any;
  }
  export interface Composite {
    [key: string]: any;
  }
  export interface Mouse {
    [key: string]: any;
  }
  export interface MouseConstraint {
    [key: string]: any;
  }
  export const Engine: any;
  export const Bodies: any;
  export const Body: any;
  export const Composite: any;
  export const Constraint: any;
  export const Sleeping: any;
}

declare module "matter-js" {
  export = Matter;
}

declare module "maplibre-gl" {
  export class Map {
    constructor(options?: any);
    remove(): void;
    getContainer(): HTMLElement;
    jumpTo(target: any): void;
    flyTo(options: any): void;
    once(event: string, listener: () => void): void;
  }
  export class Marker {
    constructor(options?: any);
    setLngLat(lnglat: any): this;
    addTo(map: any): this;
  }
  export type StyleSpecification = any;
  export function setWorkerUrl(url: string): void;
  const maplibre: any;
  export default maplibre;
}

declare module "maplibre-gl/dist/maplibre-gl-worker.mjs?url" {
  const url: string;
  export default url;
}

declare module "maplibre-gl/dist/maplibre-gl.css" {
  const css: string;
  export default css;
}
