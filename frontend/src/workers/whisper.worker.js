// Runs the Whisper speech-to-text model in the browser (no server, no API key).
// The model files are downloaded from Hugging Face once and cached by the browser.
import { pipeline, env } from '@huggingface/transformers';

env.allowLocalModels = false;

let asr = null;
let loadedModel = '';
let chain = Promise.resolve(); // handle one request at a time

async function handle({ id, audio, model, language }) {
  try {
    if (!asr || loadedModel !== model) {
      self.postMessage({ type: 'status', id, text: 'Loading the speech model…' });
      asr = await pipeline('automatic-speech-recognition', model, {
        progress_callback: (p) => self.postMessage({ type: 'progress', p }),
      });
      loadedModel = model;
    }
    self.postMessage({ type: 'status', id, text: 'Listening to the audio…' });
    const opts = { chunk_length_s: 30, stride_length_s: 5, return_timestamps: true };
    if (!model.endsWith('.en')) {
      opts.language = language || 'english';
      opts.task = 'transcribe';
    }
    const out = await asr(audio, opts);
    self.postMessage({ type: 'done', id, out });
  } catch (err) {
    self.postMessage({ type: 'error', id, message: err?.message || String(err) });
  }
}

self.onmessage = (e) => {
  if (e.data.type === 'transcribe') chain = chain.then(() => handle(e.data));
};
