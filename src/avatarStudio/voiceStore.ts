export const VOICE_ROUTE = '/__studio/voice';

/** Une phrase à dire. `pitch` : sous 1, la voix est plus grave. `dry` : la part de l’écho qu’on retire, de 0 à 1. */
export type VoiceRequest = { readonly text: string; readonly voice: string; readonly pitch: number; readonly speed: number; readonly dry: number };
/** Le son, en `wav` codé en base64, et le moment de chaque lettre, en secondes. */
export type VoiceAnswer = { readonly wav: string; readonly duration: number; readonly letters: readonly (readonly [string, number, number])[] };

/** Le logiciel de voix du poste : le plugin Vite y branche Piper, les tests une mémoire. */
export type VoiceMaker = { voices(): Promise<string[]>; say(request: string): Promise<string> };

const LONGEST = 600;

/** Les voix d’un fichier. S’il en tient plusieurs, chacune s’écrit `fichier#nom`, avec le nom que lui donne son `.onnx.json`. */
export function voicesOf(file: string, config: string): string[] {
  const speakers = Object.keys((JSON.parse(config) as { speaker_id_map?: Record<string, number> }).speaker_id_map ?? {});
  return speakers.length > 1 ? speakers.map((speaker) => `${file}#${speaker}`) : [file];
}

/** `GET` rend les voix installées. `POST` rend une phrase dite. */
export async function handleVoiceRequest(maker: VoiceMaker, method: string, body: string): Promise<{ status: number; body: string }> {
  const voices = await maker.voices();
  if (method === 'GET') return { status: 200, body: JSON.stringify(voices) };
  if (method !== 'POST') return { status: 405, body: 'Méthode refusée.' };
  const asked = parseRequest(body);
  if (!asked) return { status: 400, body: 'La phrase à dire est mal écrite.' };
  if (!voices.includes(asked.voice)) return { status: 404, body: `La voix ${asked.voice} n’est pas installée.` };
  return { status: 200, body: await maker.say(JSON.stringify(asked)) };
}

function parseRequest(body: string): VoiceRequest | null {
  try {
    const { text, voice, pitch, speed, dry } = JSON.parse(body) as Partial<VoiceRequest>;
    const within = (value: unknown, min: number, max: number): value is number => typeof value === 'number' && value >= min && value <= max;
    if (typeof text !== 'string' || !text.trim() || text.length > LONGEST || typeof voice !== 'string' || !within(pitch, 0.4, 2.5)) return null;
    if (!within(speed, 0.4, 2.5) || !within(dry, 0, 1)) return null;
    return { text, voice, pitch, speed, dry };
  } catch {
    return null;
  }
}
