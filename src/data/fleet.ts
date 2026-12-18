import commander from '@/assets/frota/commander.png';
import corolla from '@/assets/frota/corolla.png';
import spin from '@/assets/frota/spin.png';
import sw4 from '@/assets/frota/sw4.png';

/**
 * TODO: com a versão de cada carro confirmada, informar os lugares do Commander,
 * da SW4 e da Spin.
 */
export const fleet = [
  {
    id: 'corolla',
    name: 'Corolla híbrido',
    year: '2022',
    use: 'Executivo sozinho ou até 4 passageiros, em silêncio e com conforto.',
    details: ['Até 4 passageiros', 'Porta-malas de 470 litros'],
    photo: corolla,
  },
  {
    id: 'commander',
    name: 'Jeep Commander',
    year: '2025',
    use: 'Para receber um convidado, viajar em família ou levar mais bagagem.',
    details: ['SUV de grande porte'],
    photo: commander,
  },
  {
    id: 'sw4',
    name: 'Toyota SW4',
    year: '2024',
    use: 'Para viagens longas, estrada e bastante espaço a bordo.',
    details: ['SUV de grande porte'],
    photo: sw4,
  },
  {
    id: 'spin',
    name: 'Chevrolet Spin',
    year: '',
    use: 'Para equipes e famílias que viajam juntas, com as malas.',
    details: ['Minivan espaçosa'],
    photo: spin,
  },
];
