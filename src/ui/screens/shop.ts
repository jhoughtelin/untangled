import { GameManager } from '../../game/state';
import { COSMETICS, CosmeticItem } from '../../data/cosmetics';

export interface ShopCallbacks {
  onBack: () => void;
}

export function createShopScreen(
  gameManager: GameManager,
  callbacks: ShopCallbacks
): HTMLElement {
  const el = document.createElement('div');
  el.className = 'shop-screen';

  const categories = ['dot', 'line', 'background', 'effect'] as const;
  let tabsHtml = '';
  let contentHtml = '';

  for (const cat of categories) {
    tabsHtml += `<button class="shop-tab" data-tab="${cat}">${cat}s</button>`;

    const items = COSMETICS.filter((c) => c.category === cat);
    contentHtml += `<div class="shop-items" data-category="${cat}" style="display:none">`;
    for (const item of items) {
      const owned = gameManager.save.unlockedCosmetics.includes(item.id);
      const equipped = Object.values(gameManager.save.equippedCosmetics).includes(
        item.id.replace(`_${cat}`, '')
      );

      contentHtml += `
        <button class="shop-item ${owned ? 'owned' : ''} ${equipped ? 'equipped' : ''}"
                data-id="${item.id}" data-price="${item.price}">
          <div class="item-name">${item.name}</div>
          <div class="item-preview">${item.preview}</div>
          <div class="item-action">
            ${equipped ? 'Equipped' : owned ? 'Equip' : `${item.price} pts`}
          </div>
        </button>
      `;
    }
    contentHtml += '</div>';
  }

  el.innerHTML = `
    <div class="screen-header">
      <button class="btn-back" data-action="back">Back</button>
      <h2>Shop</h2>
      <span class="shop-points">${gameManager.save.points} pts</span>
    </div>
    <div class="shop-tabs">${tabsHtml}</div>
    <div class="shop-content">${contentHtml}</div>
  `;

  el.querySelectorAll('.shop-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      el.querySelectorAll('.shop-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      const cat = (tab as HTMLElement).dataset.tab!;
      el.querySelectorAll('.shop-items').forEach((items) => {
        (items as HTMLElement).style.display =
          (items as HTMLElement).dataset.category === cat ? 'flex' : 'none';
      });
    });
  });

  (el.querySelector('.shop-tab') as HTMLElement)?.click();

  el.querySelectorAll('.shop-item').forEach((item) => {
    item.addEventListener('click', () => {
      const id = (item as HTMLElement).dataset.id!;
      const price = parseInt((item as HTMLElement).dataset.price!, 10);
      const cosmetic = COSMETICS.find((c) => c.id === id)!;
      const owned = gameManager.save.unlockedCosmetics.includes(id);

      if (owned) {
        const catKey = cosmetic.category === 'dot' ? 'dotStyle'
          : cosmetic.category === 'line' ? 'lineStyle'
          : cosmetic.category === 'background' ? 'background'
          : 'completionEffect';
        gameManager.equipCosmetic(catKey, id.replace(`_${cosmetic.category}`, ''));
        const newScreen = createShopScreen(gameManager, callbacks);
        el.replaceWith(newScreen);
      } else if (gameManager.save.points >= price) {
        gameManager.spendPoints(price);
        gameManager.unlockCosmetic(id);
        const newScreen = createShopScreen(gameManager, callbacks);
        el.replaceWith(newScreen);
      }
    });
  });

  el.querySelector('[data-action="back"]')?.addEventListener('click', callbacks.onBack);

  return el;
}
