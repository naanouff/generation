import { VOICE_ROUTE, type VoiceAnswer, type VoiceRequest } from './voiceStore';

export async function loadVoices(): Promise<string[]> {
  const response = await fetch(VOICE_ROUTE);
  return response.ok ? ((await response.json()) as string[]) : [];
}

export async function askVoice(request: VoiceRequest): Promise<VoiceAnswer> {
  const response = await fetch(VOICE_ROUTE, { method: 'POST', body: JSON.stringify(request) });
  if (!response.ok) throw new Error(await response.text());
  return (await response.json()) as VoiceAnswer;
}

let context: AudioContext | null = null;

/** Le navigateur ne laisse sortir un son qu’après un clic : appeler ceci depuis un bouton. */
export function openSound(): AudioContext {
  context ??= new AudioContext();
  void context.resume();
  return context;
}

/** Le son prêt à jouer. `length` : sa durée avec le silence d’avant le tour suivant. */
export async function decodeVoice(sound: AudioContext, { wav }: VoiceAnswer, length: number): Promise<AudioBuffer> {
  const heard = await sound.decodeAudioData(Uint8Array.from(atob(wav), (letter) => letter.charCodeAt(0)).buffer);
  const padded = sound.createBuffer(1, Math.ceil(Math.max(length, heard.duration) * heard.sampleRate), heard.sampleRate);
  padded.copyToChannel(heard.getChannelData(0), 0);
  return padded;
}
