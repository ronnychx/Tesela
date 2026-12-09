import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { Btn, T } from '../ui';
import { C, F } from '../theme';
import { canPromptInstall, inFrame, isIOS, isStandalone, onInstallChange, promptInstall } from '../web';

export function useInstall() {
  const [, force] = useState(0);
  useEffect(() => onInstallChange(() => force((n) => n + 1)), []);
  return { installed: isStandalone(), canPrompt: canPromptInstall() };
}

const ShareIcon = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Path d="M12 3v12M8 7l4-4 4 4" stroke={C.hueso} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M6 11H5v10h14V11h-1" stroke={C.hueso} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const PlusBox = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Rect x={3} y={3} width={18} height={18} rx={4} stroke={C.hueso} strokeWidth={2} />
    <Path d="M12 8v8M8 12h8" stroke={C.hueso} strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

const Step = ({ n, children }: { n: number; children: React.ReactNode }) => (
  <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
    <View style={{ width: 28, height: 28, borderRadius: 999, backgroundColor: C.borde, alignItems: 'center', justifyContent: 'center' }}>
      <T style={{ fontFamily: F.display, fontWeight: '700', fontSize: 14, color: C.hueso }}>{n}</T>
    </View>
    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>{children}</View>
  </View>
);

// Instrucciones para añadir Tesela a la pantalla de inicio.
export function InstallInfo({ onDone }: { onDone: () => void }) {
  const { canPrompt } = useInstall();
  const ios = isIOS();
  return (
    <>
      <T v="h2">Instala Tesela</T>
      <T v="sec">Tendrás su icono en la pantalla de inicio, se abrirá a pantalla completa y el móvil cuidará mejor tus datos.</T>
      {inFrame() ? (
        <T v="sec" style={{ color: C.crema }}>Estás en una vista previa. Abre el enlace de la beta directamente en el navegador para poder instalarla.</T>
      ) : null}
      {canPrompt ? (
        <Btn title="Instalar" onPress={async () => { await promptInstall(); onDone(); }} />
      ) : (
        <View style={{ gap: 14, marginTop: 4 }}>
          {ios || !canPrompt ? (
            <>
              <T v="label">En iPhone (Safari)</T>
              <Step n={1}><T v="body">Toca</T><ShareIcon /><T v="body">Compartir, abajo.</T></Step>
              <Step n={2}><T v="body">Elige</T><PlusBox /><T v="body">«Añadir a pantalla de inicio».</T></Step>
              <Step n={3}><T v="body">Ábrela desde el icono, no desde Safari.</T></Step>
            </>
          ) : null}
          {!ios ? (
            <>
              <T v="label" style={{ marginTop: 6 }}>En Android (Chrome)</T>
              <Step n={1}><T v="body">Abre el menú ⋮ de Chrome.</T></Step>
              <Step n={2}><T v="body">Toca «Instalar aplicación» o «Añadir a pantalla de inicio».</T></Step>
            </>
          ) : null}
        </View>
      )}
      <Btn title="Entendido" kind="ghost" onPress={onDone} />
    </>
  );
}
