import {
  Group,
  LinearFilter,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  WebGLRenderer,
} from 'three';

/** Uma foto com mapa de profundidade, ou uma sequência de fotos em volta do carro. */
export interface CarSource {
  photo: string;
  depth: string;
  /** Giro completo: fotos em ordem, a primeira sendo a vista inicial. */
  frames: string[];
}

export interface CarViewer {
  show: (source: CarSource) => Promise<void>;
  /** Ângulo em radianos e opacidade, de 0 a 1. */
  set: (angle: number, opacity: number) => void;
  resize: () => void;
}

const WIDTH = 1.4;
const HEIGHT = 0.84;
const DISTANCE = 3.2;
/** Quanto o relevo avança e recua em relação à foto. */
const RELIEF = 0.62;

export function createCarViewer(canvas: HTMLCanvasElement): CarViewer {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = new Scene();
  const fov = (2 * Math.atan(HEIGHT / 2 / DISTANCE) * 180) / Math.PI;
  const camera = new PerspectiveCamera(fov, WIDTH / HEIGHT, 0.1, 10);
  camera.position.z = DISTANCE;

  const material = new ShaderMaterial({
    transparent: true,
    uniforms: {
      photo: { value: null as Texture | null },
      depth: { value: null as Texture | null },
      relief: { value: RELIEF },
      opacity: { value: 1 },
    },
    // Cada ponto avança na direção da câmera: de frente, a foto fica intacta.
    vertexShader: `uniform sampler2D depth; uniform float relief; varying vec2 v;
      void main(){
        v=uv;
        float z=(texture2D(depth,uv).r-.5)*relief;
        vec3 p=vec3(position.xy*(${DISTANCE.toFixed(2)}-z)/${DISTANCE.toFixed(2)},z);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `uniform sampler2D photo; uniform float opacity; varying vec2 v;
      void main(){
        vec4 c=texture2D(photo,v);
        if(c.a<.004) discard;
        gl_FragColor=vec4(c.rgb,c.a*opacity);
        #include <colorspace_fragment>
      }`,
  });
  const pivot = new Group();
  pivot.add(new Mesh(new PlaneGeometry(WIDTH, HEIGHT, 240, 144), material));
  scene.add(pivot);

  const loader = new TextureLoader();
  const cache = new Map<string, Promise<Texture>>();
  const load = (url: string, color: boolean) => {
    let texture = cache.get(url);
    if (!texture) {
      texture = loader.loadAsync(url).then((t) => {
        if (color) t.colorSpace = SRGBColorSpace;
        t.minFilter = LinearFilter;
        t.generateMipmaps = false;
        renderer.initTexture(t);
        return t;
      });
      cache.set(url, texture);
    }
    return texture;
  };

  let frames: Texture[] = [];
  let request = 0;

  return {
    async show(source) {
      const id = ++request;
      const [photo, depth, sequence] = await Promise.all([
        load(source.photo, true),
        load(source.depth, false),
        Promise.all(source.frames.map((url) => load(url, true))),
      ]);
      // Outro carro foi escolhido enquanto este carregava.
      if (id !== request) return;
      frames = sequence;
      material.uniforms.photo.value = frames[0] ?? photo;
      material.uniforms.depth.value = depth;
      material.uniforms.relief.value = frames.length ? 0 : RELIEF;
    },
    set(angle, opacity) {
      if (frames.length) {
        const turn = Math.round((angle / (Math.PI * 2)) * frames.length);
        const index = ((turn % frames.length) + frames.length) % frames.length;
        material.uniforms.photo.value = frames[index];
        pivot.rotation.y = 0;
      } else {
        pivot.rotation.y = angle;
      }
      material.uniforms.opacity.value = opacity;
      renderer.render(scene, camera);
    },
    resize() {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    },
  };
}
