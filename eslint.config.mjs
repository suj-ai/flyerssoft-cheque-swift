// Shared ESLint config for the whole monorepo (flat config).
// Besides code quality, it enforces the architecture and brand rules described in
// README.md and apps/frontend/DESIGN_GUIDELINES.md.
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const HEX = '#[0-9a-fA-F]{3,8}\\b';

const COMPETING_UI_LIBRARIES = [
  '@mui/*',
  'antd',
  '@chakra-ui/*',
  '@mantine/*',
  'bootstrap',
  'react-bootstrap',
  'styled-components',
  '@emotion/*',
  '@headlessui/*',
  'flowbite-react',
];

/** Third-party SDKs belong in apps/backend/src/external-services, never in features. */
const VENDOR_SDKS = [
  'axios',
  'node-fetch',
  'resend',
  'stripe',
  '@sendgrid/*',
  '@aws-sdk/*',
  'twilio',
  'openai',
  '@anthropic-ai/*',
];

export default tseslint.config(
  { ignores: ['**/dist/**', '**/coverage/**', '**/node_modules/**', '**/.turbo/**'] },

  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },

  // ── Backend (NestJS) ────────────────────────────────────────────────────────
  {
    files: ['apps/backend/**/*.ts'],
    languageOptions: { globals: { ...globals.node, ...globals.jest } },
    rules: {
      // Nest DI reads constructor parameter types at runtime: they must stay value imports.
      '@typescript-eslint/consistent-type-imports': 'off',
    },
  },
  {
    files: ['apps/backend/src/features/**/*.ts'],
    ignores: ['**/__tests__/**', '**/__seed__/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '../../*/controllers/*',
                '../../*/services/*',
                '../../*/repositories/*',
                '../../*/dto/*',
                '../../*/types/*',
              ],
              message: "Import another feature through its public index: '../../<feature>'.",
            },
            {
              group: VENDOR_SDKS,
              message: 'Wrap third-party clients in src/external-services and inject them.',
            },
          ],
        },
      ],
    },
  },
  {
    files: [
      'apps/backend/src/features/*/controllers/**/*.ts',
      'apps/backend/src/features/*/services/**/*.ts',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@nestjs/mongoose',
              message: 'Data access goes through the feature repository.',
            },
            { name: 'mongoose', message: 'Data access goes through the feature repository.' },
          ],
          patterns: [
            {
              group: [
                '../../*/controllers/*',
                '../../*/services/*',
                '../../*/repositories/*',
                '../../*/dto/*',
                '../../*/types/*',
              ],
              message: "Import another feature through its public index: '../../<feature>'.",
            },
            {
              group: VENDOR_SDKS,
              message: 'Wrap third-party clients in src/external-services and inject them.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/backend/src/database/seed.ts', 'apps/backend/scripts/**'],
    rules: { 'no-console': 'off' },
  },

  // ── Plain JS tooling files (jest/eslint configs, scripts) ───────────────────
  {
    files: ['**/*.{js,cjs}'],
    languageOptions: { sourceType: 'commonjs', globals: globals.node },
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
  {
    files: ['**/*.mjs'],
    languageOptions: { sourceType: 'module', globals: globals.node },
  },

  // ── Frontend (React) ────────────────────────────────────────────────────────
  {
    files: ['apps/frontend/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },
  {
    files: ['apps/frontend/src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/features/*/*'],
              message: "Import features through their public barrel: '@/features/<name>'.",
            },
            {
              group: COMPETING_UI_LIBRARIES,
              message:
                'Build UI with shadcn/ui primitives from @/components/ui (see DESIGN_GUIDELINES.md).',
            },
          ],
        },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: `JSXAttribute[name.name='className'] Literal[value=/${HEX}/]`,
          message: 'No raw hex colours: use brand token utilities (text-ink, bg-surface-raised…).',
        },
        {
          selector: `CallExpression[callee.name=/^(cn|cva|clsx)$/] Literal[value=/${HEX}/]`,
          message: 'No raw hex colours: use brand token utilities (text-ink, bg-surface-raised…).',
        },
        {
          selector:
            'Literal[value=/(bg|text|border|from|to|via|fill|stroke|ring|shadow)-\\[(#|rgb|hsl)/]',
          message: 'No arbitrary colour values: add a token to globals.css instead.',
        },
        {
          selector: "JSXAttribute[name.name='style']",
          message:
            'No inline styles: use Tailwind token utilities. Dynamic values go through CSS variables in globals.css.',
        },
      ],
    },
  },
  {
    // Only the HTTP layer talks to axios directly.
    files: [
      'apps/frontend/src/features/**/*.{ts,tsx}',
      'apps/frontend/src/components/**/*.{ts,tsx}',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'axios', message: "Use `api` from '@/lib/http' so errors are normalized." },
          ],
          patterns: [
            {
              group: ['@/features/*/*'],
              message: "Import features through their public barrel: '@/features/<name>'.",
            },
            {
              group: COMPETING_UI_LIBRARIES,
              message:
                'Build UI with shadcn/ui primitives from @/components/ui (see DESIGN_GUIDELINES.md).',
            },
          ],
        },
      ],
    },
  },
  {
    // shadcn primitives export variants next to components.
    files: ['apps/frontend/src/components/ui/**/*.tsx'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },

  prettier,
);
