// Audio helpers for the speech-to-text pages (decoding, resampling, silence detection, SRT export)

// Decode a video/audio file to mono 16 kHz samples (what Whisper expects)
export async function decodeFile(file) {
  const buf = await file.arrayBuffer();
  const ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
  let audio;
  try {
    audio = await ctx.decodeAudioData(buf);
  } finally {
    ctx.close();
  }
  const out = new Float32Array(audio.length);
  for (let c = 0; c < audio.numberOfChannels; c++) {
    const d = audio.getChannelData(c);
    for (let i = 0; i < out.length; i++) out[i] += d[i] / audio.numberOfChannels;
  }
  return { data: out, duration: audio.duration };
}

export function downsample(input, fromRate, toRate = 16000) {
  if (fromRate === toRate) return input;
  const ratio = fromRate / toRate;
  const len = Math.floor(input.length / ratio);
  const out = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const pos = i * ratio;
    const i0 = Math.floor(pos);
    const i1 = Math.min(i0 + 1, input.length - 1);
    out[i] = input[i0] + (input[i1] - input[i0]) * (pos - i0);
  }
  return out;
}

export const rms = (a) => {
  let s = 0;
  for (let i = 0; i < a.length; i += 8) s += a[i] * a[i];
  return Math.sqrt(s / (a.length / 8));
};

// Whisper sometimes "hears" text in silence; drop those
export const isNoise = (t) => !t || /^[\s.,!?…-]*$/.test(t) || /^\[.*\]$|^\(.*\)$/.test(t.trim());

export function toSegments(out, duration) {
  const chunks = out?.chunks?.length ? out.chunks : [{ text: out?.text || '', timestamp: [0, duration] }];
  return chunks
    .map((c, i) => {
      const start = c.timestamp?.[0] ?? 0;
      let end = c.timestamp?.[1];
      if (end == null || end <= start) end = chunks[i + 1]?.timestamp?.[0] ?? Math.min(duration || start + 4, start + 6);
      return { start, end, text: (c.text || '').trim() };
    })
    .filter((s) => !isNoise(s.text));
}

export function toSrt(segments) {
  const p = (n, l = 2) => String(n).padStart(l, '0');
  const t = (s) => {
    const ms = Math.round(s * 1000);
    return `${p(Math.floor(ms / 3600000))}:${p(Math.floor((ms % 3600000) / 60000))}:${p(Math.floor((ms % 60000) / 1000))},${p(ms % 1000, 3)}`;
  };
  return segments.map((s, i) => `${i + 1}\n${t(s.start)} --> ${t(s.end)}\n${s.text}\n`).join('\n');
}
