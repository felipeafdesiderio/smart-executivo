const fleet = document.querySelector<HTMLElement>('[data-fleet]');
const stage = fleet?.querySelector<HTMLElement>('[data-fleet-stage]');
const shine = fleet?.querySelector<HTMLElement>('[data-fleet-shine]');
const light = fleet?.querySelector<HTMLElement>('[data-fleet-light]');

const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
const EASE_IN_OUT = 'cubic-bezier(0.77, 0, 0.175, 1)';

if (fleet && stage && shine && light) {
  const buttons = [...fleet.querySelectorAll<HTMLButtonElement>('[data-fleet-button]')];
  const photos = [...fleet.querySelectorAll<HTMLImageElement>('[data-fleet-photo]')];
  const panels = [...fleet.querySelectorAll<HTMLElement>('[data-fleet-panel]')];
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  const stop = () => {
    for (const element of [...photos, shine, light]) {
      for (const animation of element.getAnimations()) animation.cancel();
    }
  };

  /** Os carros olham para a esquerda: chegam pela direita e param no lugar. */
  const arrive = (photo: HTMLImageElement) => {
    if (still.matches) {
      photo.animate([{ opacity: 0 }, { opacity: 1 }], 200);
      return;
    }
    photo.animate(
      [
        { transform: 'translateX(22%)', opacity: 0 },
        { opacity: 1, offset: 0.4 },
        { transform: 'translateX(0)', opacity: 1 },
      ],
      { duration: 900, easing: EASE_OUT },
    );
    // A luz só passa depois que o carro estaciona.
    shine.style.maskImage = `url("${photo.currentSrc || photo.src}")`;
    const timing = { delay: 650, duration: 1000 };
    shine.animate([{ visibility: 'visible' }, { visibility: 'visible' }], timing);
    light.animate(
      [
        { transform: 'translateX(-150%) skewX(-14deg)' },
        { transform: 'translateX(300%) skewX(-14deg)' },
      ],
      {
        ...timing,
        easing: EASE_IN_OUT,
      },
    );
  };

  const leave = (photo: HTMLImageElement) => {
    if (still.matches) return;
    photo.animate(
      [
        { transform: 'translateX(0)', opacity: 1, visibility: 'visible' },
        { transform: 'translateX(-14%)', opacity: 0, visibility: 'visible' },
      ],
      { duration: 260, easing: EASE_OUT },
    );
  };

  const select = (id: string) => {
    stop();
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.fleetButton === id));
    }
    for (const panel of panels) {
      panel.classList.toggle('fleet__panel--active', panel.dataset.fleetPanel === id);
    }
    for (const photo of photos) {
      const active = photo.dataset.fleetPhoto === id;
      if (!active && photo.classList.contains('fleet__photo--active')) leave(photo);
      photo.classList.toggle('fleet__photo--active', active);
      if (active) arrive(photo);
    }
  };
  for (const button of buttons) {
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') !== 'true')
        select(button.dataset.fleetButton!);
    });
  }

  // Na primeira vez que a seção aparece, o carro também chega.
  if (!still.matches && stage.getBoundingClientRect().top > window.innerHeight) {
    stage.style.opacity = '0';
    new IntersectionObserver(
      ([entry], observer) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        stage.style.opacity = '';
        stop();
        const active = photos.find((p) => p.classList.contains('fleet__photo--active'));
        if (active) arrive(active);
      },
      { threshold: 0.35 },
    ).observe(stage);
  }
}
