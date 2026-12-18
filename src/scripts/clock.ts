/** Relógio de dígitos rolantes: cada coluna desliza só quando o número muda. */
export function setClock(clock: Element | null, time: string) {
  if (!(clock instanceof HTMLElement) || clock.dataset.clock === time) return;
  clock.dataset.clock = time;
  const digits = time.replace(':', '');
  clock.querySelectorAll<HTMLElement>('.clock__strip').forEach((strip, i) => {
    strip.style.transform = `translateY(${-10 * Number(digits[i])}%)`;
  });
}

export function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

export function toTime(minutes: number): string {
  const day = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return [Math.floor(day / 60), day % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
}
