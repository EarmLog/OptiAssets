/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: '#0D0F14',
        'surface-low': '#13161E',
        surface: '#191D28',
        'surface-high': '#202533',
        'surface-highest': '#272D3D',
        primary: '#7CA2FF',
        'on-primary': '#0B1A3D',
        'primary-container': '#263B6B',
        'on-primary-container': '#D8E2FF',
        secondary: '#9AB0D8',
        success: '#6DD58C',
        warning: '#F2C94C',
        danger: '#F28B82',
        'text-primary': '#ECEFF4',
        'text-secondary': '#A0AAB8',
        'text-muted': '#6E7887',
      },
      borderRadius: {
        '20px': '20px',
        '28px': '28px',
      },
    },
  },
  plugins: [],
};
