/**
 * The end-of-phase signal (RF17): a short two-note chime and a vibration where the device supports it.
 * Browsers only allow sound after a tap, so {@link unlockChime} is called from the start and resume buttons.
 */
let context: AudioContext | null = null

export function unlockChime() {
  try {
    const AudioCtor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtor) return
    context ??= new AudioCtor()
    void context.resume()
  } catch {
    // No sound available: the on-screen message still tells the user.
  }
}

export function playChime() {
  try {
    navigator.vibrate?.([200, 100, 200])
  } catch {
    // Vibration is optional.
  }
  if (!context || context.state !== 'running') return
  const start = context.currentTime
  ;[880, 1175].forEach((frequency, index) => {
    const oscillator = context!.createOscillator()
    const gain = context!.createGain()
    const at = start + index * 0.22
    oscillator.type = 'sine'
    oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(0.25, at + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.5)
    oscillator.connect(gain).connect(context!.destination)
    oscillator.start(at)
    oscillator.stop(at + 0.55)
  })
}
