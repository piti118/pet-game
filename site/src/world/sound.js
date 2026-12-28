/* Sound: everything is made in the browser, no files. */
let ac, hiss;
const wake = () => {
  try {
    if (!ac) {
      ac = new (window.AudioContext || webkitAudioContext)();
      const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate),
        d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const s = ac.createBufferSource(),
        f = ac.createBiquadFilter();
      hiss = ac.createGain();
      s.buffer = b;
      s.loop = true;
      f.type = 'bandpass';
      f.frequency.value = 2600;
      hiss.gain.value = 0;
      s.connect(f);
      f.connect(hiss);
      hiss.connect(ac.destination);
      s.start();
    }
    if (ac.state !== 'running') ac.resume();
  } catch (e) {
    ac = null;
  }
};
const tone = (f, d = 0.3, v = 0.12, type = 'sine', f2 = f, wait = 0) => {
  if (!ac) return;
  const t = ac.currentTime + wait,
    o = ac.createOscillator(),
    g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g);
  g.connect(ac.destination);
  o.start(t);
  o.stop(t + d + 0.02);
};
const box = (f, v = 0.14) => {
  tone(f, 1.5, v);
  tone(f * 2, 0.9, v * 0.4);
  tone(f * 4, 0.3, v * 0.15);
};
let voice = [1, 'triangle'];
const squeak = (h = 1) => tone(520 * h * voice[0], 0.13, 0.09, voice[1], 860 * h * voice[0]),
  pop = () => tone(300 + Math.random() * 300, 0.08, 0.09, 'sine', 900),
  yum = () => [0, 0.13, 0.26].forEach((w) => tone(330, 0.09, 0.1, 'triangle', 210, w)),
  tada = () =>
    [523, 659, 784, 1047].forEach((f, i) => {
      tone(f, 0.5, 0.11, 'triangle', f, i * 0.1);
    });
const water = (on) => {
  if (hiss) hiss.gain.setTargetAtTime(on ? 0.09 : 0, ac.currentTime, 0.06);
};
const setVoice = (v) => {
  voice = v;
};

export { setVoice, tone, tada, squeak, wake, pop, yum, water, box, ac, voice };
