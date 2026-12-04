import './styles/tokens.css';
import './styles/game.css';
import './styles/studio.css';

import { contentStore } from './core/contentStore.js';
import { GameApp } from './ui/gameApp.js';
import { StudioApp } from './studio/studioApp.js';

const rootEl = document.getElementById('app');
let activeApp = null;

function mountRoute() {
  if (activeApp && typeof activeApp.destroy === 'function') {
    activeApp.destroy();
  }
  const isStudio = window.location.hash.startsWith('#/studio');
  if (isStudio) {
    activeApp = new StudioApp(rootEl, {
      onExitToGame: () => {
        window.location.hash = '#/';
      },
    });
  } else {
    activeApp = new GameApp(rootEl, {
      onOpenStudio: () => {
        window.location.hash = '#/studio';
      },
    });
  }
  activeApp.mount();
}

async function bootstrap() {
  await contentStore.init();
  window.addEventListener('hashchange', mountRoute);
  mountRoute();
}

bootstrap();
