import { setClock, toMinutes } from './clock';

const section = document.querySelector<HTMLElement>('[data-day]');

if (section) {
  const clock = section.querySelector('[data-clock]');
  const marker = section.querySelector<HTMLElement>('[data-day-marker]');
  const items = [...section.querySelectorAll<HTMLElement>('[data-day-item]')];

  const activate = (item: HTMLElement) => {
    const { time = '00:00', skyName = '' } = item.dataset;
    section.dataset.sky = skyName;
    setClock(clock, time);
    if (marker) marker.style.transform = `translateX(${(toMinutes(time) / 1440) * 100}%)`;
    for (const other of items)
      other.classList.toggle('day__item--active', other === item);
  };

  activate(items[0]);
  const observer = new IntersectionObserver(
    (entries) => {
      const entry = entries.find((e) => e.isIntersecting);
      if (entry) activate(entry.target as HTMLElement);
    },
    { rootMargin: '-50% 0px -49% 0px' },
  );
  for (const item of items) observer.observe(item);
}
