/// <reference types="storybook/test" />
declare module '*.css';

interface Window {
  ngDevMode: boolean;
}

declare module '*.md' {
  const content: string;
  export default content;
}
