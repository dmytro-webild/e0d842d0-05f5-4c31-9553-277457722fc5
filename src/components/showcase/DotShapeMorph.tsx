"use client";

import { useEffect, useRef } from "react";

export type DotShapeId = keyof typeof SHAPES;
export type DotShapeStyle = "turn" | "swarm" | "fountain";

type DotShapeMorphProps = {
  shape: DotShapeId;
  morphStyle?: DotShapeStyle;
  colors?: string[];
  fill?: number;
  ariaLabel?: string;
  className?: string;
};

type Pt = [number, number, number];
type Seg = Pt[];
type Rgb = [number, number, number];
type Pointer = { x: number; y: number; px: number; py: number; active: boolean };
type StageState = {
  width: number;
  height: number;
  dpr: number;
  cx: number;
  cy: number;
  scale: number;
  yaw: number;
  pitch: number;
  ramp: Rgb[];
  pointer: Pointer;
};
type Stage = { context: CanvasRenderingContext2D; state: StageState; readonly time: number; setColors: (colors: string[]) => void; dispose: () => void };
type Shared = { stage: Stage; current: () => DotShapeId };
type DotStyle = { count: number; select: (id: DotShapeId) => void; frame: (dt: number, time: number) => void; dispose: () => void };
type Bucket = { data: number[]; size: number };

const TAU = Math.PI * 2;
const RAMP_STEPS = 17;
const FADE = 450;
const DEFAULT_COLORS = ["#9ee7ff", "#38b6ff", "#5b6bff", "#8f5bff", "#d28bff"];

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeIn = (t: number) => t * t * t;
const clamp01 = (value: number) => Math.min(Math.max(value, 0), 1);

const curve = (steps: number, point: (t: number) => Pt): Seg => {
  const points: Seg = [];
  for (let index = 0; index <= steps; index += 1) points.push(point(index / steps));
  return points;
};

const line = (a: Pt, b: Pt, steps = 160): Seg => curve(steps, (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);

const polygon = (vertices: [number, number][], steps = 120): Seg => {
  const points: Seg = [];
  for (let index = 0; index < vertices.length; index += 1) {
    const [ax, ay] = vertices[index];
    const [bx, by] = vertices[(index + 1) % vertices.length];
    for (let step = 0; step < steps; step += 1) {
      const t = step / steps;
      points.push([ax + (bx - ax) * t, ay + (by - ay) * t, 0]);
    }
  }
  points.push([...points[0]] as Pt);
  return points;
};

const quadratic = (a: [number, number], control: [number, number], b: [number, number], steps = 200): Seg =>
  curve(steps, (t) => [(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * control[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * control[1] + t * t * b[1], 0]);

const relief = (outline: Seg, scales: number[], lift: number, centre: [number, number] = [0, 0]): Seg[] =>
  scales.map((scale) => outline.map(([x, y]): Pt => [centre[0] + (x - centre[0]) * scale, centre[1] + (y - centre[1]) * scale, (1 - scale) * lift]));

const dome = (segments: Seg[], height: number): Seg[] =>
  segments.map((segment) => segment.map(([x, y, z]): Pt => [x, y, z + height * Math.sqrt(Math.max(0, 1 - x * x - y * y))]));

const rotate = (segments: Seg[], [rx, ry, rz]: Pt): Seg[] => {
  const [cx, sx] = [Math.cos(rx), Math.sin(rx)];
  const [cy, sy] = [Math.cos(ry), Math.sin(ry)];
  const [cz, sz] = [Math.cos(rz), Math.sin(rz)];
  return segments.map((segment) =>
    segment.map(([x, y, z]): Pt => {
      const x1 = x * cz - y * sz;
      const y1 = x * sz + y * cz;
      const y2 = y1 * cx - z * sx;
      const z2 = y1 * sx + z * cx;
      return [x1 * cy + z2 * sy, y2, -x1 * sy + z2 * cy];
    }),
  );
};

const stroke = (points: [number, number][], width: number, z: number, steps = 100): Seg[] =>
  [-width / 2, 0, width / 2].map((offset) => {
    const thread: Seg = [];
    for (let index = 0; index < points.length - 1; index += 1) {
      const [ax, ay] = points[index];
      const [bx, by] = points[index + 1];
      const length = Math.hypot(bx - ax, by - ay) || 1;
      const nx = (-(by - ay) / length) * offset;
      const ny = ((bx - ax) / length) * offset;
      thread.push(...line([ax + nx, ay + ny, z], [bx + nx, by + ny, z], steps));
    }
    return thread;
  });

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const chain = (points: Pt[], steps = 40): Seg => points.slice(1).flatMap((point, index) => line(points[index], point, steps));

const path = (points: [number, number][], z = 0, steps = 40): Seg => chain(points.map(([x, y]): Pt => [x, y, z]), steps);

const arc = (cx: number, cy: number, r: number, from = 0, to = TAU, z = 0, steps = 90): Seg =>
  curve(steps, (t) => {
    const a = from + (to - from) * t;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, z];
  });

const hoop = (r: number, y = 0, steps = 120): Seg => curve(steps, (t) => [Math.cos(t * TAU) * r, y, Math.sin(t * TAU) * r]);

const cubic = (a: [number, number], c1: [number, number], c2: [number, number], b: [number, number], steps = 60): Seg =>
  curve(steps, (t) => {
    const u = 1 - t;
    return [u ** 3 * a[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t ** 3 * b[0], u ** 3 * a[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t ** 3 * b[1], 0];
  });

const move = (segments: Seg[], [dx, dy, dz]: Pt, k = 1): Seg[] => segments.map((segment) => segment.map(([x, y, z]): Pt => [x * k + dx, y * k + dy, z * k + dz]));

const BOX_EDGES = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 0],
  [4, 5],
  [5, 6],
  [6, 7],
  [7, 4],
  [0, 4],
  [1, 5],
  [2, 6],
  [3, 7],
];

const cuboid = ([x0, y0, z0]: Pt, [x1, y1, z1]: Pt, steps = 60): Seg[] => {
  const corners: Pt[] = [
    [x0, y0, z0],
    [x1, y0, z0],
    [x1, y1, z0],
    [x0, y1, z0],
    [x0, y0, z1],
    [x1, y0, z1],
    [x1, y1, z1],
    [x0, y1, z1],
  ];
  return BOX_EDGES.map(([a, b]) => line(corners[a], corners[b], steps));
};

const rounded = (w: number, h: number, r: number, cx = 0, cy = 0, z = 0): Seg => {
  const x = w / 2 - r;
  const y = h / 2 - r;
  const corners: [number, number][] = [
    [x, y],
    [-x, y],
    [-x, -y],
    [x, -y],
  ];
  const points: Seg = corners.flatMap(([px, py], quarter) => arc(cx + px, cy + py, r, (quarter * Math.PI) / 2, ((quarter + 1) * Math.PI) / 2, z, 16));
  points.push([...points[0]] as Pt);
  return points;
};

const rect = (w: number, h: number, cx = 0, cy = 0, z = 0): Seg => move([polygon([[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]], 60)], [0, 0, z])[0];

const floorRect = (w: number, d: number, cx = 0, y = 0, cz = 0): Seg =>
  chain([
    [cx - w / 2, y, cz - d / 2],
    [cx + w / 2, y, cz - d / 2],
    [cx + w / 2, y, cz + d / 2],
    [cx - w / 2, y, cz + d / 2],
    [cx - w / 2, y, cz - d / 2],
  ]);

const extrude = (outline: Seg, depth: number, links = 0): Seg[] => {
  const segments = [move([outline], [0, 0, depth / 2])[0], move([outline], [0, 0, -depth / 2])[0]];
  const every = links ? Math.max(1, Math.floor((outline.length - 1) / links)) : 0;
  if (every) for (let index = 0; index < outline.length - 1; index += every) segments.push(line([outline[index][0], outline[index][1], outline[index][2] - depth / 2], [outline[index][0], outline[index][1], outline[index][2] + depth / 2], 24));
  return segments;
};

const slab = (vertices: [number, number][], depth: number): Seg[] => [
  ...extrude(polygon(vertices, 60), depth),
  ...vertices.map(([x, y]) => line([x, y, -depth / 2], [x, y, depth / 2], 24)),
];

const barrel = (r: number, x0: number, x1: number, y = 0, z = 0): Seg[] => {
  const ring = (x: number) => curve(48, (t): Pt => [x, y + Math.cos(t * TAU) * r, z + Math.sin(t * TAU) * r]);
  return [ring(x0), ring(x1), ...[0, 1, 2, 3].map((k) => line([x0, y + Math.cos((k * Math.PI) / 2) * r, z + Math.sin((k * Math.PI) / 2) * r], [x1, y + Math.cos((k * Math.PI) / 2) * r, z + Math.sin((k * Math.PI) / 2) * r], 80))];
};

const conifer = (x: number, y: number, z: number, h: number): Seg[] => [
  line([x, y, z], [x, y + h * 0.2, z], 12),
  path(
    [
      [x - h * 0.3, y + h * 0.2],
      [x, y + h * 0.72],
      [x + h * 0.3, y + h * 0.2],
      [x - h * 0.3, y + h * 0.2],
    ],
    z,
  ),
  path(
    [
      [x - h * 0.22, y + h * 0.5],
      [x, y + h],
      [x + h * 0.22, y + h * 0.5],
    ],
    z,
  ),
];

const ridge = (x: number, z: number) =>
  1.7 * Math.exp(-(((x - 2.4) / 3) ** 2)) + 1.2 * Math.exp(-(((x + 3.6) / 2.6) ** 2)) + 0.3 * Math.sin(x * 0.8 + z * 0.9) + 0.2 * Math.cos(x * 1.7 - z) - z * 0.3;

const canvasPoint = (x: number, y: number): [number, number] => [(x - 256) / 200, (256 - y) / 200];

const ibeam = (length: number): Seg[] => {
  const b = 0.62;
  const h = 0.82;
  const t = 0.1;
  const w = 0.07;
  const profile: [number, number][] = [
    [-b / 2, -h / 2],
    [b / 2, -h / 2],
    [b / 2, -h / 2 + t],
    [w / 2, -h / 2 + t],
    [w / 2, h / 2 - t],
    [b / 2, h / 2 - t],
    [b / 2, h / 2],
    [-b / 2, h / 2],
    [-b / 2, h / 2 - t],
    [-w / 2, h / 2 - t],
    [-w / 2, -h / 2 + t],
    [-b / 2, -h / 2 + t],
  ];
  const outline = polygon(profile, 16);
  return [outline, move([outline], [0, 0, length])[0], ...[0, 1, 6, 7].map((index) => line([profile[index][0], profile[index][1], 0], [profile[index][0], profile[index][1], length], 80))];
};

const cloudOutline = (): Seg[] => {
  const circles: [number, number, number][] = [
    [-0.55, -0.05, 0.32],
    [-0.02, 0.2, 0.52],
    [0.52, -0.01, 0.36],
  ];
  const bottom = -0.37;
  const left = -0.55;
  const right = 0.52;
  const covered = (x: number, y: number, skip: number) =>
    circles.some(([cx, cy, r], index) => index !== skip && Math.hypot(x - cx, y - cy) < r - 1e-4) || (x > left && x < right && y > bottom + 1e-4 && y < -0.05);
  const segments: Seg[] = [];
  circles.forEach(([cx, cy, r], index) => {
    const runs: Seg[] = [];
    let run: Seg = [];
    const steps = 720;
    for (let step = 0; step <= steps; step += 1) {
      const angle = (step / steps) * TAU;
      const x = cx + Math.cos(angle) * r;
      const y = cy + Math.sin(angle) * r;
      if (y >= bottom - 1e-4 && !covered(x, y, index)) run.push([x, y, 0]);
      else if (run.length) {
        runs.push(run);
        run = [];
      }
    }
    if (run.length) runs.push(run);
    if (runs.length > 1) {
      const first = runs[0][0];
      const last = runs[runs.length - 1][runs[runs.length - 1].length - 1];
      if (Math.hypot(first[0] - last[0], first[1] - last[1]) < 0.01) runs[0] = [...(runs.pop() as Seg), ...runs[0]];
    }
    segments.push(...runs);
  });
  segments.push(line([left, bottom, 0], [right, bottom, 0], 200));
  return segments;
};

const SHAPES = {
  analytics() {
    const segments: Seg[] = [];
    const base = -0.7;
    const heights = [0.5, 0.78, 0.62, 1.02, 1.36];
    const width = 0.24;
    const depth = 0.24;
    const gap = 0.46;
    heights.forEach((height, index) => {
      const centre = (index - 2) * gap;
      const x0 = centre - width / 2;
      const x1 = centre + width / 2;
      const z0 = -depth / 2;
      const z1 = depth / 2;
      const top = base + height;
      const corners: Pt[] = [
        [x0, base, z0],
        [x1, base, z0],
        [x1, top, z0],
        [x0, top, z0],
        [x0, base, z1],
        [x1, base, z1],
        [x1, top, z1],
        [x0, top, z1],
      ];
      const edges = [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 0],
        [4, 5],
        [5, 6],
        [6, 7],
        [7, 4],
        [0, 4],
        [1, 5],
        [2, 6],
        [3, 7],
      ];
      edges.forEach(([a, b]) => segments.push(line(corners[a], corners[b], 120)));
      for (let step = 1; step <= 2; step += 1) {
        const x = x0 + (width * step) / 3;
        segments.push(line([x, base, z1], [x, top, z1], 140));
      }
    });
    segments.push(line([-1.2, base, 0.2], [1.2, base, 0.2], 300));
    const markers: Pt[] = heights.map((height, index) => [(index - 2) * gap, base + height + 0.24, 0.2]);
    for (let index = 0; index < markers.length - 1; index += 1) segments.push(line(markers[index], markers[index + 1], 140));
    markers.forEach(([x, y, z]) => segments.push(curve(70, (t) => [x + Math.cos(t * TAU) * 0.06, y + Math.sin(t * TAU) * 0.06, z])));
    return rotate(segments, [0.2, -0.36, 0]);
  },

  security() {
    const half = 0.78;
    const outline: Seg = [
      ...curve(180, (t) => {
        const x = -half + t * 2 * half;
        return [x, 0.78 + 0.14 * (1 - (x / half) ** 2), 0];
      }),
      ...curve(80, (t) => [half, 0.78 - t * 0.63, 0] as Pt),
      ...quadratic([half, 0.15], [0.72, -0.62], [0, -1]),
      ...quadratic([0, -1], [-0.72, -0.62], [-half, 0.15]),
      ...curve(80, (t) => [-half, 0.15 + t * 0.63, 0] as Pt),
    ];
    const check = stroke(
      [
        [-0.34, 0.02],
        [-0.08, -0.26],
        [0.4, 0.32],
      ],
      0.08,
      0.3,
    );
    return dome([...relief(outline, [1, 0.82], 0.22), ...check], 0.22);
  },

  speed() {
    const bolt = polygon(
      [
        [0.1, 1],
        [-0.5, -0.1],
        [-0.05, -0.1],
        [-0.25, -1],
        [0.5, 0.2],
        [0.05, 0.2],
        [0.35, 1],
      ],
      140,
    );
    return relief(bolt, [1, 0.68, 0.36], 0.32, [0, 0.05]);
  },

  cloud() {
    const outline = cloudOutline();
    const centre = [0, -0.02];
    const inner = outline.map((segment) => segment.map(([x, y]): Pt => [centre[0] + (x - centre[0]) * 0.8, centre[1] + (y - centre[1]) * 0.8, 0.08]));
    const arrow = [
      ...stroke(
        [
          [0, -0.2],
          [0, 0.14],
        ],
        0.06,
        0.26,
      ),
      ...stroke(
        [
          [-0.14, 0],
          [0, 0.15],
          [0.14, 0],
        ],
        0.06,
        0.26,
      ),
    ];
    return dome([...outline, ...inner, ...arrow], 0.3);
  },

  browser() {
    const outer = rounded(2, 1.6, 0.2);
    const dots = [-0.74, -0.54, -0.34].map((x) => arc(x, 0.62, 0.06, 0, TAU, 0.1, 24));
    const panes = [rounded(0.75, 0.8, 0.09, -0.385, -0.18, 0.1), rounded(0.63, 0.33, 0.08, 0.445, 0.055, 0.1), rounded(0.63, 0.36, 0.08, 0.445, -0.4, 0.1)];
    return dome([...relief(outer, [1, 0.92], 0.2), line([-1, 0.44, 0.06], [1, 0.44, 0.06], 160), ...dots, ...panes], 0.25);
  },

  code() {
    const chevron = (s: number) => stroke([canvasPoint(256 - s * 70, 140), canvasPoint(256 - s * 174, 256), canvasPoint(256 - s * 70, 372)], 0.1, 0.1);
    return dome([...chevron(1), ...chevron(-1), ...stroke([canvasPoint(292, 104), canvasPoint(220, 408)], 0.1, 0.1)], 0.3);
  },

  pen() {
    const tip = canvasPoint(256, 58);
    const right = canvasPoint(392, 258);
    const bottom = canvasPoint(256, 456);
    const left = canvasPoint(120, 258);
    const outline: Seg = [...line([...tip, 0], [...right, 0], 120), ...quadratic(right, canvasPoint(330, 370), bottom), ...quadratic(bottom, canvasPoint(182, 370), left), ...line([...left, 0], [...tip, 0], 120)];
    const [hx, hy] = canvasPoint(256, 250);
    return dome([...relief(outline, [1, 0.8], 0.2), arc(hx, hy, 0.16, 0, TAU, 0.08, 60), line([0, canvasPoint(256, 282)[1], 0.08], [0, bottom[1] + 0.06, 0.08], 80)], 0.3);
  },

  bag() {
    const body = rounded(1.52, 1.34, 0.17, 0, -0.33);
    return dome([...relief(body, [1, 0.84], 0.2), arc(0, 0.3, 0.46, 0, Math.PI, 0, 80), arc(0, 0.3, 0.36, 0, Math.PI, 0, 80)], 0.3);
  },

  server() {
    const segments: Seg[] = cuboid([-1.2, -0.86, -0.53], [1.2, 0.86, 0.53]);
    for (let unit = 0; unit < 4; unit += 1) {
      const y = (unit - 1.5) * 0.42;
      if (unit) segments.push(line([-1.2, y - 0.21, 0.53], [1.2, y - 0.21, 0.53], 120));
      for (let bay = 0; bay < 5; bay += 1) segments.push(rect(0.26, 0.14, -0.85 + bay * 0.32, y, 0.54));
      segments.push(arc(0.82, y + 0.04, 0.04, 0, TAU, 0.54, 16), arc(0.96, y + 0.04, 0.04, 0, TAU, 0.54, 16));
    }
    return rotate(segments, [0.3, -0.5, 0]);
  },

  laptop() {
    const W = 4;
    const D = 2.8;
    const T = 0.16;
    const H = 2.7;
    const lid = (x: number, y: number): Pt => [x, T + Math.cos(0.3) * y, -D / 2 + 0.05 - Math.sin(0.3) * y];
    const segments: Seg[] = [
      ...cuboid([-W / 2, 0, -D / 2], [W / 2, T, D / 2]),
      floorRect(3.4, 1.3, 0, T + 0.01, -0.55),
      floorRect(1.3, 0.75, 0, T + 0.01, 0.85),
      chain([lid(-W / 2, 0), lid(-W / 2, H), lid(W / 2, H), lid(W / 2, 0)]),
      chain([lid(-1.8, 0.3), lid(-1.8, H - 0.15), lid(1.8, H - 0.15), lid(1.8, 0.3), lid(-1.8, 0.3)]),
    ];
    return rotate(segments, [0.3, -0.7, 0]);
  },

  chip() {
    const S = 3;
    const segments: Seg[] = [rounded(S, S, 0.12), rounded(1.7, 1.7, 0.06, 0, 0, 0.12), arc(0, 0, 0.62, 0, TAU, 0.16, 80), arc(-1.05, 1.05, 0.1, 0, TAU, 0.02, 20)];
    for (let index = 0; index < 10; index += 1) {
      const t = -S / 2 + 0.25 + (index * (S - 0.5)) / 9;
      for (const s of [-1, 1]) {
        segments.push(line([s * S * 0.5, t, 0], [s * (S / 2 + 0.36), t, 0], 20), line([t, s * S * 0.5, 0], [t, s * (S / 2 + 0.36), 0], 20));
        if (index % 2) continue;
        const reach = 0.4 + ((index * 7 + (s > 0 ? 3 : 0)) % 5) * 0.18;
        const dy = t > 0 ? 0.25 : -0.25;
        const end = s * (S / 2 + 0.36 + reach);
        segments.push(path([[s * (S / 2 + 0.36), t], [end, t], [end + s * 0.3, t + dy]]), arc(end + s * 0.38, t + dy * 1.3, 0.08, 0, TAU, 0, 20));
      }
    }
    return rotate(segments, [-0.55, 0.2, 0]);
  },

  card() {
    const segments: Seg[] = [rounded(8.56, 5.4, 0.32), rounded(1.1, 0.85, 0.12, -2.6, 0.45)];
    for (const y of [0.25, 0.45, 0.65]) segments.push(line([-3.15, y, 0], [-2.05, y, 0], 40));
    segments.push(line([-2.6, 0.03, 0], [-2.6, 0.87, 0], 40));
    for (let group = 0; group < 4; group += 1) segments.push(rounded(1.5, 0.34, 0.1, -3.4 + group * 1.9 + 0.6, -0.75));
    segments.push(line([-3.6, -1.75, 0], [-0.8, -1.75, 0], 120));
    for (let k = 0; k < 4; k += 1) segments.push(arc(-1.75, 0.45, 0.18 + k * 0.16, -Math.PI / 4, Math.PI / 4, 0, 30));
    return rotate(segments, [0.35, -0.4, 0.05]);
  },

  coins() {
    const T = 0.17;
    const segments: Seg[] = [];
    const stack = (x: number, z: number, n: number) => {
      for (let index = 0; index <= n; index += 1) segments.push(move([hoop(1, 0, 120)], [x, index * T, z])[0]);
      segments.push(line([x - 1, 0, z], [x - 1, n * T, z], 30), line([x + 1, 0, z], [x + 1, n * T, z], 30));
      segments.push(move([hoop(0.7, 0, 90), hoop(0.42, 0, 60)], [x, n * T, z]).flat());
    };
    stack(-1.7, -0.6, 4);
    stack(0.4, -2.1, 7);
    const face = [arc(0, 0, 1.5, 0, TAU, 0.13, 160), arc(0, 0, 1.5, 0, TAU, -0.13, 160), arc(0, 0, 1.05, 0, TAU, 0.15, 120), arc(0, 0, 0.3, 0, TAU, 0.16, 40)];
    segments.push(...move(rotate(face, [0, -0.4, 0]), [2.1, 1.5, 0.5]));
    return rotate(segments, [0.4, 0, 0]);
  },

  candles() {
    const closes = [0, 1.1, 0.5, 2.0, 1.5, 2.9, 2.4, 4.0].map((close) => close * 0.8);
    const step = 1.3;
    const body = 0.9;
    const x0 = (-(closes.length - 1) * step) / 2;
    const segments: Seg[] = [line([x0 - 1, -1.4, 0], [-x0 + 1, -1.4, 0], 200)];
    let open = -0.6;
    closes.forEach((close, index) => {
      const x = x0 + index * step;
      const low = Math.min(open, close);
      const high = Math.max(open, close, low + 0.6);
      segments.push(line([x, high, 0], [x, high + 0.4 + (index % 3) * 0.18, 0], 30), line([x, low, 0], [x, low - 0.35 - (index % 2) * 0.2, 0], 30));
      segments.push(...cuboid([x - body / 2, low, -body / 2], [x + body / 2, high, body / 2], 40));
      open = close;
    });
    return rotate(segments, [0.15, 0.4, 0]);
  },

  bank() {
    const segments: Seg[] = [rect(2.4, 0.12, 0, -0.94, 0.3), rect(2.2, 0.1, 0, -0.83, 0.3), rect(2.0, 0.08, 0, -0.74, 0.3)];
    for (let index = 0; index < 5; index += 1) {
      const x = -0.8 + index * 0.4;
      segments.push(line([x - 0.1, -0.64, 0.3], [x - 0.09, 0.4, 0.3], 60), line([x + 0.1, -0.64, 0.3], [x + 0.09, 0.4, 0.3], 60), rect(0.26, 0.06, x, 0.43, 0.3), rect(0.26, 0.06, x, -0.67, 0.3));
    }
    segments.push(...extrude(rect(2.1, 0.16, 0, 0.54), 0.6, 4), line([-1.1, 0.64, 0.32], [1.1, 0.64, 0.32], 120));
    segments.push(...slab([[-1.1, 0.66], [1.1, 0.66], [0, 1.21]], 0.6), path([[-0.75, 0.74], [0.75, 0.74], [0, 1.08], [-0.75, 0.74]], 0.32));
    return rotate(segments, [0.12, -0.35, 0]);
  },

  safe() {
    const segments: Seg[] = [...extrude(rounded(1.7, 1.9, 0.12), 1.1, 4), rounded(1.4, 1.6, 0.08, 0, 0, 0.58)];
    segments.push(arc(0, 0.1, 0.34, 0, TAU, 0.6, 70), arc(0, 0.1, 0.42, 0, TAU, 0.62, 80));
    for (let index = 0; index < 3; index += 1) {
      const a = (index * Math.PI) / 3 + Math.PI / 2;
      segments.push(line([Math.cos(a) * 0.23, 0.1 + Math.sin(a) * 0.23, 0.66], [-Math.cos(a) * 0.23, 0.1 - Math.sin(a) * 0.23, 0.66], 30));
    }
    segments.push(...stroke([[0.55, -0.63], [0.55, -0.27]], 0.06, 0.62), line([-0.7, -1.0, 0.5], [-0.5, -1.0, 0.5], 20), line([0.5, -1.0, 0.5], [0.7, -1.0, 0.5], 20));
    return rotate(segments, [0.15, -0.45, 0]);
  },

  pills() {
    const capsule = (length: number, r: number): Seg[] => {
      const outline: Seg = [...arc(0, length / 2, r, 0, Math.PI, 0, 40), ...arc(0, -length / 2, r, Math.PI, TAU, 0, 40)];
      outline.push([...outline[0]] as Pt);
      return [outline, ...rotate([outline], [0, Math.PI / 2, 0]), hoop(r, 0, 60), hoop(r, length / 2, 60), hoop(r, -length / 2, 60)];
    };
    return [...move(rotate(capsule(1.1, 0.3), [0, 0, 1.0]), [-0.35, 0.05, 0]), ...move(rotate(capsule(1.1, 0.3), [0.3, 0, -0.55]), [0.45, -0.1, 0.35])];
  },

  cross() {
    const a = 0.58;
    const b = 1.6;
    const outline = polygon([
      [-a, b],
      [a, b],
      [a, a],
      [b, a],
      [b, -a],
      [a, -a],
      [a, -b],
      [-a, -b],
      [-a, -a],
      [-b, -a],
      [-b, a],
      [-a, a],
    ]);
    return rotate(relief(outline, [1, 0.72, 0.44], 0.4), [0.15, -0.3, 0]);
  },

  aid() {
    const segments: Seg[] = [...extrude(rounded(2.2, 1.15, 0.12), 0.8, 4), arc(0, 0.58, 0.32, 0, Math.PI, 0, 60), arc(0, 0.58, 0.22, 0, Math.PI, 0, 50), line([-1.1, 0.32, 0.41], [1.1, 0.32, 0.41], 120)];
    const c = 0.1;
    const l = 0.31;
    segments.push(move([polygon([[-c, l], [c, l], [c, c], [l, c], [l, -c], [c, -c], [c, -l], [-c, -l], [-c, -c], [-l, -c], [-l, c], [-c, c]], 30)], [0, -0.1, 0.42])[0]);
    return rotate(segments, [0.2, -0.4, 0]);
  },

  syringe() {
    const segments: Seg[] = [line([-0.22, -0.8, 0], [-0.22, 0.8, 0], 100), line([0.22, -0.8, 0], [0.22, 0.8, 0], 100), hoop(0.22, -0.8, 50), hoop(0.22, 0.8, 50), hoop(0.2, 0.4, 50)];
    for (let k = 0; k < 7; k += 1) segments.push(line([-0.06, -0.6 + k * 0.17, 0.22], [k % 2 ? 0.04 : 0.12, -0.6 + k * 0.17, 0.22], 12));
    segments.push(rounded(0.8, 0.08, 0.03, 0, 0.84), line([-0.045, 0.88, 0], [-0.045, 1.55, 0], 60), line([0.045, 0.88, 0], [0.045, 1.55, 0], 60), hoop(0.22, 1.58, 50));
    segments.push(path([[-0.22, -0.8], [-0.07, -1.0], [0.07, -1.0], [0.22, -0.8]]), line([0, -1.0, 0], [0, -1.85, 0], 60));
    return rotate(segments, [0.25, 0, -0.85]);
  },

  heart() {
    const outline: Seg = [
      ...cubic([0, -0.85], [-0.4, -0.45], [-1, -0.05], [-1, 0.38]),
      ...cubic([-1, 0.38], [-1, 0.78], [-0.62, 0.98], [-0.42, 0.98]),
      ...cubic([-0.42, 0.98], [-0.2, 0.98], [-0.05, 0.84], [0, 0.64]),
      ...cubic([0, 0.64], [0.05, 0.84], [0.2, 0.98], [0.42, 0.98]),
      ...cubic([0.42, 0.98], [0.62, 0.98], [1, 0.78], [1, 0.38]),
      ...cubic([1, 0.38], [1, -0.05], [0.4, -0.45], [0, -0.85]),
    ];
    const pulse = stroke(
      [
        [-1.25, 0.1],
        [-0.45, 0.1],
        [-0.3, 0.42],
        [-0.12, -0.3],
        [0.06, 0.62],
        [0.22, 0.1],
        [1.25, 0.1],
      ],
      0.05,
      0.34,
    );
    return dome([...relief(outline, [1, 0.8], 0.24), ...pulse], 0.25);
  },

  molecule() {
    const segments: Seg[] = [];
    const rings: [number, number, number][] = [
      [-2.1, -0.3, 0.3],
      [0, 0.25, -0.15],
      [2.1, -0.2, 0.2],
    ];
    const vertex = ([cx, cy, cz]: [number, number, number], index: number): Pt => [cx + Math.cos((index * Math.PI) / 3) * 0.62, cy + Math.sin((index * Math.PI) / 3) * 0.62, cz];
    rings.forEach((centre) => {
      for (let index = 0; index < 6; index += 1) {
        const a = vertex(centre, index);
        const b = vertex(centre, index + 1);
        segments.push(line(a, b, 40), arc(a[0], a[1], 0.09, 0, TAU, a[2], 18));
        if (index % 2 === 0) segments.push(line([centre[0] + (a[0] - centre[0]) * 0.72, centre[1] + (a[1] - centre[1]) * 0.72, a[2]], [centre[0] + (b[0] - centre[0]) * 0.72, centre[1] + (b[1] - centre[1]) * 0.72, b[2]], 30));
      }
    });
    segments.push(line(vertex(rings[0], 0), vertex(rings[1], 3), 40), line(vertex(rings[1], 0), vertex(rings[2], 3), 40));
    const sprouts: [number, number][] = [
      [0, 2],
      [0, 4],
      [1, 4],
      [1, 1],
      [2, 1],
      [2, 5],
    ];
    sprouts.forEach(([ring, index]) => {
      const a = vertex(rings[ring], index);
      const angle = (index * Math.PI) / 3;
      const b: Pt = [a[0] + Math.cos(angle) * 0.7, a[1] + Math.sin(angle) * 0.7, a[2] + 0.2];
      segments.push(line(a, b, 30), arc(b[0], b[1], ring === 1 && index === 1 ? 0.22 : 0.15, 0, TAU, b[2], 30));
    });
    return rotate(segments, [0.3, 0.45, 0]);
  },

  dna() {
    const L = 5.4;
    const R = 1.2;
    const at = (x: number, phase: number): Pt => {
      const a = (x / 3.4) * TAU + phase;
      return [x, R * Math.cos(a), R * Math.sin(a)];
    };
    const segments: Seg[] = [curve(260, (t) => at(-L / 2 + t * L, 0)), curve(260, (t) => at(-L / 2 + t * L, Math.PI))];
    for (let x = -L / 2 + 0.25; x < L / 2; x += 0.45) segments.push(line(at(x, 0), at(x, Math.PI), 30));
    return rotate(segments, [0, 0, 0.5]);
  },

  battery() {
    const segments: Seg[] = [...extrude(rounded(2.2, 1.15, 0.16), 0.36, 4), rounded(1.94, 0.89, 0.08, 0, 0, 0.18), rounded(0.2, 0.46, 0.06, 1.2, 0, 0)];
    for (let index = 0; index < 3; index += 1) segments.push(rounded(0.3, 0.6, 0.05, -0.68 + index * 0.46, 0, 0.18));
    return rotate(segments, [0.2, -0.35, 0]);
  },

  bulb() {
    const profile: [number, number][] = [
      [0.3, -0.5],
      [0.33, -0.36],
      [0.42, -0.18],
      [0.58, 0.02],
      [0.72, 0.26],
      [0.77, 0.48],
      [0.72, 0.72],
      [0.56, 0.92],
      [0.32, 1.04],
      [0, 1.08],
    ];
    const segments: Seg[] = [path(profile, 0, 24), path(profile.map(([x, y]) => [-x, y]), 0, 24), hoop(0.77, 0.48, 120), hoop(0.3, -0.5, 50)];
    for (const y of [-0.58, -0.7, -0.82]) segments.push(hoop(0.315, y, 50));
    segments.push(
      line([-0.31, -0.5, 0], [-0.29, -0.93, 0], 30),
      line([0.31, -0.5, 0], [0.29, -0.93, 0], 30),
      path([
        [-0.2, -0.93],
        [-0.08, -1.09],
        [0.08, -1.09],
        [0.2, -0.93],
      ]),
    );
    segments.push(line([-0.14, -0.5, 0], [-0.14, 0.22, 0], 40), line([0.14, -0.5, 0], [0.14, 0.22, 0], 40), path([[-0.14, 0.22], [-0.08, 0.34], [-0.03, 0.22], [0.03, 0.34], [0.08, 0.22], [0.14, 0.22]], 0, 14));
    return rotate(segments, [0.15, 0, 0]);
  },

  charger() {
    const segments: Seg[] = [...extrude(rounded(0.9, 2.1, 0.08, -0.3, 0), 0.5, 4), rect(1.2, 0.08, -0.3, -1.08), rounded(0.6, 0.5, 0.05, -0.3, 0.48, 0.25)];
    segments.push(move([polygon([[-0.24, 0.04], [-0.4, -0.22], [-0.3, -0.22], [-0.36, -0.42], [-0.18, -0.14], [-0.28, -0.14]], 30)], [0, 0, 0.26])[0]);
    segments.push(...cuboid([0.13, -0.27, 0.02], [0.35, 0.07, 0.18], 30), arc(0.42, -0.62, 0.5, -Math.PI * 0.55, Math.PI * 0.55, 0.1, 90), rounded(0.22, 0.32, 0.05, 0.92, -0.4, 0.1));
    return rotate(segments, [0.12, -0.4, 0]);
  },

  turbine() {
    const H = 9;
    const hub: Pt = [0, H + 0.35, 1.25];
    const length = 4.8;
    const blade: Seg = [
      ...quadratic([0, -0.2], [length * 0.1, -0.24], [length * 0.2, -0.42], 40),
      ...quadratic([length * 0.2, -0.42], [length * 0.6, -0.26], [length, -0.04], 80),
      ...quadratic([length, 0.05], [length * 0.55, 0.2], [length * 0.18, 0.26], 80),
      ...quadratic([length * 0.18, 0.26], [length * 0.08, 0.24], [0, 0.2], 40),
    ];
    const segments: Seg[] = [line([-0.46, 0, 0], [-0.24, H, 0], 200), line([0.46, 0, 0], [0.24, H, 0], 200), hoop(0.9, 0, 80), ...cuboid([-0.47, H - 0.12, -1.85], [0.47, H + 0.82, 0.75]), arc(0, H + 0.35, 0.45, 0, TAU, 1.0, 50)];
    for (let index = 0; index < 3; index += 1) segments.push(...move(rotate([blade], [0, 0, Math.PI / 2 + (index * TAU) / 3 + 0.3]), hub));
    return rotate(segments, [0.05, 0.35, 0]);
  },

  solar() {
    const C = 0.72;
    const G = 0.16;
    const W = 5 * C + 6 * G;
    const D = 3 * C + 4 * G;
    const on = (u: number, w: number): Pt => [u, 1.3 - w * 0.68, w * 0.73];
    const cell = (u0: number, w0: number, u1: number, w1: number) => chain([on(u0, w0), on(u1, w0), on(u1, w1), on(u0, w1), on(u0, w0)]);
    const segments: Seg[] = [cell(-W / 2, -D / 2, W / 2, D / 2)];
    for (let c = 0; c < 5; c += 1)
      for (let r = 0; r < 3; r += 1) {
        const u = -W / 2 + G + c * (C + G);
        const w = -D / 2 + G + r * (C + G);
        segments.push(cell(u, w, u + C, w + C));
      }
    for (const x of [-1.3, 1.3]) segments.push(line([x, 0, 0.75], [x, 0.62, 0.75], 30), line([x, 0, -0.75], [x, 1.95, -0.75], 60), line([x, 0, -0.95], [x, 0, 0.95], 50));
    return rotate(segments, [0.25, -0.55, 0]);
  },

  pylon() {
    const H = 6;
    const neck = H * 0.6;
    const width = (y: number) => (y <= neck ? 0.85 + ((0.26 - 0.85) * y) / neck : 0.26 * (1 - (0.5 * (y - neck)) / (H - neck)));
    const levels = [0, neck * 0.3, neck * 0.56, neck * 0.8, neck, H * 0.8, H * 0.94];
    const corners = [
      [1, 1],
      [1, -1],
      [-1, -1],
      [-1, 1],
    ];
    const at = (k: number, y: number): Pt => [corners[k % 4][0] * width(y), y, corners[k % 4][1] * width(y)];
    const segments: Seg[] = [];
    for (let index = 0; index < levels.length - 1; index += 1) {
      const a = levels[index];
      const b = levels[index + 1];
      for (let k = 0; k < 4; k += 1) segments.push(line(at(k, a), at(k, b), 30), line(at(k, a), at(k + 1, a), 20));
      for (const k of [3, 0]) segments.push(line(at(k, a), at(k + 1, b), 30), line(at(k + 1, a), at(k, b), 30));
    }
    for (let k = 0; k < 4; k += 1) segments.push(line(at(k, levels[levels.length - 1]), [0, H, 0], 20));
    for (const [y, reach] of [
      [neck, 2.0],
      [H * 0.8, 1.55],
    ]) {
      for (const sx of [-1, 1]) {
        const tip: Pt = [sx * reach, y, 0];
        for (const sz of [-1, 1]) segments.push(line([sx * width(y), y, sz * width(y)], tip, 40), line([sx * width(y + 0.6), y + 0.6, sz * width(y + 0.6)], tip, 40));
        segments.push(line(tip, [tip[0], y - 0.6, 0], 20));
      }
    }
    return rotate(segments, [0.12, -0.5, 0]);
  },

  waveform() {
    const envelope = (x: number) => 0.3 + 0.7 * Math.exp(-((x / 2.6) ** 2));
    const wave = (x: number, phase: number) => 1.25 * envelope(x) * Math.sin(x * 1.5 + phase);
    const segments: Seg[] = [];
    for (let k = 0; k < 3; k += 1) {
      const z = (k - 1) * 0.9;
      const phase = (k * TAU) / 3;
      segments.push(curve(240, (t) => [-4.2 + t * 8.4, wave(-4.2 + t * 8.4, phase), z]), line([-4.3, 0, z], [4.3, 0, z], 120));
    }
    for (let x = -4; x <= 4.01; x += 0.25) {
      const value = wave(x, TAU / 3);
      if (Math.abs(value) > 0.06) segments.push(line([x, 0, 0], [x, value, 0], 16));
    }
    return rotate(segments, [0.25, -0.4, 0]);
  },

  house() {
    const W = 4;
    const D = 3;
    const H = 2.4;
    const R = 1.6;
    const eave = W / 2 + 0.25;
    const z = D / 2 + 0.1;
    const segments: Seg[] = [...cuboid([-W / 2, 0, -D / 2], [W / 2, H, D / 2]), line([0, H + R, -z], [0, H + R, z], 80)];
    for (const sx of [-1, 1]) {
      segments.push(line([sx * eave, H - 0.15, -z], [sx * eave, H - 0.15, z], 80));
      for (const sz of [-1, 1]) segments.push(line([sx * eave, H - 0.15, sz * z], [0, H + R, sz * z], 60));
      for (let k = 1; k < 4; k += 1) {
        const t = k / 4;
        segments.push(line([sx * eave * (1 - t), H - 0.15 + (R + 0.15) * t, -z], [sx * eave * (1 - t), H - 0.15 + (R + 0.15) * t, z], 60));
      }
    }
    segments.push(rect(0.8, 1.6, -0.9, 0.8, D / 2 + 0.02), rect(0.6, 0.6, 0.5, 1.4, D / 2 + 0.02), rect(0.6, 0.6, 1.3, 1.4, D / 2 + 0.02));
    segments.push(...cuboid([0.9, 2.95, -0.8], [1.3, 3.9, -0.4], 30));
    return rotate(segments, [0.22, -0.55, 0]);
  },

  villa() {
    const segments: Seg[] = [floorRect(2.4, 1.5, 0, -0.62, 0), ...cuboid([-1.1, -0.6, -0.55], [0.4, 0, 0.55]), ...cuboid([-0.6, 0.02, -0.575], [1.2, 0.52, 0.575]), floorRect(1.95, 1.25, 0.3, 0.545, 0)];
    for (let index = 0; index < 6; index += 1) segments.push(line([-0.45 + index * 0.32, 0.02, 0.585], [-0.45 + index * 0.32, 0.52, 0.585], 30));
    for (let index = 0; index < 5; index += 1) segments.push(line([-1.05 + index * 0.27, -0.58, 0.56], [-1.05 + index * 0.27, -0.02, 0.56], 30));
    segments.push(floorRect(0.75, 0.45, 0.85, -0.6, 0.45), line([1.1, -0.6, 0.48], [1.1, 0.02, 0.48], 30));
    return rotate(segments, [0.3, -0.5, 0]);
  },

  skyline() {
    const blocks: [number, number][] = [
      [1.4, 3.4],
      [1.6, 4.8],
      [2.0, 6.4],
      [1.5, 5.2],
      [1.3, 3.8],
    ];
    const gap = 0.7;
    const total = blocks.reduce((sum, [w]) => sum + w, 0) + gap * (blocks.length - 1);
    const segments: Seg[] = [line([-total / 2 - 0.3, 0, 0.9], [total / 2 + 0.3, 0, 0.9], 200)];
    let x = -total / 2;
    blocks.forEach(([w, h], index) => {
      const cx = x + w / 2;
      const d = 1.2 + (index % 3) * 0.25;
      const z = (index % 2) * 0.2 - 0.1;
      segments.push(...cuboid([cx - w / 2, 0, z - d / 2], [cx + w / 2, h, z + d / 2], 80));
      for (let y = 0.8; y < h - 0.3; y += 0.8) segments.push(line([cx - w / 2, y, z + d / 2], [cx + w / 2, y, z + d / 2], 40));
      if (index === 2) segments.push(...cuboid([cx - w * 0.3, h, z - d * 0.3], [cx + w * 0.3, h + 0.35, z + d * 0.3], 20), line([cx, h + 0.35, z], [cx, h + 1.35, z], 30));
      x += w + gap;
    });
    return rotate(segments, [0.12, -0.3, 0]);
  },

  arch() {
    const outline: Seg = [
      ...path([
        [3, 0],
        [5, 0],
        [5, 12],
        [-5, 12],
        [-5, 0],
        [-3, 0],
        [-3, 4],
      ]),
      ...arc(0, 4, 3, Math.PI, 0, 0, 90),
      ...line([3, 4, 0], [3, 0, 0], 40),
    ];
    const segments: Seg[] = [...extrude(outline, 2.4)];
    for (const [x, y] of [
      [5, 0],
      [-5, 0],
      [5, 12],
      [-5, 12],
    ])
      segments.push(line([x, y, -1.2], [x, y, 1.2], 24));
    segments.push(rect(10.8, 0.6, 0, 12.3, 1.3), rect(10.4, 1.4, 0, 13.3, 1.25), rect(1.0, 1.3, 0, 7.5, 1.25));
    for (let index = 1; index < 8; index += 1) {
      const a = (index / 8) * Math.PI;
      segments.push(line([Math.cos(a) * 3, 4 + Math.sin(a) * 3, 1.22], [Math.cos(a) * 3.8, 4 + Math.sin(a) * 3.8, 1.22], 16));
    }
    return rotate(segments, [0.08, 0.35, 0]);
  },

  crane() {
    const H = 8;
    const J = H + 0.3;
    const segments: Seg[] = [];
    for (const [x, z] of [
      [-0.3, -0.3],
      [0.3, -0.3],
      [0.3, 0.3],
      [-0.3, 0.3],
    ])
      segments.push(line([x, 0.3, z], [x, J, z], 200));
    for (let y = 1.5; y <= H; y += 1.2) segments.push(floorRect(0.6, 0.6, 0, y, 0), line([-0.3, y - 1.2, 0.3], [0.3, y, 0.3], 30), line([0.3, y - 1.2, -0.3], [0.3, y, 0.3], 30));
    segments.push(line([-0.3, J, 0.2], [5.6, J, 0.2], 200), line([-0.3, J, -0.2], [5.6, J, -0.2], 200), line([0, J + 0.45, 0], [5.6, J + 0.45, 0], 200));
    const zig: Pt[] = [];
    for (let x = 0; x <= 5.6; x += 0.5) zig.push([x, J, 0], [x + 0.25, J + 0.45, 0]);
    segments.push(chain(zig, 12), line([-2.6, J, 0], [-0.3, J, 0], 60), ...cuboid([-2.65, J - 0.65, -0.25], [-1.95, J + 0.05, 0.25], 20));
    segments.push(line([0, J, 0], [0, J + 1.6, 0], 40), line([0, J + 1.6, 0], [5.6, J + 0.45, 0], 160), line([0, J + 1.6, 0], [-2.5, J, 0], 80), ...cuboid([0.25, J - 0.65, 0.1], [0.85, J - 0.15, 0.7], 20));
    segments.push(line([4.2, J, 0], [4.2, J - 3, 0], 80), ...cuboid([4.08, J - 3.25, -0.12], [4.32, J - 3, 0.12], 10), ...cuboid([-0.8, 0, -0.8], [0.8, 0.3, 0.8], 30));
    return rotate(segments, [0.1, -0.45, 0]);
  },

  frame() {
    const S = 6;
    const F = 3.6;
    const nx = 4;
    const nz = 3;
    const x0 = (-(nx - 1) * S) / 2;
    const z0 = (-(nz - 1) * S) / 2;
    const segments: Seg[] = [];
    for (let i = 0; i < nx; i += 1)
      for (let k = 0; k < nz; k += 1) {
        const top = (i < 3 ? 3 : 2) * F;
        segments.push(line([x0 + i * S, 0, z0 + k * S], [x0 + i * S, top, z0 + k * S], 60));
      }
    for (let floor = 1; floor <= 3; floor += 1) {
      const y = floor * F;
      const span = floor === 3 ? 3 : nx;
      for (let k = 0; k < nz; k += 1) segments.push(line([x0, y, z0 + k * S], [x0 + (span - 1) * S, y, z0 + k * S], 120));
      for (let i = 0; i < span; i += 1) segments.push(line([x0 + i * S, y, z0], [x0 + i * S, y, z0 + (nz - 1) * S], 80));
    }
    for (let i = 0; i < nx - 1; i += 1) segments.push(line([x0 + i * S, 0, -z0], [x0 + (i + 1) * S, F, -z0], 60));
    return rotate(segments, [0.25, 0.5, 0]);
  },

  beams() {
    const b = 0.62;
    const h = 0.82;
    const segments: Seg[] = [...move(rotate(ibeam(4.6), [-Math.PI / 2, 0, 0]), [0, -2.3, 0]), ...move(ibeam(3.8), [0, 1.6, h / 2 + 0.03]), ...move(rotate(ibeam(3.8), [0, Math.PI / 2, 0]), [b / 2 + 0.03, 1.6, 0])];
    segments.push(floorRect(1.3, 1.5, 0, -2.34, 0), floorRect(0.9, 1.1, 0, 2.33, 0));
    return rotate(segments, [0.3, -0.7, 0]);
  },

  blueprint() {
    const segments: Seg[] = [rect(2.6, 1.8, 0.1, 0), line([-1.52, -0.9, 0.17], [-1.52, 0.9, 0.17], 80), line([-1.18, -0.9, 0.17], [-1.18, 0.9, 0.17], 80), line([-1.35, -0.9, 0.34], [-1.35, 0.9, 0.34], 80)];
    segments.push(...move(rotate([arc(0, 0, 0.17, 0, TAU, 0, 30)], [Math.PI / 2, 0, 0]), [-1.35, -0.9, 0.17]), ...move(rotate([arc(0, 0, 0.17, 0, TAU, 0, 30)], [Math.PI / 2, 0, 0]), [-1.35, 0.9, 0.17]));
    const walls: [number, number, number, number][] = [
      [-0.9, 0.65, 1.2, 0.65],
      [-0.9, -0.65, 1.2, -0.65],
      [-0.9, -0.65, -0.9, 0.65],
      [1.2, -0.65, 1.2, 0.65],
      [0.2, 0.65, 0.2, 0.05],
      [-0.9, -0.1, -0.2, -0.1],
      [0.6, -0.1, 0.6, -0.65],
      [0.6, -0.1, 1.2, -0.1],
    ];
    walls.forEach(([ax, ay, bx, by]) => segments.push(line([ax, ay, 0.12], [bx, by, 0.12], 60)));
    segments.push(arc(0.2, 0.05, 0.28, Math.PI, Math.PI * 1.5, 0.02, 20), arc(-0.2, -0.1, 0.28, 0, Math.PI / 2, 0.02, 20), arc(0.6, -0.1, 0.28, Math.PI / 2, Math.PI, 0.02, 20));
    segments.push(line([-0.9, -0.82, 0.01], [1.2, -0.82, 0.01], 80), ...[-0.9, 0.2, 1.2].map((x) => line([x, -0.77, 0.01], [x, -0.87, 0.01], 6)));
    return rotate(segments, [-1.0, 0.25, 0]);
  },

  tree() {
    const rand = seeded(11);
    const segments: Seg[] = [];
    const leaf = (size: number): Seg =>
      curve(24, (t) => {
        const u = t <= 0.5 ? t * 2 : (1 - t) * 2;
        return [(t <= 0.5 ? 1 : -1) * 0.3 * size * Math.sin(Math.PI * u) * (1 - 0.25 * u), u * size, 0];
      });
    const grow = (p: Pt, dir: Pt, length: number, depth: number) => {
      const q: Pt = [p[0] + dir[0] * length, p[1] + dir[1] * length, p[2] + dir[2] * length];
      segments.push(line(p, q, 30));
      if (depth === 0) {
        for (let k = 0; k < 2; k += 1) segments.push(...move(rotate([leaf(0.6 * (0.75 + rand() * 0.5))], [(rand() - 0.5) * 1.6, rand() * TAU, (rand() - 0.5) * 2.4]), [q[0] + (rand() - 0.5) * 0.4, q[1] + (rand() - 0.3) * 0.3, q[2] + (rand() - 0.5) * 0.4]));
        return;
      }
      const n = depth > 2 ? 2 : 3;
      for (let k = 0; k < n; k += 1) {
        const a = (k / n) * TAU + rand() * 1.2;
        const next: Pt = [dir[0] + Math.cos(a) * 0.75, dir[1] + 0.35, dir[2] + Math.sin(a) * 0.75];
        const size = Math.hypot(...next);
        grow(q, [next[0] / size, next[1] / size, next[2] / size], length * 0.74, depth - 1);
      }
    };
    grow([0, 0, 0], [0, 1, 0], 1.7, 4);
    return rotate(segments, [0.1, -0.3, 0]);
  },

  leaf() {
    const L = 2.2;
    const half = (u: number) => 1.05 * Math.sin(Math.PI * u) ** 0.85 * (1 - 0.3 * u);
    const at = (x: number, y: number): Pt => [x, y, 0.3 * x * x + 0.35 * (y / L) ** 2];
    const yAt = (u: number) => -L + 2 * L * u;
    const segments: Seg[] = [
      curve(200, (t) => {
        const u = t <= 0.5 ? t * 2 : (1 - t) * 2;
        return at((t <= 0.5 ? 1 : -1) * half(u), yAt(u));
      }),
      curve(120, (t) => at(0, -L - 0.9 + t * (2 * L + 0.9))),
    ];
    for (let j = 1; j <= 8; j += 1) {
      const u0 = 0.06 + j * 0.1;
      const u1 = Math.min(u0 + 0.13, 0.97);
      for (const s of [1, -1]) {
        const y0 = yAt(u0);
        const y1 = yAt(u1);
        const x1 = s * half(u1) * 0.94;
        segments.push(chain([at(0, y0), at(x1 * 0.5, y0 + (y1 - y0) * 0.55), at(x1 * 0.85, y0 + (y1 - y0) * 0.88), at(x1, y1)], 16));
      }
    }
    return rotate(segments, [0.3, -0.4, -0.55]);
  },

  container() {
    const L = 6.06;
    const H = 2.59;
    const W = 2.44;
    const segments: Seg[] = cuboid([-L / 2, 0, -W / 2], [L / 2, H, W / 2], 120);
    for (let x = -L / 2 + 0.45; x < L / 2 - 0.2; x += 0.45) segments.push(line([x, 0.12, W / 2], [x, H - 0.12, W / 2], 40));
    for (const z of [-0.8, -0.28, 0, 0.28, 0.8]) segments.push(line([L / 2 + 0.01, 0.12, z], [L / 2 + 0.01, H - 0.12, z], 40));
    return rotate(segments, [0.25, -0.6, 0]);
  },

  truck() {
    const L = 4.4;
    const W = 2.44;
    const rear = -0.45 - L;
    const side = W / 2 - 0.04;
    const cab: [number, number][] = [
      [0, 0.9],
      [2.3, 0.9],
      [2.3, 2.2],
      [1.9, 3.4],
      [0, 3.4],
    ];
    const segments: Seg[] = [...cuboid([rear, 1.28, -W / 2], [-0.45, 3.87, W / 2], 100), line([rear, 0.9, side], [2.3, 0.9, side], 120), line([rear, 0.9, -side], [2.3, 0.9, -side], 120)];
    for (let x = rear + 0.5; x < -0.5; x += 0.5) segments.push(line([x, 1.4, W / 2], [x, 3.75, W / 2], 30));
    segments.push(...move([polygon(cab, 40)], [0, 0, side]), ...move([polygon(cab, 40)], [0, 0, -side]), ...cab.map(([x, y]) => line([x, y, -side], [x, y, side], 30)));
    segments.push(path([[0.88, 2.3], [1.9, 2.3], [1.9, 2.95], [1.78, 3.2], [0.88, 3.2], [0.88, 2.3]], side + 0.01));
    for (const y of [1.35, 1.6, 1.85]) segments.push(line([2.31, y, -0.7], [2.31, y, 0.7], 30));
    for (const x of [1.55, rear + 0.9, rear + 2.1])
      for (const s of [-1, 1]) segments.push(arc(x, 0.6, 0.55, 0, TAU, s * (W / 2 + 0.02), 50), arc(x, 0.6, 0.28, 0, TAU, s * (W / 2 + 0.04), 30));
    return rotate(segments, [0.15, -0.55, 0]);
  },

  pallet() {
    const segments: Seg[] = [floorRect(2.4, 2.0, 0, 0, 0), floorRect(2.4, 2.0, 0, 0.4, 0), line([-1.2, 0, 1], [-1.2, 0.4, 1], 10), line([1.2, 0, 1], [1.2, 0.4, 1], 10), line([1.2, 0, -1], [1.2, 0.4, -1], 10)];
    for (const x of [-1.05, 0, 1.05]) segments.push(rect(0.2, 0.2, x, 0.22, 1));
    const crates: [number, number, number][] = [
      [-0.6, 0.4, -0.45],
      [0.55, 0.4, -0.45],
      [-0.6, 0.4, 0.5],
      [0.55, 0.4, 0.5],
      [0, 1.2, 0],
    ];
    crates.forEach(([x, y, z]) => segments.push(...cuboid([x - 0.48, y, z - 0.4], [x + 0.48, y + 0.8, z + 0.4], 40), line([x - 0.48, y + 0.4, z + 0.4], [x + 0.48, y + 0.4, z + 0.4], 30)));
    return rotate(segments, [0.35, -0.6, 0]);
  },

  parcel() {
    const W = 1.8;
    const H = 1.25;
    const D = 1.35;
    const front = D / 2 + 0.01;
    const segments: Seg[] = cuboid([-W / 2, -H / 2, -D / 2], [W / 2, H / 2, D / 2], 80);
    for (const x of [-0.15, 0.15])
      segments.push(
        chain([
          [x, H / 2 - 0.42, D / 2],
          [x, H / 2, D / 2],
          [x, H / 2, -D / 2],
          [x, H / 2 - 0.42, -D / 2],
        ]),
      );
    segments.push(rect(0.62, 0.42, -0.46, -0.2, front));
    for (let k = 0; k < 3; k += 1) segments.push(line([-0.73 + k * 0.05, -0.08 - k * 0.09, front], [-0.29 - k * 0.05, -0.08 - k * 0.09, front], 20));
    for (let bar = 0; bar < 9; bar += 1) segments.push(line([0.28 + bar * 0.05, -0.41, front], [0.28 + bar * 0.05, -0.19, front], 10));
    for (const x of [0.36, 0.62]) segments.push(line([x, 0.09, front], [x, 0.27, front], 10), path([[x - 0.07, 0.27], [x + 0.07, 0.27], [x, 0.36], [x - 0.07, 0.27]], front, 8));
    return rotate(segments, [0.35, -0.55, 0]);
  },

  ship() {
    const segments: Seg[] = slab(
      [
        [-1.5, -0.5],
        [1.1, -0.5],
        [1.75, 0.22],
        [1.3, 0.12],
        [-1.65, 0.12],
      ],
      0.7,
    );
    [2, 3, 3, 2, 3, 2].forEach((n, index) => {
      for (let tier = 0; tier < n; tier += 1) segments.push(rect(0.32, 0.2, -0.75 + index * 0.36, 0.23 + tier * 0.22, 0.3));
    });
    segments.push(...cuboid([-1.47, 0.12, -0.3], [-1.13, 1.12, 0.3], 40), line([-1.52, 1.13, 0.37], [-0.96, 1.13, 0.37], 20), ...cuboid([-1.49, 1.16, -0.08], [-1.35, 1.5, 0.08], 10));
    for (let k = 0; k < 4; k += 1) segments.push(line([-1.47, 0.36 + k * 0.18, 0.31], [-1.13, 0.36 + k * 0.18, 0.31], 10));
    return rotate(segments, [0.2, -0.5, 0]);
  },

  plane() {
    const r = 0.2;
    const segments: Seg[] = [...barrel(r, -1.2, 1.2)];
    for (let k = 0; k < 4; k += 1) {
      const a = (k * Math.PI) / 2;
      segments.push(curve(30, (t) => [1.2 + 0.34 * Math.sin((t * Math.PI) / 2), Math.cos(a) * r * Math.cos((t * Math.PI) / 2), Math.sin(a) * r * Math.cos((t * Math.PI) / 2)]), line([-1.2, Math.cos(a) * r, Math.sin(a) * r], [-1.9, 0.04, 0], 40));
    }
    for (const s of [-1, 1]) {
      segments.push(
        chain([
          [0.4, -0.06, 0],
          [-0.2, -0.06, 0],
          [-0.7, -0.06, s * 1.55],
          [-0.5, -0.06, s * 1.55],
          [0.4, -0.06, 0],
        ]),
        chain([
          [-1.45, 0.08, 0],
          [-1.75, 0.08, 0],
          [-1.95, 0.08, s * 0.6],
          [-1.82, 0.08, s * 0.6],
          [-1.45, 0.08, 0],
        ]),
        ...barrel(0.09, -0.16, 0.26, -0.17, s * 0.62),
      );
    }
    segments.push(
      path([
        [-1.35, 0.15],
        [-1.8, 0.15],
        [-1.95, 0.78],
        [-1.75, 0.78],
        [-1.35, 0.15],
      ]),
    );
    return rotate(segments, [0.45, -0.55, 0]);
  },

  engine() {
    const profile: [number, number][] = [
      [1.2, 0],
      [1.42, 0.1],
      [1.46, 0.6],
      [1.42, 2.4],
      [1.25, 3.4],
      [1.05, 3.8],
    ];
    const at = (radius: number, s: number, a: number): Pt => [s, radius * Math.cos(a), radius * Math.sin(a)];
    const ring = (radius: number, s: number) => curve(80, (t) => at(radius, s, t * TAU));
    const segments: Seg[] = [ring(1.2, 0), ring(1.46, 0.6), ring(1.25, 3.4), ring(1.05, 3.8), ring(0.38, 0.75), ring(0.48, 4.0)];
    for (let k = 0; k < 6; k += 1) {
      const a = (k * TAU) / 6;
      segments.push(chain(profile.map(([radius, s]) => at(radius, s, a)), 30), line([0, 0, 0], at(0.38, 0.75, a), 20), line(at(0.48, 4.0, a), [5.4, 0, 0], 30));
    }
    for (let k = 0; k < 22; k += 1) {
      const a = (k * TAU) / 22;
      segments.push(line(at(0.38, 0.9, a), at(1.14, 0.98, a + 0.25), 24));
    }
    segments.push(path([[0.8, 1.46], [3.6, 1.42], [3.6, 2.26], [0.8, 2.26], [0.8, 1.46]]));
    return rotate(segments, [0.15, 0.75, 0]);
  },

  car() {
    const z = 0.85;
    const profile: Seg = [
      ...path([
        [-2.3, 0.3],
        [-2.3, 0.62],
        [-2.0, 0.8],
        [-1.4, 1.18],
        [-0.8, 1.31],
        [-0.1, 1.25],
        [0.4, 1.0],
        [0.62, 0.82],
        [1.9, 0.72],
        [2.26, 0.55],
        [2.26, 0.3],
        [1.75, 0.3],
      ]),
      ...arc(1.3, 0.3, 0.45, 0, Math.PI, 0, 40),
      ...line([0.85, 0.3, 0], [-0.71, 0.3, 0], 40),
      ...arc(-1.16, 0.3, 0.45, 0, Math.PI, 0, 40),
      ...line([-1.61, 0.3, 0], [-2.3, 0.3, 0], 20),
    ];
    const window = path([
      [-1.75, 0.86],
      [-1.3, 1.12],
      [-0.75, 1.22],
      [-0.15, 1.17],
      [0.35, 0.92],
      [0.45, 0.86],
      [-1.75, 0.86],
    ]);
    const segments: Seg[] = [];
    for (const s of [-1, 1]) {
      segments.push(...move([profile], [0, 0, s * z]), ...move([window], [0, 0, s * (z + 0.01)]), line([-0.5, 0.86, s * (z + 0.01)], [-0.45, 1.23, s * (z + 0.01)], 16));
      for (const x of [1.3, -1.16]) segments.push(arc(x, 0.3, 0.36, 0, TAU, s * (z + 0.02), 50), arc(x, 0.3, 0.2, 0, TAU, s * (z + 0.03), 30));
    }
    for (const [x, y] of [
      [2.26, 0.55],
      [2.26, 0.3],
      [0.62, 0.82],
      [-0.1, 1.25],
      [-1.4, 1.18],
      [-2.3, 0.62],
      [-2.3, 0.3],
    ])
      segments.push(line([x, y, -z], [x, y, z], 40));
    return rotate(segments, [0.12, -0.6, 0]);
  },

  wheel() {
    const segments: Seg[] = [arc(0, 0, 1, 0, TAU, 0.37, 140), arc(0, 0, 1, 0, TAU, -0.37, 140), arc(0, 0, 0.74, 0, TAU, 0.37, 110), arc(0, 0, 0.18, 0, TAU, 0.3, 30), arc(0, 0, 0.58, 0, TAU, -0.2, 90)];
    for (let k = 0; k < 24; k += 1) {
      const a = (k * TAU) / 24;
      segments.push(line([Math.cos(a), Math.sin(a), -0.37], [Math.cos(a + 0.08), Math.sin(a + 0.08), 0.37], 16));
    }
    for (let k = 0; k < 10; k += 1) {
      const a = (k * TAU) / 10;
      for (const offset of [-0.07, 0.07]) segments.push(line([Math.cos(a + offset * 2) * 0.18, Math.sin(a + offset * 2) * 0.18, 0.3], [Math.cos(a + offset) * 0.72, Math.sin(a + offset) * 0.72, 0.34], 24));
    }
    segments.push(...move(rotate([rounded(0.3, 0.42, 0.08)], [0, 0, 0.8]), [0.38, 0.4, -0.2]));
    return rotate(segments, [0.1, 0.65, 0]);
  },

  steering() {
    const segments: Seg[] = [arc(0, 0, 0.89, 0, TAU, 0, 120), arc(0, 0, 1.11, 0, TAU, 0, 140), arc(0, 0, 1, 0, TAU, 0.11, 130), arc(0, 0, 0.3, 0, TAU, 0.1, 40), arc(0, -0.05, 0.2, 0, TAU, 0.14, 30)];
    for (const s of [-1, 1]) segments.push(...move(rotate([rounded(0.75, 0.16, 0.06)], [0, 0, s * 0.18]), [s * 0.62, -0.12, 0.04]));
    segments.push(rounded(0.16, 0.7, 0.06, 0, -0.62, 0.04));
    return rotate(segments, [-0.45, 0, 0]);
  },

  key() {
    const body: Seg = [
      ...line([-0.45, -0.95, 0], [0.45, -0.95, 0], 60),
      ...quadratic([0.45, -0.95], [0.6, -0.95], [0.6, -0.75], 20),
      ...line([0.6, -0.75, 0], [0.55, 0.55, 0], 80),
      ...quadratic([0.55, 0.55], [0.5, 0.9], [0, 0.9], 30),
      ...quadratic([0, 0.9], [-0.5, 0.9], [-0.55, 0.55], 30),
      ...line([-0.55, 0.55, 0], [-0.6, -0.75, 0], 80),
      ...quadratic([-0.6, -0.75], [-0.6, -0.95], [-0.45, -0.95], 20),
    ];
    const segments: Seg[] = [...relief(body, [1, 0.86], 0.2), arc(0, 1.18, 0.41, 0, TAU, 0, 80), arc(0, 1.18, 0.31, 0, TAU, 0, 70), arc(0, 0.86, 0.1, 0, TAU, 0.02, 24), line([-0.2, -0.68, 0.06], [0.2, -0.68, 0.06], 30)];
    for (let index = 0; index < 3; index += 1) segments.push(arc(0, 0.42 - index * 0.42, 0.15, 0, TAU, 0.06, 40));
    return rotate(segments, [0, 0.3, -0.35]);
  },

  dial() {
    const segments: Seg[] = [arc(0, 0, 0.6, 0, TAU, 0, 120), arc(0, 0, 0.84, 0, TAU, 0, 140), arc(0, 0, 0.72, 0, TAU, 0.12, 130), arc(0, 0, 1.12, 0, TAU, 0, 160)];
    for (let k = 0; k < 60; k += 1) {
      const a = (k / 60) * TAU;
      const reach = k % 5 ? 0.06 : 0.14;
      segments.push(line([Math.cos(a) * 0.92, Math.sin(a) * 0.92, 0], [Math.cos(a) * (0.92 + reach), Math.sin(a) * (0.92 + reach), 0], 6));
    }
    return rotate(segments, [0.5, 0, 0]);
  },

  sun() {
    const segments: Seg[] = [arc(0, 0, 0.5, 0, TAU, 0, 90), arc(0, 0, 0.36, 0, TAU, 0.05, 70)];
    for (let index = 0; index < 12; index += 1) {
      const a = (index / 12) * TAU;
      const reach = index % 2 ? 0.22 : 0.34;
      segments.push(...stroke([[Math.cos(a) * 0.66, Math.sin(a) * 0.66], [Math.cos(a) * (0.66 + reach), Math.sin(a) * (0.66 + reach)]], 0.05, 0, 20));
    }
    return dome(segments, 0.3);
  },

  globe() {
    const point = (lat: number, lon: number, r = 1): Pt => [r * Math.cos(lat) * Math.cos(lon), r * Math.sin(lat), r * Math.cos(lat) * Math.sin(lon)];
    const segments: Seg[] = [-1, -0.5, 0, 0.5, 1].map((lat) => hoop(Math.cos(lat), Math.sin(lat), 140));
    for (let k = 0; k < 8; k += 1) segments.push(curve(90, (t) => point(Math.PI * (t - 0.5), (k * Math.PI) / 4)));
    const routes = [
      [0.5, 0.2, -0.3, 1.5],
      [0.9, 2.2, 0.2, 0.8],
      [-0.5, -0.4, 0.4, -1.6],
      [0.1, 1.2, -0.7, 2.6],
    ];
    routes.forEach(([lat1, lon1, lat2, lon2]) => {
      const a = point(lat1, lon1);
      const b = point(lat2, lon2);
      segments.push(
        curve(80, (t) => {
          const p: Pt = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
          const k = (1 + Math.sin(t * Math.PI) * 0.22) / (Math.hypot(...p) || 1);
          return [p[0] * k, p[1] * k, p[2] * k];
        }),
      );
    });
    return rotate(segments, [0.3, 0, 0.25]);
  },

  planet() {
    const segments: Seg[] = [-1.1, -0.7, -0.3, 0.1, 0.5, 0.9].map((lat) => hoop(Math.cos(lat), Math.sin(lat), 120));
    segments.push(hoop(1.55, 0, 180), hoop(1.85, 0, 200), hoop(2.3, 0, 240), ...rotate([hoop(0.16, 0, 30)], [Math.PI / 2, 0, 0]).map((segment) => segment.map(([x, y, z]): Pt => [x + 2.4, y + 0.3, z + 0.6])));
    return rotate(segments, [0.42, 0, -0.28]);
  },

  orbit() {
    const segments: Seg[] = [-0.9, -0.45, 0, 0.45, 0.9].map((lat) => hoop(0.95 * Math.cos(lat), 0.95 * Math.sin(lat), 100));
    segments.push(...rotate([hoop(0.95, 0, 100)], [Math.PI / 2, 0, 0]), ...rotate([hoop(0.95, 0, 100)], [Math.PI / 2, Math.PI / 2, 0]));
    segments.push(...rotate([hoop(1.3, 0, 160)], [0.35, 0, 0]), ...rotate([hoop(1.55, 0, 180)], [-0.5, 0, 0.6]), ...rotate([hoop(1.8, 0, 200)], [0.15, 0, -0.9]));
    return segments;
  },

  torus() {
    const R = 1.6;
    const r = 0.7;
    const at = (u: number, v: number): Pt => [(R + r * Math.cos(v)) * Math.cos(u), r * Math.sin(v), (R + r * Math.cos(v)) * Math.sin(u)];
    const segments: Seg[] = [];
    for (let k = 0; k < 18; k += 1) segments.push(curve(40, (t) => at((k / 18) * TAU, t * TAU)));
    for (const v of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) segments.push(curve(180, (t) => at(t * TAU, v)));
    return rotate(segments, [0.9, 0, 0.2]);
  },

  knot() {
    const segments: Seg[] = [0, TAU / 3, (2 * TAU) / 3].map((theta) =>
      curve(600, (t) => {
        const a = t * TAU;
        const r = 2 + Math.cos(3 * a);
        const radial: Pt = [Math.cos(2 * a), Math.sin(2 * a), 0];
        return [r * radial[0] + 0.32 * Math.cos(theta) * radial[0], r * radial[1] + 0.32 * Math.cos(theta) * radial[1], -Math.sin(3 * a) * 1.2 + 0.32 * Math.sin(theta)];
      }),
    );
    return rotate(segments, [0.3, 0.2, 0]);
  },

  galaxy() {
    const segments: Seg[] = [hoop(1.25, 0, 120), hoop(3.1, 0, 220), hoop(0.35, 0, 40)];
    for (const arm of [0, Math.PI])
      for (const offset of [-0.14, 0, 0.14])
        segments.push(
          curve(160, (t) => {
            const r = 0.25 + t * 3.95;
            const a = arm + r * 1.35 + offset * (1 + r * 0.3);
            return [Math.cos(a) * r, 0, Math.sin(a) * r];
          }),
        );
    return rotate(segments, [1.0, 0, 0.3]);
  },

  icosahedron() {
    const f = (1 + Math.sqrt(5)) / 2;
    const vertices: Pt[] = [];
    for (const a of [-1, 1]) for (const b of [-f, f]) vertices.push([0, a, b], [a, b, 0], [b, 0, a]);
    const segments: Seg[] = [];
    vertices.forEach((a, i) =>
      vertices.forEach((b, j) => {
        if (j > i && Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) - 2) < 0.01) segments.push(line(a, b, 60));
      }),
    );
    return rotate(segments, [0.4, 0.5, 0]);
  },

  crystals() {
    const list = [
      [0, 0, 0.42, 2.6],
      [0.55, -0.35, 0.3, 1.8],
      [-0.6, -0.25, 0.32, 1.9],
      [0.3, 0.6, 0.24, 1.4],
      [-0.35, 0.55, 0.22, 1.3],
      [0.95, 0.15, 0.2, 1.1],
      [-1, 0.2, 0.18, 1.0],
    ];
    const segments: Seg[] = [];
    list.forEach(([dx, dz, r, h]) => {
      const ring = (y: number, radius: number): Pt[] => Array.from({ length: 7 }, (_, index): Pt => [Math.cos((index * TAU) / 6) * radius, y, Math.sin((index * TAU) / 6) * radius]);
      const base = ring(0, r * 1.08);
      const top = ring(h, r);
      const tip: Pt = [0, h + r * 1.7, 0];
      const parts: Seg[] = [chain(base, 20), chain(top, 20)];
      for (let index = 0; index < 6; index += 1) parts.push(line(base[index], top[index], 40), line(top[index], tip, 20));
      segments.push(...move(rotate(parts, [dz * 0.55, 0, -dx * 0.55]), [dx * 0.35, 0, dz * 0.35]));
    });
    return rotate(segments, [0.15, 0.3, 0]);
  },

  cube() {
    const face: Seg[] = [];
    for (let a = -1; a <= 1; a += 1) for (let b = -1; b <= 1; b += 1) face.push(rounded(0.86, 0.86, 0.16, a, b, 1.5));
    return rotate([...face, ...rotate(face, [-Math.PI / 2, 0, 0]), ...rotate(face, [0, Math.PI / 2, 0])], [0.55, -0.65, 0]);
  },

  lattice() {
    const segments: Seg[] = [...cuboid([-0.3, -0.3, -0.3], [0.3, 0.3, 0.3], 20)];
    for (const u of [-1, 0, 1])
      for (const w of [-1, 0, 1]) segments.push(line([-1, u, w], [1, u, w], 60), line([u, -1, w], [u, 1, w], 60), line([u, w, -1], [u, w, 1], 60));
    return rotate(segments, [0.45, 0.6, 0]);
  },

  network() {
    const rand = seeded(7);
    const nodes: Pt[] = Array.from({ length: 26 }, (_, index): Pt => {
      const y = 1 - ((index + 0.5) / 26) * 2;
      const ring = Math.sqrt(1 - y * y);
      const a = index * 2.39996;
      const r = 1 + rand() * 0.35;
      return [Math.cos(a) * ring * r, y * r, Math.sin(a) * ring * r];
    });
    const segments: Seg[] = [];
    const seen = new Set<string>();
    nodes.forEach((a, i) => {
      nodes
        .map((b, j) => [Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), j])
        .sort((p, q) => p[0] - q[0])
        .slice(1, 4)
        .forEach(([, j]) => {
          const key = i < j ? `${i}-${j}` : `${j}-${i}`;
          if (seen.has(key)) return;
          seen.add(key);
          segments.push(line(a, nodes[j], 40));
        });
      segments.push(arc(a[0], a[1], 0.06, 0, TAU, a[2], 16));
    });
    return segments;
  },

  wave() {
    const height = (x: number, z: number) => Math.sin(x * 1.3) * 0.32 + Math.cos(z * 1.7 + x * 0.6) * 0.26;
    const segments: Seg[] = [];
    for (let row = 0; row < 7; row += 1) {
      const z = -2 + (row * 4) / 6;
      segments.push(curve(140, (t) => [-3.2 + t * 6.4, height(-3.2 + t * 6.4, z), z]));
    }
    for (let col = 0; col < 9; col += 1) {
      const x = -3.2 + col * 0.8;
      segments.push(curve(80, (t) => [x, height(x, -2 + t * 4), -2 + t * 4]));
    }
    return rotate(segments, [0.55, 0, 0]);
  },

  hills() {
    const W = 9;
    const k = 14 / W;
    const rows = [-2.4, -1.2, 0, 1.2];
    const segments: Seg[] = rows.map((z) => curve(140, (t) => [-W / 2 + t * W, ridge((-W / 2 + t * W) * k, z), z]));
    for (let index = 0; index < 9; index += 1) {
      const x = -W / 2 + 0.6 + (index + 0.5) * ((W - 1.2) / 9) + Math.sin(index * 12.9) * 0.15;
      const z = rows[rows.length - 1 - (index % 3)] - 0.2;
      segments.push(...conifer(x, ridge(x * k, z), z, 1.25 * (0.8 + 0.4 * ((Math.sin(index * 7.3) + 1) / 2))));
    }
    return rotate(segments, [0.3, 0, 0]);
  },

  grove() {
    const lift = (r: number) => 1.5 * Math.exp(-((r / 2.2) ** 2));
    const segments: Seg[] = [];
    for (let k = 0; k <= 6; k += 1) {
      const r = 3 * (1 - k / 7);
      segments.push(hoop(r, lift(r), 160));
    }
    segments.push(...conifer(0, lift(0) - 0.1, 0, 3.8));
    const trees: [number, number, number][] = [
      [1.5, 0.5, 2.0],
      [-1.45, 0.8, 1.9],
      [0.4, 1.9, 1.5],
      [-0.6, -1.6, 1.8],
      [1.4, -1.3, 1.5],
      [-2.2, -0.3, 1.3],
      [2.4, 1.1, 1.1],
      [-1.7, 2.0, 1.0],
    ];
    trees.forEach(([x, z, h]) => segments.push(...conifer(x, lift(Math.hypot(x, z)) - 0.05, z, h)));
    return rotate(segments, [0.35, 0, 0]);
  },
} satisfies Record<string, () => Seg[]>;

const normalise = (segments: Seg[]): Seg[] => {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  segments.forEach((segment) =>
    segment.forEach((point) =>
      point.forEach((value, axis) => {
        min[axis] = Math.min(min[axis], value);
        max[axis] = Math.max(max[axis], value);
      }),
    ),
  );
  const centre = min.map((value, axis) => (value + max[axis]) / 2);
  let reach = 0;
  segments.forEach((segment) =>
    segment.forEach((point) => {
      reach = Math.max(reach, Math.hypot(point[0] - centre[0], point[1] - centre[1], point[2] - centre[2]));
    }),
  );
  return segments.map((segment) => segment.map((point): Pt => [(point[0] - centre[0]) / reach, (point[1] - centre[1]) / reach, (point[2] - centre[2]) / reach]));
};

const resample = (segments: Seg[], count: number): Float32Array => {
  const tables = segments.map((segment) => {
    const lengths = [0];
    for (let index = 1; index < segment.length; index += 1) {
      const [ax, ay, az] = segment[index - 1];
      const [bx, by, bz] = segment[index];
      lengths.push(lengths[index - 1] + Math.hypot(bx - ax, by - ay, bz - az));
    }
    return lengths;
  });
  const totals = tables.map((lengths) => lengths[lengths.length - 1]);
  const total = totals.reduce((sum, value) => sum + value, 0);
  const positions = new Float32Array(count * 3);
  let segmentIndex = 0;
  let offset = 0;
  for (let index = 0; index < count; index += 1) {
    let distance = ((index + 0.5) / count) * total;
    while (segmentIndex < segments.length - 1 && distance > offset + totals[segmentIndex]) {
      offset += totals[segmentIndex];
      segmentIndex += 1;
    }
    distance -= offset;
    const lengths = tables[segmentIndex];
    const segment = segments[segmentIndex];
    let low = 0;
    let high = lengths.length - 1;
    while (low < high - 1) {
      const middle = (low + high) >> 1;
      if (lengths[middle] < distance) low = middle;
      else high = middle;
    }
    const span = lengths[high] - lengths[low] || 1;
    const t = clamp01((distance - lengths[low]) / span);
    const a = segment[low];
    const b = segment[high];
    positions[index * 3] = a[0] + (b[0] - a[0]) * t;
    positions[index * 3 + 1] = a[1] + (b[1] - a[1]) * t;
    positions[index * 3 + 2] = a[2] + (b[2] - a[2]) * t;
  }
  return positions;
};

const createProjector = (distance = 3.4) => {
  let cy = 1;
  let sy = 0;
  let cp = 1;
  let sp = 0;
  return {
    setView(yaw: number, pitch: number) {
      cy = Math.cos(yaw);
      sy = Math.sin(yaw);
      cp = Math.cos(pitch);
      sp = Math.sin(pitch);
    },
    project(x: number, y: number, z: number, state: StageState, out: number[]) {
      const x1 = x * cy + z * sy;
      const z1 = -x * sy + z * cy;
      const y2 = y * cp - z1 * sp;
      const z2 = y * sp + z1 * cp;
      const f = distance / (distance - z2);
      out[0] = state.cx + x1 * f * state.scale;
      out[1] = state.cy - y2 * f * state.scale;
      out[2] = clamp01((z2 + 1) / 2);
      out[3] = f;
      return out;
    },
  };
};

const sizeUnit = (state: StageState) => Math.min(Math.max(state.scale / 260, 0.7), 1.2);

const createRepel = (count: number, radius = 96, strength = 26) => {
  const offsetX = new Float32Array(count);
  const offsetY = new Float32Array(count);
  const lift = new Float32Array(count);
  let ease = 0;
  let reach = radius;
  let push = strength;
  return {
    begin(dt: number, state: StageState) {
      ease = 1 - Math.exp(-dt / 140);
      reach = radius * sizeUnit(state);
      push = strength * sizeUnit(state);
    },
    apply(index: number, x: number, y: number, pointer: Pointer, out: number[]) {
      let goalX = 0;
      let goalY = 0;
      let goalLift = 0;
      if (pointer.active) {
        const dx = x - pointer.px;
        const dy = y - pointer.py;
        const distance = Math.hypot(dx, dy);
        if (distance < reach && distance > 0.01) {
          const falloff = (1 - distance / reach) ** 2;
          goalX = (dx / distance) * falloff * push;
          goalY = (dy / distance) * falloff * push;
          goalLift = falloff;
        }
      }
      offsetX[index] += (goalX - offsetX[index]) * ease;
      offsetY[index] += (goalY - offsetY[index]) * ease;
      lift[index] += (goalLift - lift[index]) * ease;
      out[0] = x + offsetX[index];
      out[1] = y + offsetY[index];
      out[2] = lift[index];
      return out;
    },
  };
};

const createTraits = (count: number, looseShare: number) => {
  const jitter = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const phase = new Float32Array(count);
  for (let index = 0; index < count; index += 1) {
    const loose = Math.random() < looseShare ? 6 : 1;
    const u = Math.random() * 2 - 1;
    const angle = Math.random() * TAU;
    const radius = Math.cbrt(Math.random()) * loose;
    const ring = Math.sqrt(1 - u * u);
    jitter[index * 3] = ring * Math.cos(angle) * radius;
    jitter[index * 3 + 1] = ring * Math.sin(angle) * radius;
    jitter[index * 3 + 2] = u * radius;
    size[index] = 0.7 + Math.random() * 0.8;
    phase[index] = Math.random() * TAU;
  }
  return { jitter, size, phase };
};

const dotWobble = (time: number, phase: number) => Math.sin(time * 0.0011 + phase) * 0.006;

const gradientPosition = (state: StageState, x: number, y: number, time: number) => {
  const t = 0.5 + ((x - state.cx) * 0.8 + (y - state.cy) * 0.6) / (state.scale * 2.4) + Math.sin(time * 0.00025) * 0.06;
  return clamp01(t);
};

const rgba = ([r, g, b]: Rgb, alpha: number) => `rgba(${r}, ${g}, ${b}, ${alpha})`;

const fillDots = (context: CanvasRenderingContext2D, bucket: Bucket, style: string) => {
  context.fillStyle = style;
  context.beginPath();
  for (let item = 0; item < bucket.size; item += 1) {
    const x = bucket.data[item * 3];
    const y = bucket.data[item * 3 + 1];
    const radius = bucket.data[item * 3 + 2];
    context.moveTo(x + radius, y);
    context.arc(x, y, radius, 0, TAU);
  }
  context.fill();
  bucket.size = 0;
};

const createGradientBatch = (levels = 6) => {
  const buckets: Bucket[] = Array.from({ length: RAMP_STEPS * levels }, () => ({ data: [], size: 0 }));
  return {
    add(x: number, y: number, radius: number, alpha: number, t: number) {
      const step = Math.min(RAMP_STEPS - 1, Math.max(0, Math.round(t * (RAMP_STEPS - 1))));
      const level = Math.min(levels - 1, Math.max(0, Math.round(alpha * (levels - 1))));
      const bucket = buckets[step * levels + level];
      const offset = bucket.size * 3;
      bucket.data[offset] = x;
      bucket.data[offset + 1] = y;
      bucket.data[offset + 2] = radius;
      bucket.size += 1;
    },
    draw(context: CanvasRenderingContext2D, state: StageState) {
      buckets.forEach((bucket, index) => {
        if (!bucket.size) return;
        const alpha = ((index % levels) / (levels - 1)) * 0.92 + 0.08;
        fillDots(context, bucket, rgba(state.ramp[Math.floor(index / levels)], alpha));
      });
    },
  };
};

const strokeLines = (context: CanvasRenderingContext2D, lines: number[], style: string) => {
  if (!lines.length) return;
  context.strokeStyle = style;
  context.beginPath();
  for (let index = 0; index < lines.length; index += 4) {
    context.moveTo(lines[index], lines[index + 1]);
    context.lineTo(lines[index + 2], lines[index + 3]);
  }
  context.stroke();
  lines.length = 0;
};

const buildRamp = (stops: Rgb[], steps: number): Rgb[] => {
  const list = stops.length === 1 ? [stops[0], stops[0]] : stops;
  return Array.from({ length: steps }, (_, step) => {
    const position = (step / (steps - 1)) * (list.length - 1);
    const index = Math.min(list.length - 2, Math.floor(position));
    const mix = position - index;
    return list[index].map((value, channel) => Math.round(value + (list[index + 1][channel] - value) * mix)) as Rgb;
  });
};

const createEngine = (root: HTMLElement, canvas: HTMLCanvasElement, reduce: boolean, fill = 0.36) => {
  const small = window.matchMedia("(max-width: 640px)").matches;
  const speed = reduce ? 0.02 : 1;
  const built = new Map<DotShapeId, Seg[]>();
  const sampled = new Map<string, Float32Array>();

  const getShape = (id: DotShapeId, count: number) => {
    const key = `${id}:${count}`;
    let result = sampled.get(key);
    if (!result) {
      let segments = built.get(id);
      if (!segments) {
        segments = normalise(SHAPES[id]());
        built.set(id, segments);
      }
      result = resample(segments, count);
      sampled.set(key, result);
    }
    return result;
  };

  const preload = (ids: DotShapeId[], count: number) => {
    const useIdle = typeof window.requestIdleCallback === "function";
    const schedule = useIdle ? (callback: () => void) => window.requestIdleCallback(callback, { timeout: 300 }) : (callback: () => void) => window.setTimeout(callback, 20);
    let index = 0;
    let job = 0;
    const step = () => {
      getShape(ids[index], count);
      index += 1;
      if (index < ids.length) job = schedule(step);
    };
    job = schedule(step);
    return () => {
      if (useIdle) window.cancelIdleCallback(job);
      else window.clearTimeout(job);
    };
  };

  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const parseColor = (value: string): Rgb => {
    if (!probe) return [255, 255, 255];
    probe.clearRect(0, 0, 1, 1);
    probe.fillStyle = "#000";
    probe.fillStyle = value.trim() || "#000";
    probe.fillRect(0, 0, 1, 1);
    const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
    return [r, g, b];
  };

  const createStage = (draw: (dt: number, time: number) => void): Stage => {
    const context = canvas.getContext("2d") as CanvasRenderingContext2D;
    const state: StageState = {
      width: 0,
      height: 0,
      dpr: 1,
      cx: 0,
      cy: 0,
      scale: 1,
      yaw: 0,
      pitch: 0,
      ramp: [],
      pointer: { x: 0, y: 0, px: 0, py: 0, active: false },
    };
    const lean = { x: 0, y: 0 };

    const setColors = (colors: string[]) => {
      state.ramp = buildRamp(colors.map(parseColor), RAMP_STEPS);
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      state.dpr = Math.min(window.devicePixelRatio || 1, 2);
      state.width = rect.width;
      state.height = rect.height;
      canvas.width = Math.round(rect.width * state.dpr);
      canvas.height = Math.round(rect.height * state.dpr);
      state.cx = rect.width / 2;
      state.cy = rect.height / 2;
      state.scale = Math.min(rect.width, rect.height) * fill;
    };

    const onMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      state.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      state.pointer.y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      state.pointer.px = event.clientX - rect.left;
      state.pointer.py = event.clientY - rect.top;
      state.pointer.active = true;
    };
    const onLeave = () => {
      state.pointer.active = false;
    };
    root.addEventListener("pointermove", onMove, { passive: true });
    root.addEventListener("pointerleave", onLeave);

    let frame = 0;
    let last: number | null = null;
    let time = 0;
    let visible = false;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = last === null ? 16 : Math.min(now - last, 64);
      last = now;
      time += dt;
      const ease = 1 - Math.exp(-dt / 420);
      lean.x += ((state.pointer.active && !reduce ? state.pointer.x * 0.55 : 0) - lean.x) * ease;
      lean.y += ((state.pointer.active && !reduce ? state.pointer.y * 0.32 : 0) - lean.y) * ease;
      const sway = reduce ? 0 : 1;
      state.yaw = Math.sin(time * 0.00031) * 0.25 * sway + lean.x;
      state.pitch = -0.1 + Math.sin(time * 0.00023) * 0.1 * sway + lean.y;
      context.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      context.clearRect(0, 0, state.width, state.height);
      draw(dt, time);
    };

    const syncPlayback = () => {
      cancelAnimationFrame(frame);
      last = null;
      if (visible && !document.hidden) frame = requestAnimationFrame(tick);
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncPlayback();
    });
    visibility.observe(canvas);
    document.addEventListener("visibilitychange", syncPlayback);
    resize();

    return {
      context,
      state,
      get time() {
        return time;
      },
      setColors,
      dispose() {
        cancelAnimationFrame(frame);
        document.removeEventListener("visibilitychange", syncPlayback);
        resizeObserver.disconnect();
        visibility.disconnect();
        root.removeEventListener("pointermove", onMove);
        root.removeEventListener("pointerleave", onLeave);
      },
    };
  };

  const createSwarm = ({ stage, current }: Shared): DotStyle => {
    const count = small ? 1100 : 1700;
    const traits = createTraits(count, 0.06);
    const projector = createProjector();
    const paint = createGradientBatch();
    const repel = createRepel(count);
    const spread = 0.022;
    const duration = 1250 * speed;
    const stagger = 900 * speed;
    const from = new Float32Array(count * 3);
    const control = new Float32Array(count * 3);
    const to = new Float32Array(count * 3);
    const position = new Float32Array(count * 3);
    const wander = new Float32Array(count * 3);
    for (let index = 0; index < count * 3; index += 1) {
      wander[index] = (Math.random() * 2 - 1) * 0.6;
      from[index] = (Math.random() * 2 - 1) * 1.8;
    }

    let shape = getShape(current(), count);
    let start = -1;
    let morphing = true;
    let drawn = false;
    let pending: DotShapeId | null = null;

    const aim = () => {
      for (let index = 0; index < count * 3; index += 1) {
        to[index] = shape[index] + traits.jitter[index] * spread;
        control[index] = (from[index] + to[index]) / 2 + wander[index];
      }
    };
    aim();

    const point = [0, 0, 0, 1];
    const pushed = [0, 0, 0];
    return {
      count,
      select(id) {
        pending = id;
      },
      frame(dt, time) {
        const { state, context } = stage;
        if (pending) {
          if (drawn) from.set(position);
          shape = getShape(pending, count);
          pending = null;
          aim();
          start = time;
          morphing = true;
        }
        if (start < 0) start = time;
        projector.setView(state.yaw, state.pitch);
        repel.begin(dt, state);
        const elapsed = time - start;
        const unit = sizeUnit(state);
        for (let index = 0; index < count; index += 1) {
          const k = index * 3;
          if (morphing) {
            const local = easeInOut(clamp01((elapsed - (index / count) * stagger) / duration));
            const a = (1 - local) * (1 - local);
            const b = 2 * (1 - local) * local;
            const c = local * local;
            position[k] = a * from[k] + b * control[k] + c * to[k];
            position[k + 1] = a * from[k + 1] + b * control[k + 1] + c * to[k + 1];
            position[k + 2] = a * from[k + 2] + b * control[k + 2] + c * to[k + 2];
          }
          const wobble = dotWobble(time, traits.phase[index]);
          projector.project(position[k] + wobble, position[k + 1] - wobble, position[k + 2], state, point);
          repel.apply(index, point[0], point[1], state.pointer, pushed);
          const radius = Math.max(0.5, 1.1 * traits.size[index] * point[3] * unit * (1 + pushed[2] * 0.6));
          const alpha = Math.min(1, 0.16 + 0.84 * point[2] ** 1.4 + pushed[2] * 0.3);
          paint.add(pushed[0], pushed[1], radius, alpha, gradientPosition(state, pushed[0], pushed[1], time));
        }
        drawn = true;
        if (morphing && elapsed > duration + stagger) morphing = false;
        paint.draw(context, state);
      },
      dispose() {},
    };
  };

  const createFountain = ({ stage, current }: Shared): DotStyle => {
    const count = small ? 900 : 1400;
    const traits = createTraits(count, 0.03);
    const projector = createProjector();
    const paint = createGradientBatch();
    const repel = createRepel(count);
    const spread = 0.02;
    const drain = 760 * speed;
    const fall = 460 * speed;
    const rise = 980 * speed;
    const jetRadius = 1.2;
    const jetAlpha = 0.9;

    const rest = new Float32Array(count * 3);
    const waitRest = new Float32Array(count * 3);
    const waitScreen = new Float32Array(count * 4);
    const waitIsScreen = new Uint8Array(count);
    const delay = new Float32Array(count);
    const spray = new Float32Array(count * 2);
    const screen = new Float32Array(count * 4);
    const order = new Uint32Array(count);
    const distance = new Float32Array(count);
    for (let index = 0; index < count * 2; index += 1) spray[index] = Math.random() * 2 - 1;

    let pending: DotShapeId | null = null;
    let start: number | null = null;
    let elapsed = 0;
    let mouthX = 0;
    let mouthY = 0;
    const pour = (id: DotShapeId) => {
      const fromMouth = start === null;
      const canvasRect = stage.context.canvas.getBoundingClientRect();
      mouthX = canvasRect.width / 2;
      mouthY = canvasRect.height * 0.9;
      const shape = getShape(id, count);

      for (let dot = 0; dot < count; dot += 1) order[dot] = dot;
      if (!fromMouth) {
        waitScreen.set(screen);
        for (let dot = 0; dot < count; dot += 1) distance[dot] = Math.hypot(screen[dot * 4] - mouthX, screen[dot * 4 + 1] - mouthY);
        order.sort((a, b) => distance[a] - distance[b]);
      }

      for (let rank = 0; rank < count; rank += 1) {
        const dot = order[rank];
        const local = elapsed - delay[dot];
        if (fromMouth) {
          waitIsScreen[dot] = 1;
          waitScreen[dot * 4] = mouthX + spray[dot * 2] * 6;
          waitScreen[dot * 4 + 1] = mouthY;
          waitScreen[dot * 4 + 2] = jetRadius;
          waitScreen[dot * 4 + 3] = jetAlpha;
        } else if (local >= fall + rise) {
          waitIsScreen[dot] = 0;
          for (let axis = 0; axis < 3; axis += 1) waitRest[dot * 3 + axis] = rest[dot * 3 + axis];
        } else if (local > 0) {
          waitIsScreen[dot] = 1;
        }
        for (let axis = 0; axis < 3; axis += 1) rest[dot * 3 + axis] = shape[rank * 3 + axis] + traits.jitter[rank * 3 + axis] * spread;
        delay[dot] = (rank / count) * drain - (fromMouth ? fall : 0);
      }
      start = stage.time;
    };

    const point = [0, 0, 0, 1];
    const pushed = [0, 0, 0];
    return {
      count,
      select(id) {
        pending = id;
      },
      frame(dt, time) {
        const { state, context } = stage;
        if (start === null || pending) {
          pour(pending ?? current());
          pending = null;
        }
        projector.setView(state.yaw, state.pitch);
        repel.begin(dt, state);
        elapsed = time - (start as number);
        const unit = sizeUnit(state);
        for (let dot = 0; dot < count; dot += 1) {
          const local = elapsed - delay[dot];
          const k = dot * 3;
          const p = dot * 4;
          let x: number;
          let y: number;
          let radius: number;
          let alpha: number;
          if (local < fall && waitIsScreen[dot]) {
            x = waitScreen[p];
            y = waitScreen[p + 1];
            radius = waitScreen[p + 2];
            alpha = waitScreen[p + 3];
          } else {
            const pose = local < fall ? waitRest : rest;
            const wobble = dotWobble(time, traits.phase[dot]);
            projector.project(pose[k] + wobble, pose[k + 1] - wobble, pose[k + 2], state, point);
            x = point[0];
            y = point[1];
            radius = 1.1 * traits.size[dot] * point[3] * unit;
            alpha = 0.16 + 0.84 * point[2] ** 1.4;
          }
          const jetX = mouthX + spray[dot * 2] * 6;
          if (local > 0 && local < fall) {
            const e = easeIn(local / fall);
            x += (jetX - x) * e * e;
            y = (1 - e) ** 2 * y + 2 * (1 - e) * e * (mouthY - 40) + e * e * mouthY;
            radius += (jetRadius - radius) * e;
            alpha += (jetAlpha - alpha) * e;
          } else if (local >= fall && local < fall + rise) {
            const e = easeOut((local - fall) / rise);
            const controlX = mouthX + spray[dot * 2] * 34;
            const controlY = y - 30 + spray[dot * 2 + 1] * 20;
            x = (1 - e) ** 2 * jetX + 2 * (1 - e) * e * controlX + e * e * x;
            y = (1 - e) ** 2 * mouthY + 2 * (1 - e) * e * controlY + e * e * y;
            const settle = clamp01((e - 0.7) / 0.3);
            radius = jetRadius + (radius - jetRadius) * settle;
            alpha = jetAlpha + (alpha - jetAlpha) * settle;
          }
          screen[p] = x;
          screen[p + 1] = y;
          screen[p + 2] = radius;
          screen[p + 3] = alpha;
          repel.apply(dot, x, y, state.pointer, pushed);
          radius = Math.max(0.5, radius * (1 + pushed[2] * 0.6));
          alpha = Math.min(1, alpha + pushed[2] * 0.3);
          paint.add(pushed[0], pushed[1], radius, alpha, gradientPosition(state, pushed[0], pushed[1], time));
        }
        paint.draw(context, state);
      },
      dispose() {},
    };
  };

  const createTurn = ({ stage, current }: Shared): DotStyle => {
    const count = small ? 1100 : 1700;
    const traits = createTraits(count, 0.04);
    const projector = createProjector();
    const paint = createGradientBatch();
    const repel = createRepel(count);
    const spread = 0.018;
    const duration = 1300 * speed;
    const before = new Float32Array(count * 3);
    const after = new Float32Array(count * 3);
    const offset = new Float32Array(count);
    const previous = new Float32Array(count * 2);
    const streaks: number[][] = Array.from({ length: RAMP_STEPS }, () => []);
    for (let index = 0; index < count; index += 1) offset[index] = (Math.random() * 2 - 1) * 0.08;

    let targetId: DotShapeId | null = null;
    let pending: DotShapeId | null = current();
    let queued: DotShapeId | null = null;
    let turnStart = 0;
    let hasPrevious = false;

    const place = (target: Float32Array, source: Float32Array) => {
      for (let index = 0; index < count * 3; index += 1) target[index] = source[index] + traits.jitter[index] * spread;
    };
    place(before, getShape(pending, count));

    const turnTo = (id: DotShapeId, time: number) => {
      if (targetId) {
        queued = id === targetId ? null : id;
        return;
      }
      targetId = id;
      place(after, getShape(id, count));
      turnStart = time;
    };

    const point = [0, 0, 0, 1];
    const pushed = [0, 0, 0];
    return {
      count,
      select(id) {
        pending = id;
      },
      frame(dt, time) {
        const { state, context } = stage;
        if (pending) {
          turnTo(pending, time);
          pending = null;
        }
        repel.begin(dt, state);
        const e = targetId ? easeInOut(clamp01((time - turnStart) / duration)) : 0;
        projector.setView(state.yaw + Math.PI * e, state.pitch);
        const streakLength = 2.4 * Math.sin(Math.PI * e);
        const unit = sizeUnit(state);
        for (let index = 0; index < count; index += 1) {
          const k = index * 3;
          const wobble = dotWobble(time, traits.phase[index]);
          let x = before[k] + wobble;
          let y = before[k + 1];
          let z = before[k + 2];
          if (targetId) {
            const s = clamp01((e - 0.32 - offset[index]) / 0.3);
            const blend = s * s * (3 - 2 * s);
            x += (-(after[k] + wobble) - x) * blend;
            y += (after[k + 1] - y) * blend;
            z += (-after[k + 2] - z) * blend;
          }
          projector.project(x, y - wobble, z, state, point);
          repel.apply(index, point[0], point[1], state.pointer, pushed);
          const sx = pushed[0];
          const sy = pushed[1];
          const radius = Math.max(0.5, 1.1 * traits.size[index] * point[3] * unit * (1 + pushed[2] * 0.6));
          const alpha = Math.min(1, 0.16 + 0.84 * point[2] ** 1.4 + pushed[2] * 0.3);
          const dx = sx - previous[index * 2];
          const dy = sy - previous[index * 2 + 1];
          previous[index * 2] = sx;
          previous[index * 2 + 1] = sy;
          const t = gradientPosition(state, sx, sy, time);
          paint.add(sx, sy, radius, alpha, t);
          if (hasPrevious && targetId) {
            const travel = Math.hypot(dx, dy);
            if (travel > 2) {
              const trail = streakLength * (1 - 2 / travel);
              streaks[Math.round(t * (RAMP_STEPS - 1))].push(sx - dx * trail, sy - dy * trail, sx, sy);
            }
          }
        }
        hasPrevious = true;

        context.lineCap = "butt";
        context.lineWidth = 2 * unit;
        streaks.forEach((lines, step) => strokeLines(context, lines, rgba(state.ramp[step], 0.8)));
        paint.draw(context, state);

        if (targetId && e >= 1) {
          before.set(after);
          targetId = null;
          if (queued) {
            const id: DotShapeId = queued;
            queued = null;
            turnTo(id, time);
          }
        }
      },
      dispose() {},
    };
  };

  const STYLES: Record<DotShapeStyle, (shared: Shared) => DotStyle> = { swarm: createSwarm, fountain: createFountain, turn: createTurn };
  const ids = Object.keys(SHAPES) as DotShapeId[];

  let active: DotShapeId = "security";
  let style: DotStyle | null = null;
  let styleName: DotShapeStyle | "" = "";
  let fading: DotStyle | null = null;
  let fadeStart = 0;
  let cancelPreload: (() => void) | undefined;

  const stage: Stage = createStage((dt, time) => {
    const { context } = stage;
    const t = fading ? easeInOut(clamp01((time - fadeStart) / (FADE * speed + 1))) : 1;
    if (fading) {
      context.globalAlpha = 1 - t;
      fading.frame(dt, time);
      if (t >= 1) {
        fading.dispose();
        fading = null;
      }
    }
    context.globalAlpha = t;
    style?.frame(dt, time);
    context.globalAlpha = 1;
  });
  const shared: Shared = { stage, current: () => active };

  const applyStyle = (name: DotShapeStyle) => {
    styleName = name;
    fading?.dispose();
    fading = style;
    style = STYLES[name](shared);
    fadeStart = stage.time;
    cancelPreload?.();
    cancelPreload = preload(ids, style.count);
  };

  return {
    sync(id: DotShapeId, name: DotShapeStyle, colors: string[]) {
      stage.setColors(colors);
      const changed = id !== active;
      if (changed) active = id;
      if (name !== styleName) applyStyle(name);
      else if (changed) style?.select(active);
    },
    dispose() {
      cancelPreload?.();
      style?.dispose();
      fading?.dispose();
      stage.dispose();
    },
  };
};

const DotShapeMorph = ({ shape, morphStyle = "turn", colors = DEFAULT_COLORS, fill = 0.36, ariaLabel, className = "" }: DotShapeMorphProps) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<ReturnType<typeof createEngine> | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas || !canvas.getContext("2d")) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const engine = createEngine(root, canvas, reduce, fill);
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [fill]);

  const colorKey = colors.join(",");
  useEffect(() => {
    engineRef.current?.sync(shape, morphStyle, colorKey.split(","));
  }, [shape, morphStyle, colorKey]);

  return (
    <div ref={rootRef} role="img" aria-label={ariaLabel} className={`relative aspect-[4/3] w-full overflow-hidden ${className}`}>
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 block h-full w-full" />
    </div>
  );
};

export default DotShapeMorph;
