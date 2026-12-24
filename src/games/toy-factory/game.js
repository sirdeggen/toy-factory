import './game.css';
import './shapes/scroll.css';
import './shapes/hud.css';
import './shapes/line.css';
import './shapes/gear.css';
import './shapes/hub.css';
import './shapes/yard.css';
import './shapes/visit.css';
import './shapes/title.css';
import './shapes/talk.css';
import './shapes/safe.css';
import { createApp } from './app.js';
import { SCENES } from './scenes/index.js';
import { installHook } from './test-hook.js';

/** mount(root, { audio, onHome }): builds the game, installs window.__sparkleTest, returns destroy. */
export function mount(root, api = {}) {
  const app = createApp(root, { ...api, scenes: SCENES });
  installHook(app);
  document.fonts?.load?.('64px "Berkshire Swash"');
  app.go('title', {}, { door: false });
  return () => { app.destroy(); delete window.__sparkleTest; };
}
