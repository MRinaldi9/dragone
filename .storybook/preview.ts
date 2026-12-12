import addonA11y from '@storybook/addon-a11y';
import addonDocs from '@storybook/addon-docs';
import { componentWrapperDecorator, moduleMetadata, definePreview } from '@storybook/angular-vite';

import { ThemeWrapper } from './theme-wrapper';

export default definePreview({
  parameters: {
    docs: {
      codePanel: true
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i
      }
    }
  },
  globalTypes: {
    darkMode: {
      name: 'Dark Mode',
      description: 'Global control for enabling dark mode',
      toolbar: {
        icon: 'sun',
        items: ['light', 'dark'],
        dynamicTitle: true,
        title: 'Dark Mode'
      }
    },
    ngDevMode: {
      name: 'Angular Dev Mode',
      description: 'Global control for enabling Angular dev mode',
      toolbar: {
        icon: 'power',
        items: ['true', 'false'],
        dynamicTitle: true,
        title: 'Angular Dev Mode'
      }
    }
  },
  initialGlobals: {
    darkMode: 'light'
  },
  decorators: [
    moduleMetadata({ imports: [ThemeWrapper] }),
    componentWrapperDecorator(ThemeWrapper, ({ globals: { darkMode, ngDevMode } }) => ({
      darkMode,
      ngDevMode
    }))
  ],
  addons: [addonDocs(), addonA11y()]
});
