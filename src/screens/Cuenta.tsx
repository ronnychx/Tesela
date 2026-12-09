import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useNav } from '../nav';
import { BackIcon, Btn, Card, Field, T } from '../ui';
import { C, F } from '../theme';
import { Enter } from '../motion';
import { pull, sendCode, signOut, SyncState, useSync, verifyCode } from '../cloud';

export const syncText = (st: SyncState, at: number | null) => {
  if (st === 'syncing') return 'Sincronizando…';
  if (st === 'pending') return 'Cambios pendientes de subir';
  if (st === 'offline') return 'Sin conexión. Se subirá cuando vuelva la red.';
  if (st === 'ok') {
    if (!at) return 'Sincronizado';
    const min = Math.round((Date.now() - at) / 60000);
    return min < 1 ? 'Sincronizado ahora mismo' : min < 60 ? `Sincronizado hace ${min} min` : 'Sincronizado';
  }
  return 'Solo en este dispositivo';
};

const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());

export default function Cuenta() {
  const nav = useNav();
  const sync = useSync();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [confirmOut, setConfirmOut] = useState(false);

  const enviar = async () => {
    setErr('');
    if (!validEmail(email)) return setErr('Escribe un email válido.');
    setBusy(true);
    const e = await sendCode(email.trim().toLowerCase());
    setBusy(false);
    if (e) {
      if (/not.?authorized/i.test(e)) return setErr('En esta beta solo pueden entrar los emails autorizados. Usa el email con el que te invitaron.');
      if (/rate|seconds|limit/i.test(e)) return setErr('Has pedido varios códigos seguidos. Espera un poco y vuelve a probar.');
      return setErr('No he podido enviar el código. Revisa el email o tu conexión.');
    }
    setStep('code');
  };
  const verificar = async () => {
    setErr('');
    const c = code.replace(/\D/g, '');
    if (c.length < 6) return setErr('El código tiene 6 cifras.');
    setBusy(true);
    const e = await verifyCode(email.trim().toLowerCase(), c);
    setBusy(false);
    if (e) return setErr(/expired|invalid/i.test(e) ? 'Código incorrecto o caducado. Pide otro.' : 'No he podido comprobar el código. Prueba otra vez.');
    nav.toast('Dentro. Tus datos ya viajan contigo.');
    nav.back();
  };
  const salir = async () => {
    setBusy(true);
    const e = await signOut();
    setBusy(false);
    setConfirmOut(false);
    if (e) return setErr(e);
    nav.toast('Sesión cerrada. Lo de este móvil se queda aquí.');
  };

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 44, paddingBottom: 80, gap: 14 }}>
      <Pressable onPress={nav.back} accessibilityLabel="Volver" style={{ width: 44, height: 44, marginLeft: -10, alignItems: 'center', justifyContent: 'center' }}><BackIcon /></Pressable>

      {sync.userId ? (
        <Enter>
          <T v="h1">Tu cuenta</T>
          <T v="sec" style={{ marginTop: 8 }}>Tus hábitos, objetivos y marcas se guardan en tu cuenta y se sincronizan entre tus dispositivos.</T>
          <Card style={{ marginTop: 18, gap: 6 }}>
            <T v="small">Email</T>
            <T v="name">{sync.email}</T>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
              <View style={{ width: 8, height: 8, borderRadius: 8, backgroundColor: sync.state === 'ok' ? '#44af69' : sync.state === 'offline' ? C.apagado : '#f59e0b' }} />
              <T v="small" style={{ color: C.hueso }}>{syncText(sync.state, sync.at)}</T>
            </View>
          </Card>
          <View style={{ gap: 8, marginTop: 14 }}>
            <Btn title="Sincronizar ahora" kind="secondary" onPress={() => { pull(); }} />
            {confirmOut ? (
              <Card style={{ gap: 10 }}>
                <T v="body">¿Cerrar sesión? Lo que hay en este móvil se queda aquí, pero deja de sincronizarse.</T>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Btn title="Cancelar" kind="ghost" onPress={() => setConfirmOut(false)} style={{ flex: 1 }} />
                  <Btn title="Cerrar sesión" kind="danger" onPress={salir} disabled={busy} style={{ flex: 1 }} />
                </View>
              </Card>
            ) : (
              <Btn title="Cerrar sesión" kind="ghost" onPress={() => setConfirmOut(true)} />
            )}
          </View>
        </Enter>
      ) : (
        <Enter key={step} dx={step === 'code' ? 28 : 0} dy={step === 'code' ? 0 : 10}>
          <T v="h1">{step === 'email' ? 'Guarda Tesela en tu cuenta' : 'Revisa tu email'}</T>
          <T v="sec" style={{ marginTop: 8, marginBottom: 18 }}>
            {step === 'email'
              ? 'Sin contraseñas: te mandamos un código de 6 cifras. Así tus datos no dependen de este móvil y los tienes en cualquier dispositivo.'
              : `Te hemos enviado un código a ${email.trim()}. Puede tardar un minuto; mira también en spam.`}
          </T>
          {step === 'email' ? (
            <Field label="Email" value={email} onChangeText={setEmail} placeholder="tu@email.com" keyboardType="email-address"
              autoCapitalize="none" autoCorrect={false} autoComplete="email" returnKeyType="send" onSubmitEditing={enviar} />
          ) : (
            <Field label="Código" value={code} onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 8))} placeholder="123456"
              keyboardType="number-pad" autoComplete="one-time-code" returnKeyType="done" onSubmitEditing={verificar}
              style={{ fontFamily: F.display, fontWeight: '700', fontSize: 24, letterSpacing: 6, height: 58 }} />
          )}
          {err ? <T v="small" style={{ color: C.error, marginTop: 10 }}>{err}</T> : null}
          <View style={{ gap: 8, marginTop: 18 }}>
            <Btn title={busy ? 'Un momento…' : step === 'email' ? 'Enviarme el código' : 'Entrar'} onPress={step === 'email' ? enviar : verificar} disabled={busy} />
            {step === 'code' ? <Btn title="Cambiar email o pedir otro código" kind="ghost" onPress={() => { setStep('email'); setCode(''); setErr(''); }} /> : null}
          </View>
          <T v="small" style={{ marginTop: 18 }}>
            Si ya tenías cuenta, se juntan los datos de este móvil con los de tu cuenta. No se borra nada.
          </T>
        </Enter>
      )}
    </ScrollView>
  );
}
