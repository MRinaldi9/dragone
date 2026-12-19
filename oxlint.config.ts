import { defineConfig } from 'oxlint';

export default defineConfig({
  categories: {
    correctness: 'error',
    perf: 'warn',
    restriction: 'error',
    style: 'warn'
  },
  env: {
    browser: true,
    es2024: true,
    node: true,
    'shared-node-browser': true
  },
  ignorePatterns: [
    'scripts/**',
    '**/dist',
    '**/out-tsc',
    '**/node_modules',
    '**/coverage',
    '.agents/**',
    '.claude/**'
  ],
  overrides: [
    {
      files: ['**/*.ts', '**/*.cts', '**/*.mts', '**/*.js', '**/*.cjs', '**/*.mjs'],
      rules: {
        // Eslint
        'capitalized-comments': ['warn', 'always', { ignoreConsecutiveComments: true }],
        curly: ['error', 'multi-line'],
        'for-direction': 'error',
        'func-style': ['off'],
        'id-length': ['error', { checkGeneric: false, exceptions: ['_', 'i', 'j', 'K'] }],
        'import/consistent-type-specifier-style': ['error', 'prefer-inline'],
        'jsdoc/empty-tags': 'error',
        'jsdoc/no-blank-blocks': 'error',
        'max-params': ['error', { max: 4 }],
        'no-array-constructor': 'error',
        'no-async-promise-executor': 'error',
        'no-case-declarations': 'error',
        'no-compare-neg-zero': 'error',
        'no-cond-assign': 'error',
        'no-console': ['error', { allow: ['warn', 'error'] }],
        'no-constant-binary-expression': 'error',
        'no-constant-condition': 'error',
        'no-control-regex': 'error',
        'no-debugger': 'error',
        'no-delete-var': 'error',
        'no-dupe-else-if': 'error',
        'no-duplicate-case': 'error',
        'no-empty': 'error',
        'no-empty-character-class': 'error',
        'no-empty-function': 'error',
        'no-empty-pattern': 'error',
        'no-empty-static-block': 'error',
        'no-ex-assign': 'error',
        'no-extra-boolean-cast': 'error',
        'no-fallthrough': 'error',
        'no-global-assign': 'error',
        'no-invalid-regexp': 'error',
        'no-irregular-whitespace': 'error',
        'no-loss-of-precision': 'error',
        'no-magic-numbers': 'off',
        'no-misleading-character-class': 'error',
        'no-nonoctal-decimal-escape': 'error',
        'no-prototype-builtins': 'error',
        'no-regex-spaces': 'error',
        'no-self-assign': 'error',
        'no-shadow-restricted-names': 'error',
        'no-sparse-arrays': 'error',
        'no-ternary': 'off',
        'no-undefined': 'off',
        'no-unsafe-finally': 'error',
        'no-unsafe-optional-chaining': 'error',
        'no-unused-expressions': 'error',
        'no-unused-labels': 'error',
        'no-unused-private-class-members': 'error',
        'no-unused-vars': [
          'error',
          {
            args: 'all',
            argsIgnorePattern: '^_',
            caughtErrors: 'all',
            caughtErrorsIgnorePattern: '^_',
            destructuredArrayIgnorePattern: '^_',
            ignoreRestSiblings: true,
            varsIgnorePattern: '^_'
          }
        ],
        'no-useless-backreference': 'error',
        'no-useless-catch': 'error',
        'no-useless-escape': ['error', { allowRegexCharacters: ['\\', '.'] }],
        'no-var': 'error',
        'one-var': 'off',
        'oxc/no-async-await': 'off',
        'oxc/no-optional-chaining': 'off',
        'oxc/no-rest-spread-properties': 'off',
        'prefer-const': 'error',
        'prefer-rest-params': 'error',
        'prefer-spread': 'error',
        'require-yield': 'error',
        'sort-imports': 'off',
        // TypeScript
        'typescript/adjacent-overload-signatures': 'error',
        'typescript/ban-ts-comment': 'error',
        'typescript/explicit-function-return-type': [
          'error',
          { allowExpressions: true, allowIIFEs: true }
        ],
        'typescript/explicit-member-accessibility': [
          'error',
          {
            accessibility: 'no-public',
            overrides: { constructors: 'off', methods: 'no-public' }
          }
        ],
        'typescript/method-signature-style': 'off',
        'typescript/no-duplicate-enum-values': 'error',
        'typescript/no-empty-interface': 'error',
        'typescript/no-empty-object-type': 'error',
        'typescript/no-explicit-any': 'warn',
        'typescript/no-extra-non-null-assertion': 'error',
        'typescript/no-inferrable-types': 'error',
        'typescript/no-invalid-void-type': 'off',
        'typescript/no-misused-new': 'error',
        'typescript/no-namespace': 'error',
        'typescript/no-non-null-asserted-optional-chain': 'error',
        'typescript/no-non-null-assertion': 'warn',
        'typescript/no-this-alias': 'error',
        'typescript/no-unnecessary-type-constraint': 'error',
        'typescript/no-unsafe-declaration-merging': 'error',
        'typescript/no-unsafe-function-type': 'error',
        'typescript/no-wrapper-object-types': 'error',
        'typescript/prefer-as-const': 'error',
        'typescript/prefer-namespace-keyword': 'error',
        'typescript/triple-slash-reference': 'error',
        'unicorn/no-null': 'off',
        'unicorn/prefer-spread': 'off',
        'use-isnan': 'error',
        'valid-typeof': 'error'
      }
    },
    {
      files: ['**/*.spec.ts', '**/*.test.ts'],
      plugins: ['typescript', 'vitest', 'eslint', 'oxc'],
      rules: {
        'init-declarations': ['off'],
        'max-params': 'off',
        'max-statements': 'off',
        'typescript/explicit-function-return-type': 'off',
        'vitest/consistent-test-filename': 'off',
        'vitest/expect-expect': 'error',
        'vitest/max-expects': 'off',
        'vitest/no-commented-out-tests': 'warn',
        'vitest/no-conditional-expect': 'error',
        'vitest/no-disabled-tests': 'warn',
        'vitest/no-focused-tests': 'error',
        'vitest/no-hooks': ['warn', { allow: ['afterEach', 'beforeEach'] }],
        'vitest/no-identical-title': 'error',
        'vitest/no-import-node-test': 'error',
        'vitest/no-standalone-expect': 'error',
        'vitest/prefer-called-times': 'off',
        'vitest/prefer-describe-function-title': 'error',
        'vitest/prefer-expect-assertions': [
          'warn',
          {
            onlyFunctionsWithAsyncKeyword: false,
            onlyFunctionsWithExpectInCallback: true
          }
        ],
        'vitest/prefer-hooks-in-order': 'warn',
        'vitest/prefer-hooks-on-top': 'warn',
        'vitest/prefer-importing-vitest-globals': 'off',
        'vitest/prefer-strict-boolean-matchers': 'off',
        'vitest/prefer-strict-equal': 'off',
        'vitest/prefer-to-be': 'warn',
        'vitest/prefer-to-contain': 'warn',
        'vitest/prefer-to-have-length': 'warn',
        'vitest/require-test-timeout': 'off',
        'vitest/valid-describe-callback': 'off',
        'vitest/valid-expect': 'error',
        'vitest/valid-title': 'off'
      }
    }
  ],
  plugins: ['typescript', 'eslint', 'oxc', 'jsdoc']
});
