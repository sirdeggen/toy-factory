import { createVoice } from '../../sound.js';
import { respell } from './lines.js';

/**
 * The factory's voice: the shared computer voice, with the shop host as narrator. Call speak() inside the tap that
 * asked for the line. A newer line or cancel() stops the one before. speak() never rejects and never blocks a step.
 */
export function createSpeech(audio = null, isOn = () => true) {
  const voice = createVoice({ audio, game: 'toy-factory' });
  return {
    speak: (text, who = 'narrator') => (isOn() ? voice.speak(respell(text), { who }) : Promise.resolve(false)),
    prepare: (items) => voice.prepare((items || []).map((i) => (typeof i === 'string' ? respell(i) : { text: respell(i.text), who: i.who || 'narrator' }))),
    cancel: () => voice.cancel(),
    destroy: () => voice.destroy(),
  };
}
