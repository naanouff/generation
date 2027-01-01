/** Une voix et ses réglages. `voice` à `''` : la bouche bouge en silence. */
export type VoiceSettings = { readonly voice: string; readonly pitch: number; readonly speed: number; readonly dry: number };

/** Les deux voix sont réglées par l’auteur, à l’oreille. Leurs enregistrements ont de l’écho : on en retire tout ce qu’on peut. */
const TOR: VoiceSettings = { voice: 'es_ES-davefx-medium', pitch: 0.93, speed: 0.8, dry: 1 };
const AWA: VoiceSettings = { voice: 'es_ES-sharvard-medium#F', pitch: 1.05, speed: 0.98, dry: 1 };

/** La voix de départ d’un personnage, selon son corps. Si elle manque sur ce poste, la première installée la remplace. */
export function voiceOf(body: string | undefined, installed: readonly string[]): VoiceSettings {
  const wanted = body === 'corps-awa' || body?.startsWith('corps-f-') ? AWA : TOR;
  return installed.includes(wanted.voice) ? wanted : { ...wanted, voice: installed[0] ?? '' };
}
