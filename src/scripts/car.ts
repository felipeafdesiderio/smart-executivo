import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  BoxGeometry,
} from 'three';

/**
 * Sedã executivo genérico, gerado por código (nenhuma malha ou marca importada).
 * Eixos: x = comprimento (frente em +x), y = altura, z = largura. Unidade: metro.
 */
type Curve = (x: number) => number;

/** Interpolação cúbica monotônica: perfil suave, sem ondulação entre os pontos. */
function profile(points: [number, number][]): Curve {
  const n = points.length;
  const d: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    d.push((points[i + 1][1] - points[i][1]) / (points[i + 1][0] - points[i][0]));
  }
  const m = points.map((_, i) => {
    if (i === 0) return d[0];
    if (i === n - 1) return d[n - 2];
    return d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
  });
  return (x) => {
    if (x <= points[0][0]) return points[0][1];
    if (x >= points[n - 1][0]) return points[n - 1][1];
    let i = 0;
    while (x > points[i + 1][0]) i++;
    const h = points[i + 1][0] - points[i][0];
    const t = (x - points[i][0]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * points[i][1] +
      (t3 - 2 * t2 + t) * h * m[i] +
      (-2 * t3 + 3 * t2) * points[i + 1][1] +
      (t3 - t2) * h * m[i + 1]
    );
  };
}

const WHEELS = [1.43, -1.36];
const WHEEL_RADIUS = 0.35;
const ARCH_RADIUS = 0.4;
const NOSE = 2.36;
const TAIL = -2.36;

const halfWidth = profile([
  [-2.36, 0.6],
  [-2.3, 0.73],
  [-2.1, 0.83],
  [-1.5, 0.9],
  [0, 0.91],
  [1.4, 0.9],
  [1.85, 0.86],
  [2.1, 0.78],
  [2.24, 0.66],
  [2.33, 0.48],
  [2.36, 0.34],
]);
const deck = profile([
  [-2.36, 0.93],
  [-2.2, 1.02],
  [-1.8, 1.06],
  [-0.9, 1.04],
  [0.9, 1.0],
  [1.5, 0.94],
  [2.0, 0.835],
  [2.25, 0.72],
  [2.36, 0.6],
]);
const shoulder = profile([
  [-2.36, 0.86],
  [-2.1, 0.93],
  [-1.4, 0.95],
  [0, 0.91],
  [1.2, 0.87],
  [1.9, 0.79],
  [2.25, 0.67],
  [2.36, 0.56],
]);
const sill = profile([
  [-2.36, 0.4],
  [-2.15, 0.3],
  [-1.7, 0.22],
  [1.8, 0.19],
  [2.2, 0.23],
  [2.36, 0.31],
]);
const roof = profile([
  [-1.95, 1.05],
  [-1.5, 1.22],
  [-1.0, 1.375],
  [-0.45, 1.45],
  [0.05, 1.445],
  [0.45, 1.34],
  [0.8, 1.17],
  [1.12, 0.985],
]);

function bottom(x: number): number {
  let y = sill(x);
  for (const wheel of WHEELS) {
    const dx = x - wheel;
    if (Math.abs(dx) < ARCH_RADIUS) {
      y = Math.max(y, WHEEL_RADIUS + Math.sqrt(ARCH_RADIUS ** 2 - dx ** 2));
    }
  }
  return y;
}

/** Meia seção transversal da carroceria; v vai do assoalho (0) ao centro do capô (1). */
function bodySection(x: number): [number, number][] {
  const w = halfWidth(x);
  const s = shoulder(x);
  const t = deck(x);
  const b = bottom(x);
  const low = sill(x);
  const at = (y: number) => Math.max(y, b);
  return [
    [w * 0.94, b],
    [w * 0.985, at(low + (s - low) * 0.13)],
    [w * 0.965, at(low + (s - low) * 0.42)],
    [w * 1.0, at(low + (s - low) * 0.78)],
    [w * 0.985, at(s - 0.035)],
    [w * 0.955, s],
    [w * 0.86, s + (t - s) * 0.42],
    [w * 0.55, s + (t - s) * 0.86],
    [w * 0.25, t - 0.003],
    [0, t],
  ];
}

function sample(points: [number, number][], v: number): [number, number] {
  const f = v * (points.length - 1);
  const i = Math.min(Math.floor(f), points.length - 2);
  const t = f - i;
  const p = (k: number) => points[Math.min(Math.max(k, 0), points.length - 1)];
  const cr = (a: number, b: number, c: number, d: number) =>
    0.5 *
    (2 * b +
      (c - a) * t +
      (2 * a - 5 * b + 4 * c - d) * t * t +
      (3 * b - a - 3 * c + d) * t * t * t);
  return [0, 1].map((k) => cr(p(i - 1)[k], p(i)[k], p(i + 1)[k], p(i + 2)[k])) as [
    number,
    number,
  ];
}

function bodyPoint(x: number, v: number, side: number, lift = 0): Vector3 {
  const [z, y] = sample(bodySection(x), v);
  return new Vector3(x, y + lift * 0.3, (z + lift) * side);
}

function cabinSection(x: number): [number, number][] {
  const r = roof(x);
  const base = shoulder(x) + 0.03;
  const h = Math.max(r - base, 0.001);
  const k = Math.min(h / 0.45, 1);
  return [
    [0.835 - (1 - k) * 0.06, base],
    [0.79 - (1 - k) * 0.06, base + h * 0.35],
    [0.72 - (1 - k) * 0.04, base + h * 0.7],
    [0.63, base + h * 0.92],
    [0.45, r - 0.008],
    [0.2, r],
    [0, r + 0.002],
  ];
}

function loft(
  stations: number[],
  rows: number,
  point: (x: number, v: number, side: number) => Vector3,
  range: [number, number] = [0, 1],
): BufferGeometry {
  const positions: number[] = [];
  const index: number[] = [];
  const cols = rows * 2 - 1;
  for (const x of stations) {
    for (let j = 0; j < cols; j++) {
      const side = j < rows ? 1 : -1;
      const k = j < rows ? j / (rows - 1) : (cols - 1 - j) / (rows - 1);
      const p = point(x, range[0] + (range[1] - range[0]) * k, side);
      positions.push(p.x, p.y, p.z);
    }
  }
  for (let i = 0; i < stations.length - 1; i++) {
    for (let j = 0; j < cols - 1; j++) {
      const a = i * cols + j;
      index.push(a, a + cols, a + 1, a + 1, a + cols, a + cols + 1);
    }
  }
  // Fecha as duas pontas.
  for (const [row, offset, flip] of [
    [0, -0.012, false],
    [stations.length - 1, 0.012, true],
  ] as const) {
    const start = row * cols;
    let y = 0;
    for (let j = 0; j < cols; j++) y += positions[(start + j) * 3 + 1];
    const center = positions.length / 3;
    positions.push(stations[row] + offset, y / cols, 0);
    for (let j = 0; j < cols; j++) {
      const a = start + j;
      const b = start + ((j + 1) % cols);
      if (flip) index.push(a, center, b);
      else index.push(a, b, center);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

function range(from: number, to: number, steps: number, ease = false): number[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    return from + (to - from) * (ease ? (1 - Math.cos(Math.PI * t)) / 2 : t);
  });
}

function tube(points: Vector3[], radius: number, segments = 48) {
  return new TubeGeometry(new CatmullRomCurve3(points), segments, radius, 6, false);
}

export interface Car {
  group: Group;
  wheels: Group[];
  /** 0 = apagado, 1 = aceso. */
  setLights: (amount: number) => void;
}

export function createCar(): Car {
  const group = new Group();
  const paint = new MeshPhysicalMaterial({
    color: 0x05070a,
    metalness: 0.55,
    roughness: 0.28,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    side: DoubleSide,
  });
  const glass = new MeshPhysicalMaterial({
    color: 0x010203,
    metalness: 0.1,
    roughness: 0.03,
    clearcoat: 1,
    envMapIntensity: 1.25,
    side: DoubleSide,
  });
  const dark = new MeshStandardMaterial({ color: 0x020304, roughness: 0.9 });
  const rubber = new MeshStandardMaterial({ color: 0x060708, roughness: 0.82 });
  const metal = new MeshStandardMaterial({
    color: 0xaeb6bf,
    metalness: 1,
    roughness: 0.24,
  });
  const frontLight = new MeshBasicMaterial({ color: 0xfff3d9, toneMapped: false });
  const rearLight = new MeshBasicMaterial({ color: 0xff2a1c, toneMapped: false });

  const stations = [
    ...new Set([
      ...range(TAIL, NOSE, 90, true),
      ...WHEELS.flatMap((w) => range(w - ARCH_RADIUS, w + ARCH_RADIUS, 44, true)),
    ]),
  ].sort((a, b) => a - b);

  group.add(
    new Mesh(
      loft(stations, 46, (x, v, s) => bodyPoint(x, v, s)),
      paint,
    ),
  );
  const cabinStations = range(-1.95, 1.12, 60);
  const cabinPoint = (x: number, v: number, s: number) => {
    const [z, y] = sample(cabinSection(x), v);
    return new Vector3(x, y, z * s);
  };
  group.add(new Mesh(loft(cabinStations, 26, cabinPoint), glass));

  // Teto e colunas pintados, um milímetro acima do vidro.
  const raised = (x: number, v: number, s: number) => {
    const p = cabinPoint(x, v, s);
    p.y += 0.004;
    p.z += 0.003 * s;
    return p;
  };
  group.add(new Mesh(loft(range(-1.02, 0.2, 24), 14, raised, [0.6, 1]), paint));
  for (const s of [1, -1]) {
    const arc = range(-1.9, 1.08, 50).map((x) => {
      const p = cabinPoint(x, 0.5, s);
      p.y += 0.004;
      p.z += 0.004 * s;
      return p;
    });
    group.add(new Mesh(tube(arc, 0.017, 90), paint));
    const belt = range(-1.72, 1.0, 30).map((x) => {
      const p = cabinPoint(x, 0.02, s);
      p.z += 0.008 * s;
      return p;
    });
    group.add(new Mesh(tube(belt, 0.0075, 70), metal));
    // Coluna central e vincos das portas.
    const pillar = range(0.04, 0.5, 6).map((v) => {
      const p = cabinPoint(-0.28 - v * 0.12, v, s);
      p.z += 0.004 * s;
      return p;
    });
    group.add(new Mesh(tube(pillar, 0.022, 12), dark));
    for (const [x0, lean] of [
      [0.92, 0.05],
      [-0.26, 0.02],
      [-1.02, -0.16],
    ]) {
      const seam = range(0.09, 0.6, 14).map((v) =>
        bodyPoint(x0 + lean * (v - 0.5), v, s, 0.0005),
      );
      group.add(new Mesh(tube(seam, 0.0038, 30), dark));
    }
    for (const x of [-0.12, -0.95]) {
      const handle = range(x - 0.1, x + 0.1, 4).map((hx) => bodyPoint(hx, 0.4, s, 0.014));
      group.add(new Mesh(tube(handle, 0.011, 12), metal));
    }
    const mirror = new Mesh(new SphereGeometry(0.11, 24, 16), paint);
    mirror.scale.set(0.62, 0.62, 1.05);
    mirror.position.set(0.72, 1.03, 0.98 * s);
    group.add(mirror);

    // Assinatura dos faróis: lâmina que abraça a frente.
    const head = range(1.93, 2.335, 18).map((x) => bodyPoint(x, 0.5, s, 0.004));
    group.add(new Mesh(tube(head, 0.013, 40), frontLight));
    const lamp = range(2.08, 2.3, 8).map((x) => bodyPoint(x, 0.44, s, 0.002));
    group.add(new Mesh(tube(lamp, 0.028, 20), glass));
    for (const x of [2.15, 2.25]) {
      const bulb = new Mesh(new SphereGeometry(0.021, 12, 8), frontLight);
      bulb.position.copy(bodyPoint(x, 0.44, s, 0.018));
      group.add(bulb);
    }
    const tail = range(-2.345, -1.98, 16).map((x) => bodyPoint(x, 0.5, s, 0.004));
    group.add(new Mesh(tube(tail, 0.016, 36), rearLight));
  }
  // Lanterna contínua na traseira.
  const a = bodyPoint(-2.345, 0.5, 1, 0.004);
  const b = bodyPoint(-2.345, 0.5, -1, 0.004);
  group.add(
    new Mesh(
      tube(
        [
          a,
          new Vector3(-2.375, a.y, a.z * 0.6),
          new Vector3(-2.378, a.y, 0),
          new Vector3(-2.375, b.y, b.z * 0.6),
          b,
        ],
        0.011,
        40,
      ),
      rearLight,
    ),
  );

  // Frente: grade e entrada de ar acompanham a curva do para-choque.
  const onNose = (z: number, y: number, lift = 0.008) => {
    let x = NOSE;
    while (x > 1.6 && halfWidth(x) * 0.97 < Math.abs(z)) x -= 0.004;
    return new Vector3(x + lift, y, z);
  };
  const across = (half: number, y: number, lift?: number) =>
    range(-half, half, 24).map((z) => onNose(z, y, lift));
  group.add(new Mesh(tube(across(0.5, 0.45, -0.035), 0.06, 60), dark));
  group.add(new Mesh(tube(across(0.5, 0.385, -0.035), 0.05, 60), dark));
  for (let i = 0; i < 5; i++) {
    group.add(
      new Mesh(
        tube(across(0.5 - i * 0.012, 0.352 + i * 0.034, 0.018), 0.0045, 60),
        metal,
      ),
    );
  }
  group.add(new Mesh(tube(across(0.62, 0.262, 0.0), 0.012, 60), metal));

  // Traseira: placa em branco, friso e difusor.
  const plate = new Mesh(
    new BoxGeometry(0.012, 0.11, 0.4),
    new MeshStandardMaterial({ color: 0x9aa3ad, roughness: 0.6 }),
  );
  plate.position.set(-2.378, 0.72, 0);
  group.add(plate);
  const lower = new Mesh(new BoxGeometry(0.06, 0.13, 1.06), dark);
  lower.position.set(-2.345, 0.45, 0);
  group.add(lower);
  group.add(
    new Mesh(
      tube(
        [
          new Vector3(-2.38, 0.535, -0.56),
          new Vector3(-2.386, 0.535, 0),
          new Vector3(-2.38, 0.535, 0.56),
        ],
        0.006,
      ),
      metal,
    ),
  );

  // Assoalho e caixas de roda: escondem o interior oco.
  const floor = new Mesh(new BoxGeometry(4.1, 0.3, 1.2), dark);
  floor.position.set(0, 0.42, 0);
  group.add(floor);

  const wheels: Group[] = [];
  for (const x of WHEELS) {
    for (const s of [1, -1]) {
      const wheel = new Group();
      const tire = new Mesh(new TorusGeometry(0.29, 0.06, 18, 56), rubber);
      tire.scale.z = 1.65;
      wheel.add(tire);
      const barrel = new Mesh(new CylinderGeometry(0.245, 0.245, 0.14, 40), dark);
      barrel.rotation.x = Math.PI / 2;
      wheel.add(barrel);
      const rim = new Mesh(new TorusGeometry(0.242, 0.012, 10, 56), metal);
      rim.position.z = 0.085 * s;
      wheel.add(rim);
      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * Math.PI * 2;
        const spoke = new Mesh(new BoxGeometry(0.215, 0.022, 0.018), metal);
        spoke.position.set(Math.cos(angle) * 0.132, Math.sin(angle) * 0.132, 0.085 * s);
        spoke.rotation.z = angle + 0.12;
        wheel.add(spoke);
      }
      const hub = new Mesh(new CylinderGeometry(0.04, 0.045, 0.03, 24), metal);
      hub.rotation.x = Math.PI / 2;
      hub.position.z = 0.09 * s;
      wheel.add(hub);
      wheel.position.set(x, WHEEL_RADIUS, 0.79 * s);
      group.add(wheel);
      wheels.push(wheel);
    }
  }

  const front = new Color(0xfff3d9);
  const rear = new Color(0xff2a1c);
  const off = new Color(0x1a1d22);
  const offRear = new Color(0x2a0605);
  return {
    group,
    wheels,
    setLights(amount) {
      frontLight.color.copy(off).lerp(front, amount);
      rearLight.color.copy(offRear).lerp(rear, amount);
    },
  };
}
