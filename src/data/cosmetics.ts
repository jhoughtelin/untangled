export interface CosmeticItem {
  id: string;
  name: string;
  category: 'dot' | 'line' | 'background' | 'effect';
  price: number;
  preview: string;
}

export const COSMETICS: CosmeticItem[] = [
  { id: 'classic_dot', name: 'Classic', category: 'dot', price: 0, preview: 'Simple circles' },
  { id: 'gem_dot', name: 'Gems', category: 'dot', price: 200, preview: 'Sparkling gems' },
  { id: 'star_dot', name: 'Stars', category: 'dot', price: 350, preview: 'Shining stars' },
  { id: 'flower_dot', name: 'Flowers', category: 'dot', price: 500, preview: 'Blooming flowers' },
  { id: 'neon_dot', name: 'Neon', category: 'dot', price: 750, preview: 'Glowing neon rings' },

  { id: 'solid_line', name: 'Solid', category: 'line', price: 0, preview: 'Clean solid lines' },
  { id: 'glow_line', name: 'Glow', category: 'line', price: 200, preview: 'Soft glowing lines' },
  { id: 'dashed_line', name: 'Dashed', category: 'line', price: 300, preview: 'Dashed pattern' },
  { id: 'rainbow_line', name: 'Rainbow', category: 'line', price: 600, preview: 'Rainbow gradient' },
  { id: 'dotted_line', name: 'Dotted', category: 'line', price: 400, preview: 'Dotted trail' },

  { id: 'default_bg', name: 'Midnight', category: 'background', price: 0, preview: 'Deep blue' },
  { id: 'dark_bg', name: 'Dark Mode', category: 'background', price: 150, preview: 'Pure black' },
  { id: 'paper_bg', name: 'Paper', category: 'background', price: 300, preview: 'Warm paper texture' },
  { id: 'chalk_bg', name: 'Chalkboard', category: 'background', price: 450, preview: 'Green chalkboard' },
  { id: 'galaxy_bg', name: 'Galaxy', category: 'background', price: 800, preview: 'Starry space' },

  { id: 'confetti_effect', name: 'Confetti', category: 'effect', price: 0, preview: 'Classic confetti' },
  { id: 'fireworks_effect', name: 'Fireworks', category: 'effect', price: 300, preview: 'Firework bursts' },
  { id: 'ripple_effect', name: 'Ripple', category: 'effect', price: 400, preview: 'Water ripple' },
  { id: 'sparkle_effect', name: 'Sparkle', category: 'effect', price: 500, preview: 'Magic sparkles' },
];

export function getCosmeticsByCategory(category: CosmeticItem['category']): CosmeticItem[] {
  return COSMETICS.filter((c) => c.category === category);
}
