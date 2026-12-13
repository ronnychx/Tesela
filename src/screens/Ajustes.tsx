import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import { makeBackup, parseBackup, useStore } from '../store';
import { useNav } from '../nav';
import { BackIcon, Btn, Chip, Field, Group, Row, Sheet, T, Toggle } from '../ui';
import { C } from '../theme';
import { today } from '../dates';
import { Enter } from '../motion';
import { State } from '../types';
import { pickTextFile, saveFile, VERSION } from '../web';
import { isStandalone } from '../web';
import NovedadesSheet from './Novedades';
import { useSync } from '../cloud';
import { syncText } from './Cuenta';
import { notifyState } from '../remind';

export default function Ajustes() {
  const { s, set, setSettings, reset, replaceAll } = useStore();
  const nav = useNav();
  const installed = isStandalone() || !!s.installedAt;
  const [confirm, setConfirm] = useState<null | 'empty' | 'demo' | 'import'>(null);
  const [pending, setPending] = useState<State | null>(null);
  const [news, setNews] = useState(false);
  const sync = useSync();
  const web = Platform.OS === 'web';

  const exportar = async () => {
    const r = await saveFile(`tesela-copia-${today()}.json`, makeBackup(s));
    if (r === 'shared' || r === 'downloaded') nav.toast('Copia guardada.');
    else if (r === 'error') nav.toast('No he podido crear la copia en este navegador.');
  };
  const importar = async () => {
    const txt = await pickTextFile();
    if (!txt) return;
    const st = parseBackup(txt);
    if (!st) return nav.toast('Ese archivo no parece una copia de Tesela.');
    setPending(st);
    setConfirm('import');
  };
  const doConfirm = () => {
    if (confirm === 'import' && pending) { replaceAll({ ...pending, settings: pending.settings ?? s.settings, seenVersion: s.seenVersion }); nav.toast('Copia restaurada.'); }
    else if (confirm === 'empty') { reset(false); nav.toast('Todo borrado.'); }
    else if (confirm === 'demo') { reset(true); nav.toast('Datos de ejemplo cargados.'); }
    setConfirm(null); setPending(null);
  };
  const confirmText = confirm === 'empty'
    ? { t: '¿Borrar todo?', d: 'Hábitos, metas y marcas desaparecen de este móvil. No se puede deshacer.', ok: 'Borrar todo' }
    : confirm === 'demo'
      ? { t: '¿Cargar datos de ejemplo?', d: 'Sustituyen lo que tienes ahora. Haz antes una copia si quieres conservarlo.', ok: 'Cargar ejemplo' }
      : { t: '¿Restaurar esta copia?', d: `Trae ${pending?.habits.length ?? 0} hábitos, ${(pending?.metas.length ?? 0) + (pending?.goals.length ?? 0)} metas y ${pending?.marks.length ?? 0} marcas, y sustituye lo que hay ahora.`, ok: 'Restaurar' };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 44, paddingBottom: 80, gap: 22 }}>
        <View>
          <Pressable onPress={nav.back} accessibilityLabel="Volver" style={{ width: 44, height: 44, marginLeft: -10, alignItems: 'center', justifyContent: 'center' }}><BackIcon /></Pressable>
          <T v="h1" style={{ marginTop: 6 }}>Ajustes</T>
        </View>

        <Enter delay={40}>
          <Group title="Tú">
            <View style={{ padding: 14 }}>
              <Field label="Nombre" value={s.name} onChangeText={(v) => set((p) => ({ ...p, name: v }))} placeholder="Tu nombre" autoCapitalize="words" />
              <T v="small" style={{ marginTop: 14, marginBottom: 8 }}>Género (para el saludo al abrir)</T>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {([['m', 'Hombre'], ['f', 'Mujer'], ['n', 'Prefiero no decirlo']] as const).map(([k, l]) => (
                  <Chip key={k} label={l} active={s.gender === k} onPress={() => set((p) => ({ ...p, gender: k }))} />
                ))}
              </View>
            </View>
          </Group>
        </Enter>

        <Enter delay={60}>
          <Group title="Cuenta">
            <Row label={sync.userId ? sync.email ?? 'Tu cuenta' : 'Guardar en tu cuenta'}
              hint={sync.userId ? syncText(sync.state, sync.at) : 'Tus datos en la nube y en todos tus dispositivos.'}
              onPress={() => nav.push({ name: 'cuenta' })} last />
          </Group>
        </Enter>

        <Enter delay={80}>
          <Group title="Preferencias">
            <View style={{ paddingHorizontal: 16, paddingVertical: 14, gap: 10, borderBottomWidth: 1, borderBottomColor: C.borde }}>
              <T v="body" style={{ fontSize: 16 }}>La semana empieza en</T>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Chip label="Lunes" active={s.settings.weekStart === 'lun'} onPress={() => setSettings({ weekStart: 'lun' })} />
                <Chip label="Domingo" active={s.settings.weekStart === 'dom'} onPress={() => setSettings({ weekStart: 'dom' })} />
              </View>
            </View>
            <Row label="Reducir animaciones" hint="Menos movimiento, mismas cosas." last
              right={<Toggle label="Reducir animaciones" value={s.settings.reduceMotion} onChange={(v) => setSettings({ reduceMotion: v })} />} />
          </Group>
        </Enter>

        {web ? (
          <Enter delay={120}>
            <Group title="App">
              <Row label={installed ? 'Añadida a la pantalla de inicio' : 'Añadir a la pantalla de inicio'}
                hint={installed ? 'Se abre a pantalla completa, como cualquier app.' : 'Icono en tu pantalla de inicio y datos a salvo.'}
                onPress={installed ? undefined : () => nav.openInstall()} last />
            </Group>
          </Enter>
        ) : null}

        <Enter delay={160}>
          <Group title="Tus datos">
            <Row label="Exportar copia" hint="Un archivo con todo. Para cambiar de móvil o por si acaso." onPress={exportar} />
            <Row label="Importar copia" hint="Restaura un archivo exportado antes." onPress={importar} />
            <Row label="Ver la app con datos de ejemplo" onPress={() => setConfirm('demo')} />
            <Row label="Borrar todo" danger onPress={() => setConfirm('empty')} last />
          </Group>
        </Enter>

        <Enter delay={200}>
          <Group title="Avisos">
            <Row label="Recordatorios" hint={s.habits.some((h) => h.remind && !h.archived) ? 'La hora se pone en cada hábito, al editarlo.' : 'Ponle hora a un hábito al crearlo o editarlo.'}
              value={({ granted: 'Activados', denied: 'Bloqueados', install: 'Añade Tesela al inicio', unsupported: 'No disponible', default: 'Activar' } as const)[notifyState()]}
              onPress={() => nav.askNotify()} />
            <Row label="Recap listo y fechas de metas" hint="El domingo, tu semana; el último día del mes, tu bonsái; y el día antes de una meta." last
              right={<Toggle label="Recap listo y fechas de metas" value={s.settings.avisos !== false} onChange={(v) => setSettings({ avisos: v })} />} />
          </Group>
          <Group title="Próximamente">
            <Row label="Idioma" value="Español" disabled last />
          </Group>
        </Enter>

        <Enter delay={240}>
          <Group title="Acerca de">
            <Row label="Novedades" hint="Qué ha cambiado en cada versión" onPress={() => setNews(true)} />
            <Row label="Volver a ver la bienvenida" onPress={() => { set((p) => ({ ...p, onboarded: false })); nav.setTab('hoy'); }} />
            <Row label="Versión" value={`Tesela ${VERSION}`} last />
          </Group>
        </Enter>
        <T v="small" style={{ textAlign: 'center' }}>{sync.userId ? 'Tus datos se guardan en este dispositivo y en tu cuenta.' : 'Tus datos se guardan solo en este dispositivo.'}</T>
      </ScrollView>

      <Sheet visible={!!confirm} onClose={() => { setConfirm(null); setPending(null); }}>
        <T v="h2">{confirmText.t}</T>
        <T v="sec">{confirmText.d}</T>
        <View style={{ gap: 8, marginTop: 4 }}>
          <Btn title={confirmText.ok} kind={confirm === 'empty' ? 'danger' : 'primary'} onPress={doConfirm} style={confirm === 'empty' ? { borderWidth: 1, borderColor: C.error } : undefined} />
          <Btn title="Cancelar" kind="ghost" onPress={() => { setConfirm(null); setPending(null); }} />
        </View>
      </Sheet>
      <NovedadesSheet visible={news} onClose={() => setNews(false)} />
    </View>
  );
}

