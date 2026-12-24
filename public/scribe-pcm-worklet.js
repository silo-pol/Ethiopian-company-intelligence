/**
 * AudioWorklet processor for Addis Scribe live streaming transcription.
 * Emits 100 ms mono Float32 frames (1,600 samples at 16 kHz) and flushes
 * any trailing buffered samples when signaled with { flush: true }.
 * Source: https://docs.addisassistant.com/docs/integration/streaming-voice-agent
 */
class ScribePCM extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buffer = new Float32Array(1600);
    this.offset = 0;
    this.port.onmessage = (event) => {
      if (!event.data || !event.data.flush) return;
      if (this.offset > 0) {
        const tail = this.buffer.slice(0, this.offset);
        this.port.postMessage(tail, [tail.buffer]);
        this.offset = 0;
      }
      this.port.postMessage(null);
    };
  }

  process(inputs) {
    const input = inputs[0]?.[0];
    if (!input) return true;
    for (let i = 0; i < input.length; i++) {
      this.buffer[this.offset++] = input[i];
      if (this.offset === 1600) {
        this.port.postMessage(this.buffer, [this.buffer.buffer]);
        this.buffer = new Float32Array(1600);
        this.offset = 0;
      }
    }
    return true;
  }
}

registerProcessor("scribe-pcm", ScribePCM);
