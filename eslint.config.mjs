import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";
const config = [...next, ...ts, { rules: { "@next/next/no-img-element": "off", "jsx-a11y/alt-text": "off", "react-hooks/set-state-in-effect": "off", "react-hooks/refs": "off", "react-hooks/purity": "off", "react-hooks/static-components": "off", "react-hooks/immutability": "off" } }, { ignores: [".next/**", "next-env.d.ts", "supabase/**"] }];
export default config;
