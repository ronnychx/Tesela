// Utilidades que solo tienen sentido en el navegador (PWA). En nativo no hacen nada.
import { Platform } from 'react-native';
import { useEffect, useState } from 'react';

const w: any = typeof window !== 'undefined' ? window : null;
const isWeb = Platform.OS === 'web' && !!w;

export const VERSION = 'beta 0.11';

// ¿Está abierta como app instalada (pantalla de inicio)?
export const isStandalone = () =>
  isWeb && (w.matchMedia?.('(display-mode: standalone)').matches || w.navigator?.standalone === true);

export const isIOS = () => isWeb && /iphone|ipad|ipod/i.test(w.navigator?.userAgent ?? '');
export const inFrame = () => { try { return isWeb && w.top !== w.self; } catch { return true; } };

// Android/Chrome ofrece instalar con su propio diálogo: guardamos el evento para lanzarlo desde Ajustes.
let installEvt: any = null;
let justInstalled = false; // Android avisa cuando se instala: así lo damos por hecho sin esperar a abrirla desde el icono
export const wasJustInstalled = () => justInstalled;
const listeners = new Set<() => void>();
if (isWeb) {
  w.addEventListener?.('beforeinstallprompt', (e: any) => { e.preventDefault(); installEvt = e; listeners.forEach((f) => f()); });
  w.addEventListener?.('appinstalled', () => { installEvt = null; justInstalled = true; listeners.forEach((f) => f()); });
}
export const canPromptInstall = () => !!installEvt;

// Dónde se está abriendo Tesela, para enseñar solo lo que sirve para instalarla.
//  ios26: Safari con iOS 26 (barra compacta: Compartir está detrás de •••)
//  ios: Safari con la barra clásica (Compartir abajo)
//  iosc: Chrome, Firefox o Edge en iPhone (Compartir arriba, junto a la dirección)
//  and: Android que deja instalar con un botón · andmanual: Android sin ese botón (Firefox, Samsung)
//  inapp-ios / inapp-and: dentro de Instagram, WhatsApp, Facebook, TikTok…
//  desktop: ordenador · installed: ya abierta como app
export type Browser = 'ios26' | 'ios' | 'iosc' | 'and' | 'andmanual' | 'inapp-ios' | 'inapp-and' | 'desktop' | 'installed';
export const browserKind = (): Browser => {
  if (!isWeb) return 'installed';
  if (isStandalone()) return 'installed';
  const ua = w.navigator?.userAgent ?? '';
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && (w.navigator?.maxTouchPoints ?? 0) > 1);
  const android = /Android/.test(ua);
  if (/Instagram|FBAN|FBAV|FB_IAB|WhatsApp|Line\/|TikTok|musical_ly|Snapchat|Twitter/i.test(ua)) return ios ? 'inapp-ios' : android ? 'inapp-and' : 'desktop';
  if (ios) {
    if (/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua)) return 'iosc';
    const v = Number((ua.match(/Version\/(\d+)/) || [])[1] || 0);
    return v >= 26 ? 'ios26' : 'ios';
  }
  if (android) return /SamsungBrowser|Firefox/.test(ua) && !installEvt ? 'andmanual' : 'and';
  return 'desktop';
};
// Saca la página de un navegador dentro de otra app (Instagram…) hacia Safari o Chrome. No siempre lo permiten.
export const openInBrowser = (kind: Browser) => {
  if (!isWeb) return;
  const url = w.location.href.split('#')[0];
  if (kind === 'inapp-ios') w.location.href = `x-safari-${url}`;
  else if (kind === 'inapp-and') w.location.href = `intent://${url.replace(/^https?:\/\//, '')}#Intent;scheme=https;package=com.android.chrome;end`;
};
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

// Selector de archivos. En iPhone, el campo tiene que estar dentro de la página:
// si no, Safari puede perderlo mientras eliges y nunca avisa de la elección.
const pickFile = (accept: string): Promise<File | null> => new Promise((resolve) => {
  if (!isWeb) return resolve(null);
  const i = w.document.createElement('input');
  i.type = 'file';
  i.accept = accept;
  i.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0';
  w.document.body.appendChild(i);
  let done = false;
  const finish = (f: File | null) => { if (done) return; done = true; resolve(f); setTimeout(() => i.remove(), 0); };
  i.addEventListener('change', () => finish(i.files?.[0] ?? null));
  i.addEventListener('cancel', () => finish(null));
  i.click();
});

export const pickTextFile = async (): Promise<string | null> => {
  const f = await pickFile('application/json,.json');
  if (!f) return null;
  try { return await f.text(); } catch { return null; }
};

const loadImage = (src: string): Promise<any> => new Promise((resolve, reject) => {
  const img = new w.Image();
  img.onload = () => resolve(img);
  img.onerror = reject;
  img.src = src;
});

// Foto de perfil: elige una imagen, la recorta cuadrada y la reduce (≈30 KB) para guardarla con los datos.
export const pickAvatar = async (size = 320): Promise<string | null> => {
  // Devuelve la foto, null si no se eligió ninguna o '' si no se pudo leer.
  const f = await pickFile('image/*');
  if (!f) return null;
  let url: string | null = null;
  try {
    let src: any;
    try {
      // Respeta la orientación de la foto del móvil
      src = await (w.createImageBitmap ? w.createImageBitmap(f, { imageOrientation: 'from-image' }) : Promise.reject());
    } catch {
      url = w.URL.createObjectURL(f);
      src = await loadImage(url!);
    }
    const sw = src.width ?? src.naturalWidth;
    const sh = src.height ?? src.naturalHeight;
    const side = Math.min(sw, sh);
    const c = w.document.createElement('canvas');
    c.width = size; c.height = size;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, (sw - side) / 2, (sh - side) / 2, side, side, 0, 0, size, size);
    src.close?.();
    return c.toDataURL('image/jpeg', 0.82);
  } catch {
    return ''; // no se pudo leer la imagen (null = no eligió ninguna)
  } finally {
    if (url) w.URL.revokeObjectURL(url);
  }
};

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
