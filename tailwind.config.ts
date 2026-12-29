import type { Config } from "tailwindcss";

const config: Config = { content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"], theme: { extend: { fontFamily: { heading: ['"Cooper BT"', "Georgia", "serif"], label: ['"Avant Garde"', '"Century Gothic"', "sans-serif"] }, colors: { pink: "#FFB5D8", lime: "#C6FF4D", fog: "#D9D9D9" } } } };
export default config;
