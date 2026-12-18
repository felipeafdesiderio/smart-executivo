/**
 * Dados da empresa em um só lugar. Troque aqui e o site inteiro acompanha:
 * cabeçalho, rodapé, links de WhatsApp, SEO e dados estruturados.
 */
const PLACEHOLDER_WHATSAPP = '5500000000000';

export const site = {
  name: 'Smart Executivo',
  title: 'Transporte executivo em Indaiatuba, 24 horas | Smart Executivo',
  description:
    'Transporte executivo com motorista em Indaiatuba, 24 horas. O motorista chega 20 minutos antes, em carro preto, para empresas e pessoas.',
  locale: 'pt-BR',

  /** TODO: só dígitos, com DDI e DDD. Ex.: 5511987654321 */
  whatsapp: PLACEHOLDER_WHATSAPP,
  whatsappMessage: 'Olá! Gostaria de um orçamento de transporte executivo.',

  /** TODO: preencher. Campos vazios não aparecem no site. */
  email: '',
  city: 'Indaiatuba',
  state: 'SP',
  instagram: '',

  /** Imagem de compartilhamento (1200x630) em /public. Ex.: '/og.jpg' */
  ogImage: '',
};

/** Minutos de antecedência do motorista. Usado na abertura e no orçamento. */
export const ARRIVAL_LEAD = 20;

export const navigation = [
  { label: 'Um dia com a gente', href: '/#dia' },
  { label: 'Empresas e pessoas', href: '/#para-quem' },
  { label: 'Frota', href: '/#frota' },
];

/** O site só é indexável depois que o domínio final estiver configurado. */
export const isLive = Boolean(import.meta.env.PUBLIC_SITE_URL);

if (isLive && site.whatsapp === PLACEHOLDER_WHATSAPP) {
  throw new Error('Preencha o WhatsApp em src/config/site.ts antes de publicar.');
}
