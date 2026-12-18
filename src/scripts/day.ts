import { setClock, toMinutes } from './clock';

const section = document.querySelector<HTMLElement>('[data-day]');

if (section) {
  const clock = section.querySelector('[data-clock]');
  const marker = section.querySelector<HTMLElement>('[data-day-marker]');
  const items = [...section.querySelectorAll<HTMLElement>('[data-day-item]')];
  const wide = matchMedia('(width >= 48rem)');

  const activate = (item: HTMLElement) => {
    const { time = '00:00', skyName = '' } = item.dataset;
    section.dataset.sky = skyName;
    setClock(clock, time);
    if (marker) marker.style.transform = `translateX(${(toMinutes(time) / 1440) * 100}%)`;
    for (const other of items)
      other.classList.toggle('day__item--active', other === item);
  };

  section.classList.add('day--live');
  activate(items[0]);

  // A linha de leitura fica no meio da área livre. No celular, o relógio preso
  // no topo ocupa parte da tela, então ela desce um pouco.
  let observer: IntersectionObserver | undefined;
  const observe = () => {
    observer?.disconnect();
    const line = wide.matches ? 50 : 62;
    observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.find((e) => e.isIntersecting);
        if (entry) activate(entry.target as HTMLElement);
      },
      { rootMargin: `-${line}% 0px -${99 - line}% 0px` },
    );
    for (const item of items) observer.observe(item);
  };
  observe();
  wide.addEventListener('change', observe);
}
