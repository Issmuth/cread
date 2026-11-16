// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

// Every interface string in screens and components comes from the Copy_Table (5.5).
const copyTableMessage = 'Interface text must come from the Copy_Table (src/copy), not a string literal.';

// Screens, components and routes reach the Repository_Layer only through the Query_Layer and the
// registry, never the Mock_Backend (74.5).
const mockImportMessage = 'Use the Query_Layer (src/query) or the registry (src/data/registry), not the Mock_Backend.';

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', '.expo/*'],
  },
  {
    files: ['src/screens/**/*.{ts,tsx}', 'src/components/**/*.{ts,tsx}', 'src/app/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['@/data/mock', '@/data/mock/**', '**/data/mock', '**/data/mock/**'], message: mockImportMessage },
          ],
        },
      ],
    },
  },
  {
    files: ['src/screens/**/*.{ts,tsx}', 'src/components/**/*.{ts,tsx}'],
    ignores: ['**/__tests__/**', '**/*.test.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        { selector: 'JSXText[value=/\\S/]', message: copyTableMessage },
        {
          selector: ':matches(JSXElement, JSXFragment) > JSXExpressionContainer > Literal[value=/\\S/]',
          message: copyTableMessage,
        },
        {
          selector: ':matches(JSXElement, JSXFragment) > JSXExpressionContainer > TemplateLiteral',
          message: copyTableMessage,
        },
        {
          selector:
            'JSXAttribute[name.name=/^(accessibilityLabel|accessibilityHint|aria-label|placeholder|title|label)$/] > Literal',
          message: copyTableMessage,
        },
      ],
    },
  },
]);
