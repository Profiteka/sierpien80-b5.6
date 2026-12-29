import { ErrorLog } from './debug/errorLog.ts';
import { PageOverlay } from './debug/pageOverlay.ts';
import { StartPage } from './page/startPage.ts';
import { readParams } from './params.ts';

/** Część paska postępu przypadająca na kod silnika 3D. Resztę zajmują modele i nagrania. */
const ENGINE_SHARE = 0.6;

const errors = new ErrorLog();
const params = readParams(location.search);
const page = new StartPage(document.querySelector<HTMLElement>('#start')!, params.scene);
const vrView = document.querySelector<HTMLElement>('#vr-view')!;

void start();

async function start(): Promise<void> {
  const vrSupported = await isVrSupported();
  const overlay = params.debug ? new PageOverlay(errors, vrSupported, params.debugInVr) : null;
  if (!vrSupported) {
    page.showUnsupported();
    return;
  }
  try {
    page.showProgress(0);
    const { VrApp } = await import('./xr/vrApp.ts');
    page.showProgress(ENGINE_SHARE);
    const app = await VrApp.load(vrView, {
      errors,
      debugInVr: params.debugInVr,
      startStage: params.skip,
      onProgress: (share) => page.showProgress(ENGINE_SHARE + share * (1 - ENGINE_SHARE)),
      onEntered: () => (document.documentElement.dataset.vr = 'on'),
      onExited: () => {
        delete document.documentElement.dataset.vr;
        page.showReady();
      },
      onRefused: () => page.showRefused(),
    });
    overlay?.showLoaded(app.monitor);
    page.onEnter = (scene) => void app.enter(scene);
    page.showReady();
  } catch (error) {
    console.error(error);
    page.showLoadError();
  }
}

async function isVrSupported(): Promise<boolean> {
  try {
    return (await navigator.xr?.isSessionSupported('immersive-vr')) ?? false;
  } catch {
    return false;
  }
}
