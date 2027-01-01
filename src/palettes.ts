/** Couleurs de l'application. `main` : boutons et barres ; `text` : la même idée, lisible en texte ; `hot` : accent. */
interface Shade {
  bg: string; card: string; ink: string; soft: string; line: string; field: string;
  main: string; on: string; text: string; tint: string;
  hot: string; hotBg: string; hotInk: string;
  /** Tee-shirt du personnage, côté proche et côté éloigné */
  top: string; topFar: string;
}
export interface Palette {
  id: string;
  name: [string, string];
  light: Shade;
  dark: Shade;
}

export const PALETTES: Palette[] = [
  {
    id: 'foret', name: ['Forêt', 'Forest'],
    light: { bg: '#e9efec', card: '#ffffff', ink: '#10241f', soft: '#52675f', line: '#cdd9d4', field: '#f3f7f5', main: '#0b5f4c', on: '#ffffff', text: '#0b5f4c', tint: '#d3e9e1', hot: '#e8481f', hotBg: '#fde3da', hotInk: '#a92e0d', top: '#17806a', topFar: '#11604f' },
    dark: { bg: '#0c1513', card: '#16231f', ink: '#e8f1ed', soft: '#9db3aa', line: '#2c3e38', field: '#0f1b18', main: '#63d9b3', on: '#06251c', text: '#63d9b3', tint: '#1d3d33', hot: '#ff7a52', hotBg: '#43241b', hotInk: '#ffb39c', top: '#2fa98c', topFar: '#1f7561' },
  },
  {
    id: 'ocean', name: ['Océan', 'Ocean'],
    light: { bg: '#e6eff7', card: '#ffffff', ink: '#0c2238', soft: '#4c6478', line: '#c6d7e6', field: '#f2f7fb', main: '#0a5ea8', on: '#ffffff', text: '#0a5ea8', tint: '#cfe4f6', hot: '#f0641e', hotBg: '#fde5d6', hotInk: '#9c3c08', top: '#1f7cc9', topFar: '#155a94' },
    dark: { bg: '#08131e', card: '#10212f', ink: '#e4eff8', soft: '#98b1c5', line: '#25394a', field: '#0b1925', main: '#6cbcff', on: '#04223b', text: '#6cbcff', tint: '#17374f', hot: '#ff8a4c', hotBg: '#432818', hotInk: '#ffbd99', top: '#3b93db', topFar: '#28679b' },
  },
  {
    id: 'energie', name: ['Énergie', 'Energy'],
    light: { bg: '#fbece5', card: '#ffffff', ink: '#2b1510', soft: '#775a51', line: '#ecd2c7', field: '#fef7f4', main: '#c8370d', on: '#ffffff', text: '#b8310a', tint: '#fbd9cb', hot: '#e0342b', hotBg: '#dfe5fb', hotInk: '#2b3f9e', top: '#33488f', topFar: '#25356b' },
    dark: { bg: '#180d0a', card: '#271713', ink: '#f9ebe6', soft: '#c3a399', line: '#462c25', field: '#1e110d', main: '#ff8a5f', on: '#3a1000', text: '#ff8a5f', tint: '#4b251a', hot: '#ff6a4d', hotBg: '#252f57', hotInk: '#b9c6ff', top: '#6c82d6', topFar: '#4c5ea3' },
  },
  {
    id: 'violet', name: ['Violet', 'Violet'],
    light: { bg: '#efecf9', card: '#ffffff', ink: '#1e1638', soft: '#625a7c', line: '#d9d2ee', field: '#f8f6fd', main: '#5a35c0', on: '#ffffff', text: '#5a35c0', tint: '#e0d7f8', hot: '#e6355f', hotBg: '#fcdde6', hotInk: '#a3123a', top: '#7350d6', topFar: '#543a9f' },
    dark: { bg: '#110d1d', card: '#1d172e', ink: '#eeeafa', soft: '#afa5cb', line: '#372e52', field: '#161124', main: '#b59cff', on: '#200f52', text: '#b59cff', tint: '#342a58', hot: '#ff6f91', hotBg: '#471f30', hotInk: '#ffb3c5', top: '#8f72ea', topFar: '#6650aa' },
  },
  {
    id: 'soleil', name: ['Soleil', 'Sunshine'],
    light: { bg: '#fdf3d6', card: '#ffffff', ink: '#2a2110', soft: '#6d5f3f', line: '#eadcb2', field: '#fffbee', main: '#ffc021', on: '#2a2110', text: '#805300', tint: '#ffe9ae', hot: '#e04a1b', hotBg: '#d3eef0', hotInk: '#0b5a63', top: '#12808c', topFar: '#0d5f68' },
    dark: { bg: '#161208', card: '#252010', ink: '#faf3df', soft: '#c0b28c', line: '#433a1f', field: '#1c170b', main: '#ffcb47', on: '#2a2110', text: '#ffcb47', tint: '#483b14', hot: '#ff7f50', hotBg: '#123c41', hotInk: '#9fe3ea', top: '#37a3ae', topFar: '#26747c' },
  },
  {
    id: 'graphite', name: ['Graphite', 'Graphite'],
    light: { bg: '#ececee', card: '#ffffff', ink: '#17181b', soft: '#5b5d64', line: '#d3d4d8', field: '#f6f6f7', main: '#24262b', on: '#ffffff', text: '#24262b', tint: '#dcdde1', hot: '#e5432a', hotBg: '#fbdfd9', hotInk: '#a22813', top: '#4a4e58', topFar: '#353840' },
    dark: { bg: '#0e0f11', card: '#1b1c20', ink: '#f0f0f2', soft: '#a7a9b1', line: '#34363c', field: '#131417', main: '#e6e7ea', on: '#17181b', text: '#e6e7ea', tint: '#33353b', hot: '#ff7257', hotBg: '#46221b', hotInk: '#ffb3a4', top: '#868b97', topFar: '#60646e' },
  },
];

const VARS: Record<keyof Shade, string> = {
  bg: 'bg', card: 'card', ink: 'ink', soft: 'soft', line: 'line', field: 'field', main: 'main', on: 'on-main', text: 'main-text', tint: 'main-soft',
  hot: 'hot', hotBg: 'hot-soft', hotInk: 'hot-ink', top: 'top', topFar: 'top-far',
};
const block = (s: Shade) => (Object.keys(VARS) as (keyof Shade)[]).map((k) => `--${VARS[k]}:${s[k]}`).join(';');

/** Applique une palette en clair, en sombre et en mode automatique. */
export function applyPalette(id: string) {
  const p = PALETTES.find((x) => x.id === id) ?? PALETTES[0];
  let el = document.getElementById('palette');
  if (!el) {
    el = document.createElement('style');
    el.id = 'palette';
    document.head.append(el);
  }
  const dark = block(p.dark);
  el.textContent = `:root{${block(p.light)}}@media (prefers-color-scheme:dark){:root:not([data-theme='light']){${dark}}}:root[data-theme='dark']{${dark}}`;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', p.light.main);
}
