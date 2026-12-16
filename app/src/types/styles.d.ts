// Lets TypeScript check a fresh clone, before Expo has generated expo-env.d.ts.
declare module '*.css';
declare module '*.module.css' {
  const classes: Record<string, string>;
  export default classes;
}
