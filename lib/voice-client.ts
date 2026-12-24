/**
 * Browser streaming clients for Addis AI:
 *   1. Addis Scribe live STT (AudioWorklet 16 kHz PCM16 -> WebSocket)
 *   2. Addis Voices 2 streaming TTS (WebSocket MP3 chunks -> MediaSource)
 *
 * Strictly follows:
 *   - https://docs.addisassistant.com/docs/integration/streaming-voice-agent
 *   - https://docs.addisassistant.com/docs/capabilities/text-to-speech/streaming
 *
 * Security: permanent API key is never touched here. Tickets are sent in the
 * first WebSocket JSON frame (`session.authenticate`), never in URL query strings.
 */

function floatToPcm16(samples: Float32Array): ArrayBuffer {
  const buffer = new ArrayBuffer(samples.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(i * 2, Math.round(clamped * (clamped < 0 ? 32768 : 32767)), true);
  }
  return buffer;
}

/** Simple linear resampler for browsers that do not honor AudioContext({ sampleRate: 16000 }). */
function downsampleTo16k(samples: Float32Array, fromRate: number): Float32Array {
  if (fromRate === 16000) return samples;
  const ratio = fromRate / 16000;
  const outLen = Math.max(1, Math.round(samples.length / ratio));
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const pos = i * ratio;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const s0 = samples[idx] ?? 0;
    const s1 = samples[Math.min(idx + 1, samples.length - 1)] ?? s0;
    out[i] = s0 + (s1 - s0) * frac;
  }
  return out;
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export interface ScribeController {
  stop: () => void;
  abort: () => void;
}

export async function startScribeMic(opts: {
  lang: "am" | "en";
  onReady?: () => void;
  onPartial: (text: string) => void;
  onFinal: (text: string) => void;
  onError: (message: string) => void;
}): Promise<ScribeController> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error(
      opts.lang === "am"
        ? "ይህ አሳሽ ማይክሮፎን አይደግፍም። እባክዎ የጽሑፍ ፍለጋውን ይጠቀሙ።"
        : "This browser does not support microphone capture. Please use text input instead.",
    );
  }

  // 1. Request microphone permission FIRST so the 60-second ticket window isn't wasted.
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
      video: false,
    });
  } catch (err) {
    const name = err instanceof Error ? err.name : "";
    if (name === "NotAllowedError" || name === "PermissionDeniedError") {
      throw new Error(
        opts.lang === "am"
          ? "የማይክሮፎን ፈቃድ ተከልክሏል። እባክዎ ፈቃድ ይስጡ ወይም በጽሑፍ ይጠይቁ።"
          : "Microphone permission was denied. Allow access in your browser or use text input.",
      );
    }
    throw new Error(
      opts.lang === "am"
        ? "ማይክሮፎን መክፈት አልተቻለም። እባክዎ መሣሪያዎን ያረጋግጡ።"
        : "Could not access a microphone. Check your device and try again.",
    );
  }

  let audioCtx: AudioContext | null = null;
  let workletNode: AudioWorkletNode | null = null;
  let socket: WebSocket | null = null;
  let stopped = false;
  let finished = false;
  let lastPartial = "";

  const cleanupMedia = () => {
    try { workletNode?.disconnect(); } catch { /* ignore */ }
    workletNode = null;
    stream.getTracks().forEach((t) => t.stop());
    if (audioCtx && audioCtx.state !== "closed") {
      void audioCtx.close().catch(() => {});
    }
    audioCtx = null;
  };

  try {
    // 2. Try native 16 kHz context; fall back to default rate + linear resampling if ignored.
    audioCtx = new AudioContext({ sampleRate: 16000 });
    const actualRate = audioCtx.sampleRate;
    await audioCtx.audioWorklet.addModule("/scribe-pcm-worklet.js");
    await audioCtx.resume();

    // 3. Request short-lived single-use ticket from our server (key never exposed).
    const ticketRes = await fetch("/api/assistant/scribe-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lang: opts.lang }),
    });
    const ticket = (await ticketRes.json().catch(() => ({}))) as {
      websocket_url?: string;
      token?: string;
      error?: string;
    };
    if (!ticketRes.ok || !ticket.websocket_url || !ticket.token) {
      throw new Error(ticket.error || "Could not start transcription session.");
    }

    // 4. Open WebSocket and authenticate in the FIRST message (never in URL).
    socket = new WebSocket(ticket.websocket_url);
    const activeSocket = socket;
    const activeCtx = audioCtx;

    activeSocket.onopen = () => {
      activeSocket.send(JSON.stringify({ type: "session.authenticate", token: ticket.token }));
    };

    activeSocket.onmessage = (ev) => {
      let event: {
        type?: string;
        text?: string;
        data?: { text?: string };
        error?: { message?: string };
      };
      try {
        event = JSON.parse(String(ev.data));
      } catch {
        return;
      }

      if (event.type === "session.created") {
        opts.onReady?.();
        const source = activeCtx.createMediaStreamSource(stream);
        const node = new AudioWorkletNode(activeCtx, "scribe-pcm");
        workletNode = node;
        const mute = activeCtx.createGain();
        mute.gain.value = 0;

        node.port.onmessage = ({ data: frame }: { data: Float32Array | null }) => {
          if (!frame || activeSocket.readyState !== WebSocket.OPEN) return;
          const samples = actualRate === 16000 ? frame : downsampleTo16k(frame, actualRate);
          activeSocket.send(floatToPcm16(samples));
        };
        source.connect(node);
        node.connect(mute);
        mute.connect(activeCtx.destination);
      } else if (event.type === "transcript.partial" && typeof event.text === "string") {
        lastPartial = event.text;
        opts.onPartial(event.text);
      } else if (event.type === "transcript.completed") {
        finished = true;
        const finalText = (event.data?.text ?? event.text ?? lastPartial).trim();
        cleanupMedia();
        try { activeSocket.close(); } catch { /* ignore */ }
        opts.onFinal(finalText);
      } else if (event.type === "error") {
        finished = true;
        cleanupMedia();
        try { activeSocket.close(); } catch { /* ignore */ }
        opts.onError(event.error?.message || "Transcription failed.");
      }
    };

    activeSocket.onerror = () => {
      if (finished) return;
      finished = true;
      cleanupMedia();
      opts.onError(
        opts.lang === "am"
          ? "ከAddis Scribe ጋር ያለው ግንኙነት ተቋርጧል። እባክዎ እንደገና ይሞክሩ።"
          : "Live transcription connection failed. Please try again.",
      );
    };

    activeSocket.onclose = () => {
      cleanupMedia();
      if (!finished && stopped && lastPartial.trim()) {
        finished = true;
        opts.onFinal(lastPartial.trim());
      } else if (!finished) {
        finished = true;
        opts.onError(
          opts.lang === "am"
            ? "የድምጽ ግንኙነቱ ሳይጠናቀቅ ተቋርጧል።"
            : "Transcription connection closed unexpectedly.",
        );
      }
    };
  } catch (err) {
    cleanupMedia();
    try { socket?.close(); } catch { /* ignore */ }
    throw err;
  }

  return {
    stop() {
      if (stopped || finished) return;
      stopped = true;
      try { workletNode?.port.postMessage({ flush: true }); } catch { /* ignore */ }
      setTimeout(() => {
        if (socket && socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({ type: "audio.finish" }));
        }
        cleanupMedia();
      }, 260);
    },
    abort() {
      if (finished) return;
      finished = true;
      stopped = true;
      cleanupMedia();
      try { socket?.close(); } catch { /* ignore */ }
    },
  };
}

export interface PlaybackController {
  stop: () => void;
}

/**
 * True streaming playback for Addis Voices 2 over WebSocket -> MediaSource.
 * Falls back cleanly to a Blob MP3 if MediaSource("audio/mpeg") is unsupported.
 */
export async function streamAddisVoice(opts: {
  text: string;
  voiceId: string;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}): Promise<PlaybackController> {
  const cleanText = opts.text.replace(/\s+/g, " ").trim().slice(0, 980);
  if (!cleanText) {
    opts.onEnd?.();
    return { stop() {} };
  }

  const sessionRes = await fetch("/api/assistant/voice-session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ voiceId: opts.voiceId }),
  });
  const session = (await sessionRes.json().catch(() => ({}))) as {
    websocket_url?: string;
    token?: string;
    error?: string;
  };
  if (!sessionRes.ok || !session.websocket_url || !session.token) {
    throw new Error(session.error || "Could not start voice playback session.");
  }

  let aborted = false;
  let completed = false;
  let startedPlaying = false;
  const audio = new Audio();
  let objectUrl: string | null = null;
  let mediaSource: MediaSource | null = null;
  let sourceBuffer: SourceBuffer | null = null;
  const pendingChunks: Uint8Array[] = [];
  const allChunks: BlobPart[] = [];
  let streamEnded = false;

  const canStreamMse =
    typeof window !== "undefined" &&
    "MediaSource" in window &&
    MediaSource.isTypeSupported("audio/mpeg");

  const cleanup = () => {
    try { audio.pause(); } catch { /* ignore */ }
    audio.removeAttribute("src");
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
      objectUrl = null;
    }
  };

  const pumpQueue = () => {
    if (!sourceBuffer || sourceBuffer.updating || aborted) return;
    if (pendingChunks.length > 0) {
      const next = pendingChunks.shift()!;
      try {
        // Clone into a fresh ArrayBuffer so strict TS BufferSource checks pass cleanly.
        const copy = new Uint8Array(next.byteLength);
        copy.set(next);
        sourceBuffer.appendBuffer(copy);
      } catch {
        /* ignore buffer error if aborted */
      }
      return;
    }
    if (streamEnded && mediaSource && mediaSource.readyState === "open") {
      try { mediaSource.endOfStream(); } catch { /* ignore */ }
    }
  };

  if (canStreamMse) {
    mediaSource = new MediaSource();
    objectUrl = URL.createObjectURL(mediaSource);
    audio.src = objectUrl;
    mediaSource.addEventListener(
      "sourceopen",
      () => {
        if (aborted || !mediaSource) return;
        try {
          sourceBuffer = mediaSource.addSourceBuffer("audio/mpeg");
          sourceBuffer.addEventListener("updateend", pumpQueue);
          pumpQueue();
        } catch {
          sourceBuffer = null;
        }
      },
      { once: true },
    );
  }

  audio.addEventListener("ended", () => {
    if (aborted) return;
    cleanup();
    opts.onEnd?.();
  });

  const socket = new WebSocket(session.websocket_url);
  const requestId =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  socket.onopen = () => {
    if (aborted) { socket.close(); return; }
    socket.send(JSON.stringify({ type: "session.authenticate", token: session.token }));
  };

  socket.onmessage = (ev) => {
    if (aborted) return;
    let event: {
      type?: string;
      audio?: string;
      error?: { message?: string };
    };
    try {
      event = JSON.parse(String(ev.data));
    } catch {
      return;
    }

    if (event.type === "session.created") {
      socket.send(
        JSON.stringify({
          type: "speech.create",
          text: cleanText,
          request_id: requestId,
        }),
      );
    } else if (event.type === "audio.delta" && event.audio) {
      const chunk = base64ToBytes(event.audio);
      if (canStreamMse) {
        pendingChunks.push(chunk);
        pumpQueue();
        if (!startedPlaying) {
          startedPlaying = true;
          opts.onStart?.();
          void audio.play().catch(() => {});
        }
      } else {
        const copy = new Uint8Array(chunk.byteLength);
        copy.set(chunk);
        allChunks.push(copy);
      }
    } else if (event.type === "speech.completed") {
      completed = true;
      streamEnded = true;
      try { socket.close(); } catch { /* ignore */ }
      if (canStreamMse) {
        pumpQueue();
        if (!startedPlaying) opts.onEnd?.();
      } else if (allChunks.length > 0) {
        const blob = new Blob(allChunks, { type: "audio/mpeg" });
        objectUrl = URL.createObjectURL(blob);
        audio.src = objectUrl;
        opts.onStart?.();
        void audio.play().catch(() => {
          cleanup();
          opts.onEnd?.();
        });
      } else {
        opts.onEnd?.();
      }
    } else if (event.type === "error") {
      completed = true;
      try { socket.close(); } catch { /* ignore */ }
      cleanup();
      opts.onError?.(event.error?.message || "Voice playback failed.");
    }
  };

  socket.onerror = () => {
    if (aborted || completed) return;
    completed = true;
    cleanup();
    opts.onError?.("Could not connect to Addis Voices audio stream.");
  };

  socket.onclose = () => {
    if (aborted || completed) return;
    completed = true;
    if (!startedPlaying) {
      cleanup();
      opts.onError?.("Voice stream ended before audio finished.");
    } else {
      streamEnded = true;
      pumpQueue();
    }
  };

  return {
    stop() {
      if (aborted) return;
      aborted = true;
      try { socket.close(); } catch { /* ignore */ }
      cleanup();
    },
  };
}

/** Browser SpeechSynthesis fallback (used cleanly for English replies). */
export function speakBrowserFallback(opts: {
  text: string;
  lang: "en" | "am";
  onStart?: () => void;
  onEnd?: () => void;
}): PlaybackController {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    opts.onEnd?.();
    return { stop() {} };
  }
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(opts.text);
  utter.lang = opts.lang === "am" ? "am-ET" : "en-US";
  utter.rate = 0.98;
  utter.onstart = () => opts.onStart?.();
  utter.onend = () => opts.onEnd?.();
  utter.onerror = () => opts.onEnd?.();
  window.speechSynthesis.speak(utter);
  return {
    stop() {
      try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
    },
  };
}
