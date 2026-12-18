import { setClock, toMinutes, toTime } from './clock';

const form = document.querySelector<HTMLFormElement>('[data-quote]');

if (form) {
  const section = form.closest('section')!;
  const clock = section.querySelector('[data-clock]');
  const note = section.querySelector('[data-quote-note]');
  // Campos que só fazem sentido para passageiros, não para encomendas.
  const people = [...form.querySelectorAll<HTMLElement>('[data-quote-people]')];
  const date = form.elements.namedItem('data') as HTMLInputElement;
  const time = form.elements.namedItem('hora') as HTMLInputElement;
  const lead = Number(form.dataset.lead);

  const today = new Date();
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  date.min = today.toISOString().slice(0, 10);

  const refresh = () => {
    const parcel = new FormData(form).get('tipo') === 'Encomenda';
    for (const field of people) {
      field.hidden = parcel;
      field.querySelector<HTMLInputElement | HTMLSelectElement>(
        'input, select',
      )!.disabled = parcel;
    }
    if (!time.value) return;
    const departure = toMinutes(time.value);
    setClock(clock, toTime(departure - lead));
    if (note) {
      const eve = departure < lead ? ' da véspera' : '';
      note.textContent = `Motorista no local${eve}, ${lead} minutos antes das ${time.value}`;
    }
  };
  form.addEventListener('input', refresh);
  refresh();

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const value = (name: string) => String(data.get(name) ?? '').trim();
    const message = [
      'Olá! Gostaria de um orçamento de transporte executivo.',
      '',
      `Tipo: ${value('tipo')}`,
      `Saindo de: ${value('origem')}`,
      `Indo para: ${value('destino')}`,
      `Data: ${value('data').split('-').reverse().join('/')}`,
      `Horário de saída: ${value('hora')}`,
      data.has('passageiros') && `Passageiros: ${value('passageiros')}`,
      value('motorista') !== '' && `Preferência de motorista: ${value('motorista')}`,
      data.has('nota') && 'Preciso de nota fiscal para empresa.',
    ].filter((line) => line !== false);
    const url = `https://wa.me/${form.dataset.phone}?text=${encodeURIComponent(message.join('\n'))}`;
    window.open(url, '_blank', 'noopener');
  });
}
