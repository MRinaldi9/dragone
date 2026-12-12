import { defineMain } from '@storybook/angular-vite/node';

export default defineMain({
  framework: '@storybook/angular-vite',
  stories: ['../projects/**/*.stories.@(js|jsx|mjs|ts|tsx)'],
  async viteFinal(viteConfig) {
    const { mergeConfig } = await import('vite');
    return mergeConfig(viteConfig, {
      server: {
        watch: {
          ignored: ['**/coverage/**']
        }
      }
    });
  }
});
