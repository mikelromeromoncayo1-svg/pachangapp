import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Court, PlayerRecord, ChatMessage, ReportItem } from '../types';

const supabaseUrl =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined) ||
  'https://djexvbpcwvlsdzhnepic.supabase.co';
const supabaseAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
  'sb_publishable_hnVRFw9N6Lj_5w_BEMQbnw_gzV5rolY';

export const isCloudEnabled = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isCloudEnabled
  ? createClient(supabaseUrl!, supabaseAnonKey!)
  : null;

// --- CANCHAS ---
export async function fetchCloudCourts(): Promise<Court[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from('courts').select('data');
  if (error || !data) return null;
  return data.map((row) => row.data as Court);
}

export async function upsertCloudCourt(court: Court): Promise<void> {
  if (!supabase) return;
  await supabase.from('courts').upsert({ id: court.id, data: court });
}

export async function deleteCloudCourt(courtId: string): Promise<void> {
  if (!supabase) return;
  await supabase.from('courts').delete().eq('id', courtId);
}

// --- JUGADORES / COMPROMISOS ---
export async function fetchCloudPlayers(): Promise<PlayerRecord[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from('players').select('data');
  if (error || !data) return null;
  return data.map((row) => row.data as PlayerRecord);
}

export async function upsertCloudPlayer(player: PlayerRecord): Promise<void> {
  if (!supabase) return;
  await supabase.from('players').upsert({ id: player.id, data: player });
}

export async function deleteCloudPlayer(playerId: string): Promise<void> {
  if (!supabase) return;
  await supabase.from('players').delete().eq('id', playerId);
}

// --- CHAT DE CANCHA ---
export async function fetchCloudMessages(): Promise<ChatMessage[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('messages')
    .select('data')
    .order('created_at', { ascending: true })
    .limit(200);
  if (error || !data) return null;
  return data.map((row) => row.data as ChatMessage);
}

export async function insertCloudMessage(msg: ChatMessage): Promise<void> {
  if (!supabase) return;
  await supabase.from('messages').insert({ id: msg.id, data: msg });
}

export async function upsertCloudMessage(msg: ChatMessage): Promise<void> {
  if (!supabase) return;
  await supabase.from('messages').upsert({ id: msg.id, data: msg });
}

export async function deleteCloudMessages(messageIds: string[]): Promise<void> {
  if (!supabase || messageIds.length === 0) return;
  await supabase.from('messages').delete().in('id', messageIds);
}

// --- REPORTES DEV ---
export async function fetchCloudReports(): Promise<ReportItem[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('reports')
    .select('data')
    .order('created_at', { ascending: false });
  if (error || !data) return null;
  return data.map((row) => row.data as ReportItem);
}

export async function upsertCloudReport(report: ReportItem): Promise<void> {
  if (!supabase) return;
  await supabase.from('reports').upsert({ id: report.id, data: report });
}

export async function deleteCloudReport(reportId: string): Promise<void> {
  if (!supabase) return;
  await supabase.from('reports').delete().eq('id', reportId);
}

// --- PERFILES / CÓDIGO DE RECUPERACIÓN + GOOGLE AUTH ---
export async function upsertCloudProfile(profile: import('../types').UserProfile): Promise<boolean> {
  if (!supabase) return false;
  try {
    let ok = false;
    if (profile.recoveryCode) {
      const code = profile.recoveryCode.trim().toUpperCase();
      const { error } = await supabase.from('profiles').upsert({ id: code, data: profile });
      if (!error) ok = true;
    }
    if (profile.googleId) {
      const gKey = `google_${profile.googleId}`;
      const { error } = await supabase.from('profiles').upsert({ id: gKey, data: profile });
      if (!error) ok = true;
    }
    return ok;
  } catch {
    return false;
  }
}

export async function fetchCloudProfileByCode(
  recoveryCode: string
): Promise<import('../types').UserProfile | null> {
  if (!supabase) return null;
  try {
    const code = recoveryCode.trim().toUpperCase();
    const { data, error } = await supabase
      .from('profiles')
      .select('data')
      .eq('id', code)
      .maybeSingle();
    if (error || !data?.data) return null;
    return data.data as import('../types').UserProfile;
  } catch {
    return null;
  }
}

export async function fetchCloudProfileByGoogleId(
  googleId: string
): Promise<import('../types').UserProfile | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('data')
      .eq('id', `google_${googleId}`)
      .maybeSingle();
    if (error || !data?.data) return null;
    return data.data as import('../types').UserProfile;
  } catch {
    return null;
  }
}

export async function signInWithGoogle(): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase no está configurado.' };
  try {
    const redirectTo = `${window.location.origin}${window.location.pathname}`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    });
    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'No se pudo iniciar sesión con Google.' };
  }
}

export async function signOutGoogle(): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.auth.signOut();
  } catch {}
}
