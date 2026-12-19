import next from "eslint-config-next/core-web-vitals";
export default [
  ...next,
  { ignores: ["**/.next/**", "**/out/**", "**/node_modules/**"] },
];
