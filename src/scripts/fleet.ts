import { gsap } from 'gsap';
import type { CarSource, CarViewer } from './car-viewer';

const fleet = document.querySelector<HTMLElement>('[data-fleet]');
const stage = fleet?.querySelector<HTMLElement>('[data-fleet-stage]');
const canvas = fleet?.querySelector<HTMLCanvasElement>('[data-fleet-canvas]');

/** Até onde uma foto única gira sem deformar, em radianos (cerca de 29 graus). */
const LIMIT = 0.5;

if (fleet && stage && canvas) {
  const buttons = [...fleet.querySelectorAll<HTMLButtonElement>('[data-fleet-button]')];
  const photos = [...fleet.querySelectorAll<HTMLElement>('[data-fleet-photo]')];
  const panels = [...fleet.querySelectorAll<HTMLElement>('[data-fleet-panel]')];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const sources = new Map<string, CarSource>(
    buttons.map((b) => [b.dataset.fleetButton!, JSON.parse(b.dataset.source!)]),
  );

  // Separados para que arrastar no meio da troca não interrompa a transparência.
  const state = { angle: 0 };
  const fade = { opacity: 1 };
  let goal = 0;
  let current = buttons[0].dataset.fleetButton!;
  let viewer: CarViewer | undefined;
  let queued = false;

  const isFull = () => sources.get(current)!.frames.length > 0;

  const draw = () => {
    if (queued || !viewer) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      viewer?.set(state.angle, fade.opacity);
    });
  };

  const turnTo = (angle: number, duration = 0.5) => {
    goal = angle;
    const degrees = Math.round((angle * 180) / Math.PI);
    stage.setAttribute('aria-valuenow', String(degrees));
    stage.setAttribute('aria-valuetext', `${degrees} graus`);
    gsap.to(state, {
      angle,
      duration: still.matches ? 0 : duration,
      ease: 'power3.out',
      overwrite: true,
      onUpdate: draw,
      onComplete: draw,
    });
  };

  /** Passar do limite é permitido, mas cada vez mais pesado. */
  const resist = (angle: number) => {
    const excess = Math.abs(angle) - LIMIT;
    if (isFull() || excess <= 0) return angle;
    return Math.sign(angle) * (LIMIT + 0.12 * (1 - Math.exp(-excess * 3)));
  };
  const settle = (angle: number) =>
    isFull() ? angle : gsap.utils.clamp(-LIMIT, LIMIT, angle);

  const describe = () => {
    const limit = isFull() ? 180 : Math.round((LIMIT * 180) / Math.PI);
    const name = buttons
      .find((b) => b.dataset.fleetButton === current)
      ?.textContent?.trim();
    stage.setAttribute('aria-label', `Girar ${name}`);
    stage.setAttribute('aria-valuemin', String(-limit));
    stage.setAttribute('aria-valuemax', String(limit));
  };

  const select = async (id: string) => {
    if (id === current) return;
    current = id;
    for (const b of buttons) {
      b.setAttribute('aria-pressed', String(b.dataset.fleetButton === id));
    }
    for (const panel of panels) {
      panel.classList.toggle('fleet__panel--active', panel.dataset.fleetPanel === id);
    }
    for (const photo of photos) {
      photo.classList.toggle('fleet__photo--active', photo.dataset.fleetPhoto === id);
    }
    if (!viewer) return;
    describe();

    // Como um palco giratório: um carro sai girando, o outro chega girando.
    const move = !still.matches;
    const fadeTo = (opacity: number, duration: number) =>
      gsap.to(fade, {
        opacity,
        duration: move ? duration : 0,
        overwrite: true,
        onUpdate: draw,
        onComplete: draw,
      });
    if (move) {
      fadeTo(0, 0.18);
      turnTo(state.angle - 0.35, 0.3);
      await new Promise((resolve) => setTimeout(resolve, 180));
    }
    await viewer.show(sources.get(id)!);
    if (id !== current) return;
    gsap.killTweensOf(state);
    state.angle = move ? 0.45 : 0;
    fadeTo(1, 0.3);
    turnTo(0, 0.8);
  };
  for (const button of buttons) {
    button.addEventListener('click', () => void select(button.dataset.fleetButton!));
  }

  const enableDrag = () => {
    stage.tabIndex = 0;
    stage.setAttribute('role', 'slider');
    stage.setAttribute('aria-valuenow', '0');
    stage.setAttribute('aria-valuetext', '0 graus');
    describe();

    let pointer: number | undefined;
    let startX = 0;
    let startAngle = 0;
    stage.addEventListener('pointerdown', (event) => {
      if (pointer !== undefined || event.button !== 0) return;
      pointer = event.pointerId;
      stage.setPointerCapture(pointer);
      stage.classList.add('fleet__stage--dragging');
      startX = event.clientX;
      startAngle = state.angle;
    });
    stage.addEventListener('pointermove', (event) => {
      if (event.pointerId !== pointer) return;
      const turn = isFull() ? Math.PI * 2 : 1.5;
      const distance = (event.clientX - startX) / stage.clientWidth;
      turnTo(resist(startAngle + distance * turn), 0.25);
    });
    const release = (event: PointerEvent) => {
      if (event.pointerId !== pointer) return;
      pointer = undefined;
      stage.classList.remove('fleet__stage--dragging');
      turnTo(settle(goal), 0.6);
    };
    stage.addEventListener('pointerup', release);
    stage.addEventListener('pointercancel', release);
    stage.addEventListener('keydown', (event) => {
      const step = { ArrowLeft: -0.12, ArrowRight: 0.12 }[event.key];
      if (step === undefined) return;
      event.preventDefault();
      turnTo(settle(goal + step), 0);
    });
  };

  const start = async () => {
    try {
      const { createCarViewer } = await import('./car-viewer');
      viewer = createCarViewer(canvas);
      await viewer.show(sources.get(current)!);
    } catch {
      // Sem WebGL: ficam as fotos paradas.
      viewer = undefined;
      return;
    }
    new ResizeObserver(() => {
      viewer?.resize();
      viewer?.set(state.angle, fade.opacity);
    }).observe(stage);
    canvas.addEventListener('webglcontextlost', () => {
      viewer = undefined;
      fleet.classList.remove('fleet--3d');
    });
    fleet.classList.add('fleet--3d');
    enableDrag();

    // Um balanço, uma única vez, mostra que o carro gira.
    new IntersectionObserver(
      ([entry], observer) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        if (still.matches || state.angle !== 0) return;
        gsap.to(state, {
          keyframes: { angle: [0, -0.32, 0.24, 0], easeEach: 'sine.inOut' },
          duration: 2.6,
          onUpdate: draw,
        });
      },
      { threshold: 0.7 },
    ).observe(stage);
  };

  new IntersectionObserver(
    ([entry], observer) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      void start();
    },
    { rootMargin: '800px' },
  ).observe(stage);
}
