# Smart Executivo

Site institucional da Smart Executivo — transporte executivo com motorista em Indaiatuba (SP), 24 horas. Landing page em uma única rota, com seções de apresentação, rotina do dia, público-alvo, frota, FAQ e formulário de orçamento via WhatsApp.

**Site em produção:** [smart-executivo.vercel.app](https://smart-executivo.vercel.app)

O build gera **HTML, CSS e JavaScript estáticos** (`dist/`). Não há backend nem banco de dados; qualquer hospedagem de arquivos estáticos serve, e o projeto está configurado para a [Vercel](#hospedagem).

## Tecnologias

### Core

| Tecnologia | Papel no projeto |
| ---------- | ---------------- |
| [Astro](https://astro.build) 7 | Framework do site: componentes `.astro`, rotas em `src/pages/`, build estático e otimização de imagens no pipeline do Vite. |
| [TypeScript](https://www.typescriptlang.org) 6 | Tipagem em componentes, dados (`src/data/`), scripts de animação e utilitários. Config strict via `astro/tsconfigs/strict` e alias `@/*` → `src/*`. |
| [Node.js](https://nodejs.org) 22.23.4+ ou 24.15+ | Runtime exigido pelo `package.json` (`engines`). |

### Estilo e CSS

| Tecnologia | Papel no projeto |
| ---------- | ---------------- |
| [Sass (SCSS)](https://sass-lang.com) | Estilos com `@use`/`@forward`, tokens de design, reset e um arquivo por bloco em `src/styles/blocks/`. |
| [BEM](https://getbem.com) | Convenção de classes (bloco, elemento, modificador). O Stylelint ajuda a manter o padrão. |
| [Stylelint](https://stylelint.io) + [stylelint-config-standard-scss](https://github.com/stylelint-scss/stylelint-config-standard-scss) | Lint de SCSS (`npm run lint:css`). |
| [PostCSS](https://postcss.org) | Integrado ao pipeline do Astro/Vite para o CSS gerado no build. |

### Animação e 3D (cliente)

| Tecnologia | Papel no projeto |
| ---------- | ---------------- |
| [Three.js](https://threejs.org) | Cena WebGL da abertura: carro, céu, asfalto e faróis (`scripts/car.ts`, `scripts/hero-scene.ts`). |
| [GSAP](https://gsap.com) + ScrollTrigger | Animações ligadas à rolagem na hero e transições em outras seções (`scripts/hero.ts`, `scripts/fleet.ts`, etc.). |

Quem usa **redução de movimento**, **sem WebGL** ou **sem JavaScript** vê a imagem estática `src/assets/abertura.jpg` no lugar da cena 3D. Se alterar o visual da abertura, regenere essa imagem.

### Conteúdo, SEO e descoberta

| Tecnologia | Papel no projeto |
| ---------- | ---------------- |
| [@astrojs/sitemap](https://docs.astro.build/en/guides/integrations-guide/sitemap/) | Gera `sitemap-index.xml` no build, usando `site` do `astro.config.mjs`. |
| Meta tags + Open Graph | `src/components/Seo.astro`: título, descrição, canonical, `og:*`. |
| [Schema.org](https://schema.org) JSON-LD | `LocalBusiness` embutido no HTML para buscadores. |
| `src/pages/robots.txt.ts` | Rota que serve `robots.txt` no build. |
| Variável `PUBLIC_SITE_URL` | Domínio canônico (com `https`, sem barra final). Sem ela, o site publica com `noindex`; com ela, o build valida que o WhatsApp não é placeholder (`src/config/site.ts`). |

### Tipografia

| Tecnologia | Papel no projeto |
| ---------- | ---------------- |
| [@fontsource-variable/archivo](https://fontsource.org/fonts/archivo) | Fonte **Archivo** (variável) auto-hospedada, sem depender de Google Fonts em produção. |

### Qualidade de código

| Tecnologia | Papel no projeto |
| ---------- | ---------------- |
| [@astrojs/check](https://docs.astro.build/en/guides/typescript/#astro-check) | Checagem de tipos em arquivos `.astro` (`astro check`, parte do `npm run check`). |
| [Prettier](https://prettier.io) + [prettier-plugin-astro](https://github.com/withastro/prettier-plugin-astro) | Formatação de TS, SCSS, Astro e JSON. |

> O TypeScript está na **versão 6** de propósito: o `@astrojs/check` ainda não suporta o TypeScript 7.

### Hospedagem

| Tecnologia | Papel no projeto |
| ---------- | ---------------- |
| [Vercel](https://vercel.com) | Deploy de produção; repositório GitHub conectado — push na branch **`main`** atualiza [smart-executivo.vercel.app](https://smart-executivo.vercel.app). |
| `vercel.json` | Framework Astro, `npm run build` e pasta de saída `dist/`. |

### Integrações de negócio

- **WhatsApp** — links `wa.me` montados em `src/lib/whatsapp.ts`; o bloco de orçamento (`scripts/quote.ts`) calcula a chegada do motorista e preenche a mensagem antes de abrir o app.
- **Dados centralizados** — `src/config/site.ts` (empresa, menu, WhatsApp), `src/data/` (horários do dia, frota, FAQ).

## Começar

Requer Node 22.23.4+ ou 24.15+.

```bash
npm install
npm run dev
```

| Comando              | O que faz                                      |
| -------------------- | ---------------------------------------------- |
| `npm run dev`        | Servidor local em `http://localhost:4321`      |
| `npm run build`      | Gera o site em `dist/`                         |
| `npm run preview`    | Abre o build localmente                        |
| `npm run check`      | Tipos (`astro check`), SCSS e Prettier         |
| `npm run format`     | Formata o projeto                              |
| `npm run lint:css`   | Lint do SCSS                                   |
| `npm run lint:css:fix` | Corrige o que o Stylelint conseguir automatizar |

### Variáveis de ambiente

Copie `.env.example` para `.env` e preencha quando for testar SEO ou build “ao vivo”:

```bash
PUBLIC_SITE_URL=https://smart-executivo.vercel.app
```

Em desenvolvimento local, pode deixar vazio: o site roda normalmente, mas com `noindex` e URL canônica apontando para `localhost`.

## Estrutura

```
public/              arquivos servidos como estão (favicon, imagem de compartilhamento)
src/
  config/site.ts     dados da empresa, menu e minutos de antecedência
  data/              conteúdo: horários do dia, frota e perguntas
  components/        seções da página e peças menores (Header, Hero, Fleet, Seo…)
  layouts/           BaseLayout (shell HTML + Seo)
  lib/               utilitários (ex.: WhatsApp)
  scripts/           JavaScript do cliente: animações e orçamento
  pages/             cada arquivo vira uma rota (/, 404, robots.txt)
  styles/
    abstracts/       breakpoints e funções do Sass (não geram CSS)
    base/            tokens (cores, fontes, espaços, curvas), reset e tipografia
    layout/          container
    blocks/          um arquivo por bloco BEM
docs/                ficha da frota e origem das fotos
vercel.json          configuração de build na Vercel
```

## Animações

| Arquivo                 | O que faz                                                     |
| ----------------------- | ------------------------------------------------------------- |
| `scripts/car.ts`        | Desenha o carro em Three.js, só com código                    |
| `scripts/hero-scene.ts` | Céu, asfalto, faróis e câmera da abertura                     |
| `scripts/hero.ts`       | Liga a rolagem à cena com GSAP ScrollTrigger                  |
| `scripts/day.ts`        | Troca a hora e a cor do céu em “um dia”                       |
| `scripts/fleet.ts`      | Chegada, saída e reflexo de luz dos carros da frota           |
| `scripts/quote.ts`      | Calcula a chegada do motorista e monta a mensagem do WhatsApp |
| `scripts/clock.ts`      | Relógios animados nas seções que exibem horário               |

## SCSS e BEM

Para criar um bloco, adicione `styles/blocks/_nome.scss` e inclua `@use 'blocks/nome';` em `main.scss`.

```scss
@use '../abstracts' as *;

.card {
  &__title {
  }

  &--featured {
  }

  @include up('md') {
  }
}
```

- Cores, fontes e espaços vêm de `base/_tokens.scss`.
- Elemento não contém elemento: `.card__title`, nunca `.card__header__title`.
- O Stylelint acusa classes fora do padrão.

## Antes de publicar

- [ ] Preencher os `TODO` de `src/config/site.ts` (e-mail, Instagram, `ogImage`, etc.)
- [ ] Trocar as fotos de `src/assets/frota/` pelas reais, ou confirmar a autorização de uso (ver `docs/creditos-imagens.md`)
- [ ] Confirmar os lugares de cada carro em `src/data/fleet.ts`
- [ ] Revisar os textos com o dono
- [ ] Trocar o favicon pelo logo e criar a imagem de compartilhamento em `public/`
- [ ] Garantir `PUBLIC_SITE_URL` na Vercel (produção) com o domínio final — hoje: `https://smart-executivo.vercel.app`

Sem `PUBLIC_SITE_URL`, o site sai com `noindex`. Com ela, o build falha se o WhatsApp ainda for o número placeholder em `site.ts`.

## Repositório

Código-fonte: [github.com/felipeafdesiderio/smart-executivo](https://github.com/felipeafdesiderio/smart-executivo)