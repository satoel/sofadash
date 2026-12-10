/** Injected by esbuild. */
declare const __DEV__: boolean;
declare const __VERSION__: string;

declare module '*.css';

/** The file's text. */
declare module '*?raw' {
  const text: string;
  export default text;
}
