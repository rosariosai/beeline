/** The Beeline bee (2.5.4 logo): a bee whose body is a bookmark ribbon, on a light rounded chip so it reads on dark themes. Same image as the extension icon. */
/** The phone page is one file, so it supplies the logo as a data address. */
let logoSrc = 'icons/128.png';
export const setLogoSrc = (src: string) => { logoSrc = src; };
export function BeeLogo() {
  return <img src={logoSrc} className="bee-logo" alt="" aria-hidden="true" width={34} height={34} draggable={false} />;
}
