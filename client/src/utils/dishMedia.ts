import type { VideoKey } from '../types';

export interface LocalCoverOption {
  label: string;
  path: string;
  videoKey: VideoKey;
}

export const LOCAL_DISH_COVERS: LocalCoverOption[] = [
  { label: 'Entrada · Burrata Brava', path: '/media/dishes/entrada-burrata-brava.webp', videoKey: 'entrada' },
  { label: 'Entrada · Focaccia de Romero', path: '/media/dishes/entrada-focaccia-trufada.webp', videoKey: 'entrada' },
  { label: 'Entrada · Croquetas Serrano', path: '/media/dishes/entrada-croquetas-serrano.webp', videoKey: 'entrada' },
  { label: 'Pizza · Margherita Di Bufala', path: '/media/dishes/pizza-margherita.webp', videoKey: 'pizza' },
  { label: 'Pizza · Pepperoni & Miel Picante', path: '/media/dishes/pizza-pepperoni-miel.webp', videoKey: 'pizza' },
  { label: 'Pizza · Trufa & Setas', path: '/media/dishes/pizza-trufa-setas.webp', videoKey: 'pizza' },
  { label: 'Pasta · Tagliatelle Alfredo', path: '/media/dishes/pasta-alfredo.webp', videoKey: 'pasta' },
  { label: 'Pasta · Rigatoni alla Vodka', path: '/media/dishes/pasta-rigatoni-vodka.webp', videoKey: 'pasta' },
  { label: 'Pasta · Spaghetti Carbonara', path: '/media/dishes/pasta-carbonara.webp', videoKey: 'pasta' },
  { label: 'Burger · Obsidian Double', path: '/media/dishes/burger-obsidian.webp', videoKey: 'burger' },
  { label: 'Burger · Crispy Chicken', path: '/media/dishes/burger-crispy-chicken.webp', videoKey: 'burger' },
  { label: 'Burger · Portobello & Cabra', path: '/media/dishes/burger-portobello.webp', videoKey: 'burger' },
  { label: 'Postre · Volcán de Chocolate', path: '/media/dishes/postre-volcan.webp', videoKey: 'dessert' },
  { label: 'Postre · Tiramisú al Espresso', path: '/media/dishes/postre-tiramisu.webp', videoKey: 'dessert' },
  { label: 'Postre · Panna Cotta', path: '/media/dishes/postre-panna-cotta.webp', videoKey: 'dessert' },
  { label: 'Bebida · Limonada de Albahaca', path: '/media/dishes/bebida-limonada-albahaca.webp', videoKey: 'bebida' },
  { label: 'Bebida · Soda Fresa & Romero', path: '/media/dishes/bebida-soda-fresa.webp', videoKey: 'bebida' },
  { label: 'Bebida · Espresso Tonic Cítrico', path: '/media/dishes/bebida-espresso-tonic.webp', videoKey: 'bebida' },
];

/**
 * Resolves a local cover image for a dish without relying on external URLs.
 * Prioritizes local stored `image_url` (`/media/dishes/...`) and falls back to `video_key` frame.
 */
export function getDishImageUrl(dish: {
  image_url?: string | null;
  video_key?: VideoKey | null;
}): string | null {
  if (dish.image_url && dish.image_url.trim()) {
    return dish.image_url.trim();
  }
  if (dish.video_key) {
    const frame = dish.video_key === 'burger' ? '0120' : dish.video_key === 'entrada' || dish.video_key === 'bebida' ? '0072' : '0155';
    return `/frames/${dish.video_key}/frame_${frame}.webp`;
  }
  return null;
}

/**
 * Resolves the lightweight 720p muted preview MP4 clip matching a local dish cover.
 */
export function getDishClipUrl(dish: { image_url?: string | null }): string | null {
  const path = dish.image_url?.trim();
  if (!path) return null;
  const match = path.match(/^\/media\/dishes\/([a-z0-9-]+)\.webp$/i);
  return match ? `/media/clips/${match[1]}.mp4` : null;
}
