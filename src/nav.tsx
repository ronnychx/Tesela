import React, { createContext, useContext } from 'react';

export type Tab = 'hoy' | 'habitos' | 'recaps' | 'perfil';
export type Route = { name: 'tabs' } | { name: 'habit'; id: string } | { name: 'meta'; id: string } | { name: 'metaTesela'; id: string } | { name: 'ajustes' } | { name: 'cuenta' };

type Nav = {
  tab: Tab;
  setTab: (t: Tab) => void;
  push: (r: Route) => void;
  back: () => void;
  openCreate: (kind?: 'habit') => void;
  openEdit: (kind: 'habit', id: string) => void;
  toast: (msg: string) => void;
  openInstall: () => void; // guía para añadir Tesela a la pantalla de inicio
  openChooser: () => void; // el +: ¿hábito o meta?
  openMeta: (editId?: string, withHabit?: string) => void; // crear o editar una meta
  openUnir: (habitId: string) => void; // ¿hacia qué meta va este hábito?
  openCerrar: (metaId: string, due?: boolean) => void; // ¿la conseguiste?
  celebrate: (metaId: string) => void; // meta conseguida
  openRitual: (metaId: string) => void; // al crear una meta: primer ojo del daruma y carta
  openCarta: (metaId: string) => void; // escribir, abrir o contestar la carta de una meta
  askNotify: () => void; // pedir permiso de notificaciones (tras poner un recordatorio)
};

export const NavCtx = createContext<Nav | null>(null);
export const useNav = () => {
  const n = useContext(NavCtx);
  if (!n) throw new Error('useNav fuera de NavCtx');
  return n;
};
