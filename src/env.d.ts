declare const __TARGET__: 'chrome' | 'firefox' | 'web';
declare module '*.png' { const src: string; export default src; }
