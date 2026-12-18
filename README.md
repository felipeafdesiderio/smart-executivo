# Smart Executivo

Site institucional em [Astro](https://astro.build), TypeScript e SCSS com BEM. O resultado é HTML estático, que roda em qualquer hospedagem.

## Começar

Requer Node 22.23.4+ ou 24.15+.

```bash
npm install
npm run dev
```

| Comando           | O que faz                                 |
| ----------------- | ----------------------------------------- |
| `npm run dev`     | Servidor local em `http://localhost:4321` |
| `npm run build`   | Gera o site em `dist/`                    |
| `npm run preview` | Abre o build localmente                   |
| `npm run check`   | Verifica tipos, SCSS/BEM e formatação     |
| `npm run format`  | Formata o projeto                         |

## Estrutura

```
public/              arquivos servidos como estão (favicon, imagem de compartilhamento)
src/
  config/site.ts     dados da empresa, menu e minutos de antecedência
  data/              conteúdo: horários do dia, frota e perguntas
  components/        seções da página e peças menores
  scripts/           animações e formulário
  pages/             cada arquivo vira uma rota
  styles/
    abstracts/       breakpoints e funções do Sass (não geram CSS)
    base/            tokens (cores, fontes, espaços, curvas), reset e tipografia
    layout/          container
    blocks/          um arquivo por bloco BEM
docs/                ficha da frota e origem das fotos
```

## Animações

| Arquivo                 | O que faz                                                     |
| ----------------------- | ------------------------------------------------------------- |
| `scripts/car.ts`        | Desenha o carro em Three.js, só com código                    |
| `scripts/hero-scene.ts` | Céu, asfalto, faróis e câmera da abertura                     |
| `scripts/hero.ts`       | Liga a rolagem à cena com GSAP ScrollTrigger                  |
| `scripts/day.ts`        | Troca a hora e a cor do céu em "um dia"                       |
| `scripts/fleet.ts`      | Troca de carro, arraste e teclado na frota                    |
| `scripts/car-viewer.ts` | Gira a foto do carro em relevo, ou uma sequência de 360 graus |
| `scripts/quote.ts`      | Calcula a chegada do motorista e monta a mensagem do WhatsApp |

Quem prefere menos movimento, ou usa navegador sem WebGL ou JavaScript, vê `assets/abertura.jpg` no lugar da cena. Ao mudar o carro ou as cores do céu, gere essa imagem de novo.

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

- [ ] Preencher os `TODO` de `src/config/site.ts`
- [ ] Trocar as fotos de `src/assets/frota/` pelas reais, ou confirmar a autorização de uso (ver `docs/creditos-imagens.md`)
- [ ] Confirmar os lugares de cada carro em `src/data/fleet.ts`
- [ ] Revisar os textos com o dono
- [ ] Trocar o favicon pelo logo e criar a imagem de compartilhamento
- [ ] Definir `PUBLIC_SITE_URL` na hospedagem com o domínio final

Sem `PUBLIC_SITE_URL`, o site sai com `noindex`. Com ela, o build falha se o WhatsApp ainda for o provisório.

## TypeScript

Fixado na versão 6 porque o `@astrojs/check` ainda não aceita a 7.
