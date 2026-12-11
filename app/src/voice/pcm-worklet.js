class PcmCapture extends AudioWorkletProcessor {
  constructor() {
    super()
    this.chunk = new Float32Array(1024)
    this.offset = 0
  }

  process(inputs) {
    for (const sample of inputs[0]?.[0] ?? []) {
      this.chunk[this.offset++] = sample
      if (this.offset === this.chunk.length) {
        this.port.postMessage(this.chunk, [this.chunk.buffer])
        this.chunk = new Float32Array(1024)
        this.offset = 0
      }
    }
    return true
  }
}

registerProcessor('tatik-pcm', PcmCapture)
