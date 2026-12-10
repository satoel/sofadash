import js from '@eslint/js';
import tseslint from 'typescript-eslint';

const tizenOutsidePlatform = {
  selector: 'Identifier[name="tizen"]',
  message: 'Only app/src/platform may touch tizen.*. Use PlatformAdapter.',
};

export default tseslint.config(
  { ignores: ['dist', '.dev', 'reference', 'design', 'node_modules'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['scripts/**', '*.js'],
    languageOptions: {
      globals: {
        console: 'readonly',
        process: 'readonly',
        Buffer: 'readonly',
        localStorage: 'readonly',
        URL: 'readonly',
      },
    },
  },
  {
    files: ['app/src/**'],
    ignores: ['app/src/platform/**'],
    rules: { 'no-restricted-syntax': ['error', tizenOutsidePlatform] },
  },
);
