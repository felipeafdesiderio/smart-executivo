// bloco | bloco__elemento | bloco--modificador | bloco__elemento--modificador
const word = '[a-z0-9]+(?:-[a-z0-9]+)*';
const bem = `^[a-z][a-z0-9]*(?:-[a-z0-9]+)*(?:__${word})?(?:--${word})?$`;

/** @type {import('stylelint').Config} */
export default {
  extends: ['stylelint-config-standard-scss'],
  rules: {
    // A regra nativa não resolve "&__elemento"; a do stylelint-scss resolve.
    'selector-class-pattern': null,
    'scss/selector-class-pattern': [
      bem,
      {
        resolveNestedSelectors: true,
        message: 'Classe fora do padrão BEM: use bloco__elemento--modificador',
      },
    ],
    // BEM dispensa id e aninhamento profundo.
    'selector-max-id': 0,
    'max-nesting-depth': [2, { ignore: ['pseudo-classes'] }],
  },
};
