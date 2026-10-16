import { PogCat } from './PogCat';

/**
 * Skoro průhledná šedá kočka jako vodoznak na pozadí (dashboard, výběr
 * serverů). Grayscale + nízká opacita; vnitřní animace PogCat (mrkání,
 * ocásek, dýchání) zůstávají — pozadí tak jemně žije.
 */
export function CatWatermark({ fixed = false }: { fixed?: boolean }) {
  return (
    <div aria-hidden className={`cat-watermark pointer-events-none inset-0 -z-10 overflow-hidden ${fixed ? 'fixed' : 'absolute'}`}>
      <div className="watermark-cat">
        <div className="watermark-ring" /><PogCat className="w-full" />
      </div>
    </div>
  );
}
