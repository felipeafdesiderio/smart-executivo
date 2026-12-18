import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { setClock, toMinutes, toTime } from './clock';
import type { HeroScene } from './hero-scene';

gsap.registerPlugin(ScrollTrigger);

const hero = document.querySelector<HTMLElement>('[data-hero]');
const canvas = document.querySelector<HTMLCanvasElement>('[data-hero-canvas]');
const START = toMinutes('05:40');
const END = toMinutes('06:00');

if (hero && canvas && document.documentElement.classList.contains('has-motion')) {
  const clock = hero.querySelector('[data-clock]');
  const status = hero.querySelector('[data-hero-status]');
  const [first, second, third] = hero.querySelectorAll<HTMLElement>('[data-hero-copy]');
  const state = { progress: 0, arrival: 0 };
  const pointer = { x: 0, y: 0 };
  let scene: HeroScene | undefined;
  let visible = true;
  let queued = false;

  // Desenha só quando algo muda e a abertura está na tela.
  const draw = () => {
    if (queued || !visible || !scene) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      scene?.setProgress(state.progress);
      scene?.setArrival(state.arrival);
      scene?.setPointer(pointer.x, pointer.y);
      scene?.render();
    });
  };

  const timeline = gsap
    .timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: hero,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.5,
      },
      onUpdate() {
        const p = state.progress;
        setClock(clock, toTime(START + (END - START) * Math.min(p / 0.8, 1)));
        if (status) status.textContent = p < 0.8 ? 'Motorista no local' : 'Hora de sair';
        hero.classList.toggle('hero--dawn', p > 0.6);
        draw();
      },
    })
    .to(state, { progress: 1, duration: 1 }, 0)
    .to(first, { autoAlpha: 0, y: -48, duration: 0.14 }, 0.1)
    .fromTo(second, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.1 }, 0.3)
    .to(second, { autoAlpha: 0, y: -40, duration: 0.08 }, 0.5)
    .fromTo(third, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.1 }, 0.66);

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    draw();
  }).observe(hero);

  // Sem WebGL: desfaz a rolagem e mostra a imagem estática da mesma cena.
  const fallback = () => {
    scene = undefined;
    timeline.scrollTrigger?.kill();
    timeline.kill();
    gsap.set([first, second, third], { clearProps: 'all' });
    hero.classList.remove('hero--dawn');
    hero.classList.add('hero--static');
    setClock(clock, '05:40');
    ScrollTrigger.refresh();
  };

  const start = async () => {
    try {
      const { createHeroScene } = await import('./hero-scene');
      scene = createHeroScene(canvas);
    } catch {
      fallback();
      return;
    }
    canvas.addEventListener('webglcontextlost', fallback);
    hero.classList.add('hero--ready');
    new ResizeObserver(() => {
      scene?.resize();
      draw();
    }).observe(canvas);

    // A única entrada automática da página: o carro chega e estaciona.
    if (window.scrollY > 40) state.arrival = 1;
    gsap.to(state, { arrival: 1, duration: 2.6, ease: 'power3.out', onUpdate: draw });
    draw();

    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const toX = gsap.quickTo(pointer, 'x', {
        duration: 0.9,
        ease: 'power3',
        onUpdate: draw,
      });
      const toY = gsap.quickTo(pointer, 'y', {
        duration: 0.9,
        ease: 'power3',
        onUpdate: draw,
      });
      hero.addEventListener('pointermove', (event) => {
        toX((event.clientX / window.innerWidth) * 2 - 1);
        toY((event.clientY / window.innerHeight) * 2 - 1);
      });
    }
  };
  void start();
}
