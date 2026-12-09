// Utilidades que solo tienen sentido en el navegador (PWA). En nativo no hacen nada.
import { Platform } from 'react-native';
import { useEffect, useState } from 'react';

const w: any = typeof window !== 'undefined' ? window : null;
const isWeb = Platform.OS === 'web' && !!w;

export const VERSION = 'beta 0.4';

// ¿Está abierta como app instalada (pantalla de inicio)?
export const isStandalone = () =>
  isWeb && (w.matchMedia?.('(display-mode: standalone)').matches || w.navigator?.standalone === true);

export const isIOS = () => isWeb && /iphone|ipad|ipod/i.test(w.navigator?.userAgent ?? '');
export const inFrame = () => { try { return isWeb && w.top !== w.self; } catch { return true; } };

// Android/Chrome ofrece instalar con su propio diálogo: guardamos el evento para lanzarlo desde Ajustes.
let installEvt: any = null;
const listeners = new Set<() => void>();
if (isWeb) {
  w.addEventListener?.('beforeinstallprompt', (e: any) => { e.preventDefault(); installEvt = e; listeners.forEach((f) => f()); });
  w.addEventListener?.('appinstalled', () => { installEvt = null; listeners.forEach((f) => f()); });
}
export const canPromptInstall = () => !!installEvt;
export const onInstallChange = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export const promptInstall = async () => {
  if (!installEvt) return false;
  installEvt.prompt();
  const r = await installEvt.userChoice.catch(() => null);
  installEvt = null;
  return r?.outcome === 'accepted';
};

// Service worker: permite abrirla sin conexión y detecta versiones nuevas.
// No se registra dentro de un iframe (vista previa).
let updateReady = false;
const updListeners = new Set<() => void>();
export const isUpdateReady = () => updateReady;
export const onUpdateReady = (f: () => void) => { updListeners.add(f); return () => { updListeners.delete(f); }; };
export const applyUpdate = () => { if (isWeb) w.location.reload(); };

export const registerSW = () => {
  if (!isWeb || inFrame() || !('serviceWorker' in w.navigator) || w.location.protocol !== 'https:') return;
  const sw = w.navigator.serviceWorker;
  const hadController = !!sw.controller;
  sw.addEventListener('controllerchange', () => {
    if (!hadController) return; // primera instalación: no hay nada que actualizar
    updateReady = true;
    updListeners.forEach((f) => f());
  });
  w.addEventListener('load', () => {
    sw.register('./sw.js', { scope: './' }).then((reg: any) => {
      const check = () => reg.update().catch(() => {});
      w.document.addEventListener('visibilitychange', () => { if (w.document.visibilityState === 'visible') check(); });
      setInterval(check, 30 * 60 * 1000);
    }).catch(() => {});
  });
};

// Quita la pantalla de arranque estática del HTML.
export const removeBoot = () => { if (isWeb) w.document.getElementById('boot')?.remove(); };

// Copia de seguridad: compartir como archivo (iPhone) o descargar.
export const saveFile = async (name: string, text: string): Promise<'shared' | 'downloaded' | 'cancelled' | 'error'> => {
  if (!isWeb) return 'error';
  try {
    const file = new w.File([text], name, { type: 'application/json' });
    if (w.navigator.canShare?.({ files: [file] })) {
      try { await w.navigator.share({ files: [file], title: 'Copia de Tesela' }); return 'shared'; } catch (e: any) {
        if (e?.name === 'AbortError') return 'cancelled';
      }
    }
    const url = w.URL.createObjectURL(new w.Blob([text], { type: 'application/json' }));
    const a = w.document.createElement('a');
    a.href = url; a.download = name; w.document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => w.URL.revokeObjectURL(url), 4000);
    return 'downloaded';
  } catch {
    return 'error';
  }
};

export const pickTextFile = (): Promise<string | null> => new Promise((resolve) => {
  if (!isWeb) return resolve(null);
  const i = w.document.createElement('input');
  i.type = 'file';
  i.accept = 'application/json,.json';
  i.onchange = () => {
    const f = i.files?.[0];
    if (!f) return resolve(null);
    f.text().then(resolve, () => resolve(null));
  };
  i.click();
});

// Foto de perfil: elige una imagen, la recorta cuadrada y la reduce (≈30 KB) para guardarla con los datos.
export const pickAvatar = (size = 320): Promise<string | null> => new Promise((resolve) => {
  if (!isWeb) return resolve(null);
  const i = w.document.createElement('input');
  i.type = 'file';
  i.accept = 'image/*';
  i.onchange = () => {
    const f = i.files?.[0];
    if (!f) return resolve(null);
    const url = w.URL.createObjectURL(f);
    const img = new w.Image();
    img.onload = () => {
      try {
        const side = Math.min(img.naturalWidth, img.naturalHeight);
        const c = w.document.createElement('canvas');
        c.width = size; c.height = size;
        const ctx = c.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
        resolve(c.toDataURL('image/jpeg', 0.82));
      } catch { resolve(null); } finally { w.URL.revokeObjectURL(url); }
    };
    img.onerror = () => { w.URL.revokeObjectURL(url); resolve(null); };
    img.src = url;
  };
  i.click();
});

// Parte visible de la pantalla. En iPhone, al salir el teclado se encoge y la página se desplaza:
// sirve para colocar cosas justo encima del teclado.
const readVV = () => {
  const vv = w?.visualViewport;
  return { h: vv?.height ?? w?.innerHeight ?? 800, top: vv?.offsetTop ?? 0 };
};
export function useVisualViewport() {
  const [v, setV] = useState(readVV);
  useEffect(() => {
    const vv = w?.visualViewport;
    if (!isWeb || !vv) return;
    const f = () => setV(readVV());
    vv.addEventListener('resize', f);
    vv.addEventListener('scroll', f);
    return () => { vv.removeEventListener('resize', f); vv.removeEventListener('scroll', f); };
  }, []);
  return v;
}
