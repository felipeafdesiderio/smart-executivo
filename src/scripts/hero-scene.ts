import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  DirectionalLight,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Points,
  PointsMaterial,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  Vector3,
  WebGLRenderer,
} from 'three';
import { createCar } from './car';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (t: number) => Math.min(Math.max(t, 0), 1);
const smooth = (a: number, b: number, t: number) => {
  const k = clamp01((t - a) / (b - a));
  return k * k * (3 - 2 * k);
};

/** Cores do céu, da madrugada (05:40) ao amanhecer (06:00). */
const SKY = {
  top: [new Color('#0a1424'), new Color('#7d9dbd')],
  middle: [new Color('#1b2d47'), new Color('#d3cfd0')],
  horizon: [new Color('#4a4a5e'), new Color('#f6c79a')],
  ground: [new Color('#0b121d'), new Color('#c2a594')],
};

function glowTexture(stops: [number, string][]): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [at, color] of stops) gradient.addColorStop(at, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Estúdio invisível: só existe para desenhar os reflexos na pintura preta. */
function studio(renderer: WebGLRenderer) {
  const scene = new Scene();
  const dome = new Mesh(
    new SphereGeometry(20, 32, 16),
    new ShaderMaterial({
      side: BackSide,
      vertexShader:
        'varying vec3 p; void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec3 p; void main(){float h=p.y;vec3 c=mix(vec3(.62,.47,.4),vec3(.12,.18,.28),smoothstep(0.,.3,h));c=mix(c,vec3(.03,.05,.09),smoothstep(.3,.9,h));c=mix(vec3(.02,.026,.036),c,smoothstep(-.2,.04,h));gl_FragColor=vec4(c,1.);}',
    }),
  );
  scene.add(dome);
  const strip = (
    w: number,
    d: number,
    pos: [number, number, number],
    power: number,
    tint = 0xffffff,
  ) => {
    const mesh = new Mesh(
      new BoxGeometry(w, 0.05, d),
      new MeshBasicMaterial({ color: new Color(tint).multiplyScalar(power) }),
    );
    mesh.position.set(...pos);
    mesh.lookAt(0, 0, 0);
    mesh.rotateX(Math.PI / 2);
    scene.add(mesh);
  };
  strip(15, 1.1, [0, 8, 5.5], 5, 0xdfeaff);
  strip(15, 0.7, [0, 7.5, -6], 4, 0xdfeaff);
  strip(13, 0.8, [0, 1.7, 13], 3, 0xbfd2f0);
  strip(13, 0.8, [0, 1.7, -13], 3, 0xffd9b8);
  strip(1.6, 5, [11, 4, 0], 3, 0xffe4c4);
  strip(1.6, 5, [-11, 3.4, 0], 3, 0xffd0a8);
  const pmrem = new PMREMGenerator(renderer);
  const target = pmrem.fromScene(scene, 0.015);
  pmrem.dispose();
  return target.texture;
}

export interface HeroScene {
  /** 0 = 05:40, 1 = 06:00. */
  setProgress: (p: number) => void;
  /** 0 = carro chegando, 1 = estacionado. */
  setArrival: (a: number) => void;
  setPointer: (x: number, y: number) => void;
  resize: () => void;
  render: () => void;
  dispose: () => void;
}

export function createHeroScene(canvas: HTMLCanvasElement): HeroScene {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.toneMapping = ACESFilmicToneMapping;
  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 200);
  scene.environment = studio(renderer);

  const uniforms = {
    top: { value: new Color() },
    middle: { value: new Color() },
    horizon: { value: new Color() },
  };
  scene.add(
    new Mesh(
      new SphereGeometry(120, 32, 24),
      new ShaderMaterial({
        side: BackSide,
        depthWrite: false,
        uniforms,
        vertexShader:
          'varying vec3 p; void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'uniform vec3 top,middle,horizon; varying vec3 p; void main(){float h=max(p.y,0.);vec3 c=mix(horizon,middle,smoothstep(0.,.14,h));c=mix(c,top,smoothstep(.1,.55,h));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}',
      }),
    ),
  );

  const car = createCar();
  scene.add(car.group);

  // Reflexo no asfalto molhado: o mesmo carro espelhado sob um chão translúcido.
  const mirror = car.group.clone();
  mirror.scale.y = -1;
  scene.add(mirror);
  const groundUniforms = {
    near: { value: new Color() },
    far: uniforms.horizon,
    carX: { value: 0 },
  };
  const ground = new Mesh(
    new CircleGeometry(110, 64),
    new ShaderMaterial({
      transparent: true,
      uniforms: groundUniforms,
      vertexShader:
        'varying vec3 w; void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
      fragmentShader: `uniform vec3 near,far; uniform float carX; varying vec3 w;
        float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
        float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
        void main(){
          float d=length(w.xz);
          vec3 c=mix(near,far,smoothstep(8.,75.,d));
          float n=noise(w.xz*1.3)*.6+noise(w.xz*5.)*.4;
          vec2 q=vec2((w.x-carX)/2.65,w.z/1.1);
          float shade=1.-.78*smoothstep(1.15,.35,length(q));
          float line=smoothstep(.07,.05,abs(w.z+3.1))*step(.45,fract((w.x)*.16))*smoothstep(50.,5.,d);
          c=mix(c*shade*(.9+.2*n),c+vec3(.22),line*.7);
          gl_FragColor=vec4(c,mix(.8,.93,n));
          #include <colorspace_fragment>
        }`,
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const sun = new DirectionalLight(0xffc793, 0);
  sun.position.set(-12, 5, -7);
  scene.add(sun);
  const moon = new DirectionalLight(0xa9c4ef, 0.9);
  moon.position.set(5, 8, 6);
  scene.add(moon);

  // Luz dos faróis no chão e halo nas lâmpadas.
  const warm = glowTexture([
    [0, 'rgba(255,238,205,1)'],
    [0.25, 'rgba(255,226,178,.42)'],
    [1, 'rgba(255,214,150,0)'],
  ]);
  const beams: Mesh<PlaneGeometry, MeshBasicMaterial>[] = [];
  for (const z of [0.55, -0.55]) {
    const beam = new Mesh(
      new PlaneGeometry(8.5, 2.3),
      new MeshBasicMaterial({
        map: warm,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(5.4, 0.012, z * 1.25);
    car.group.add(beam);
    beams.push(beam);
  }
  const halos: Sprite[] = [];
  for (const z of [0.66, -0.66]) {
    const halo = new Sprite(
      new SpriteMaterial({
        map: warm,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    halo.position.set(2.3, 0.6, z);
    halo.scale.setScalar(1.15);
    car.group.add(halo);
    halos.push(halo);
  }

  // Luzes da cidade no horizonte, que se apagam quando amanhece.
  const spots: number[] = [];
  const tints: number[] = [];
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) {
    const angle = random() * Math.PI * 2;
    const radius = 62 + random() * 30;
    spots.push(
      Math.cos(angle) * radius,
      0.4 + random() ** 3 * 5,
      Math.sin(angle) * radius,
    );
    const c = new Color(random() > 0.25 ? '#ffcf8f' : '#cfe0ff');
    tints.push(c.r, c.g, c.b);
  }
  const cityGeometry = new BufferGeometry();
  cityGeometry.setAttribute('position', new Float32BufferAttribute(spots, 3));
  cityGeometry.setAttribute('color', new Float32BufferAttribute(tints, 3));
  const cityMaterial = new PointsMaterial({
    map: warm,
    size: 1.15,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  scene.add(new Points(cityGeometry, cityMaterial));

  let progress = 0;
  let arrival = 1;
  let portrait = false;
  const pointer = { x: 0, y: 0 };
  const target = new Vector3();

  function update() {
    const dawn = smooth(0.3, 0.85, progress);
    for (const key of ['top', 'middle', 'horizon'] as const) {
      uniforms[key].value.copy(SKY[key][0]).lerp(SKY[key][1], dawn);
    }
    groundUniforms.near.value.copy(SKY.ground[0]).lerp(SKY.ground[1], dawn);
    sun.intensity = dawn * 3.2;
    moon.intensity = lerp(0.9, 0.25, dawn);
    scene.environmentIntensity = lerp(0.55, 1.15, dawn);
    cityMaterial.opacity = 1 - smooth(0.3, 0.7, progress);

    const leave = smooth(0.82, 1.04, progress) ** 1.8 * 30;
    const x = (1 - arrival) * -17 + leave;
    for (const body of [car.group, mirror]) body.position.x = x;
    groundUniforms.carX.value = x;
    const spin = -x / 0.35;
    for (const root of [car.wheels]) for (const wheel of root) wheel.rotation.z = spin;

    const lights = lerp(1, 0.75, dawn);
    car.setLights(lights);
    for (const beam of beams) beam.material.opacity = 0.75 * (1 - dawn * 0.85);
    for (const halo of halos)
      halo.material.opacity =
        0.85 * (1 - dawn * 0.75) * smooth(-0.25, 0.5, Math.cos(angleNow()));

    const angle = angleNow();
    // De perfil o carro ocupa mais tela, então a câmera recua no meio do giro.
    const profileView = Math.sin(angle) ** 4;
    const radius = portrait ? 16.5 + 4.5 * profileView : 9.8 + 2 * profileView;
    const height = lerp(1.15, 1.75, smooth(0.1, 0.9, progress));
    camera.position.set(
      Math.cos(angle) * radius,
      height + pointer.y * 0.12,
      Math.sin(angle) * radius,
    );
    target.set(0, portrait ? 3 : 0.8, 0);
    camera.lookAt(target);
  }

  /** A câmera gira da frente do carro até a traseira. */
  function angleNow() {
    return lerp(0.62, 2.45, smooth(0.05, 0.85, progress)) + pointer.x * 0.035;
  }

  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    portrait = w / h < 0.9;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, portrait ? 1.5 : 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Em telas largas, o carro fica à direita e o texto à esquerda.
    if (portrait) camera.clearViewOffset();
    else camera.setViewOffset(w, h, -w * 0.18, 0, w, h);
    camera.updateProjectionMatrix();
  }

  resize();
  return {
    setProgress: (p) => void (progress = clamp01(p)),
    setArrival: (a) => void (arrival = a),
    setPointer(x, y) {
      pointer.x = x;
      pointer.y = y;
    },
    resize,
    render() {
      update();
      renderer.render(scene, camera);
    },
    dispose: () => renderer.dispose(),
  };
}
