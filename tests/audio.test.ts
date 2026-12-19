import assert from 'node:assert/strict'
import test, { type TestContext } from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { FlightAudio } from '../src/audio.ts'

// Drive ended explicitly so a stopped voice can report back after its replacement starts.
function setup(t: TestContext, decodeFails = false) {
  t.mock.method(globalThis, 'fetch', async () => new Response())
  function parameter() {
    return {
      value: 0,
      cancelScheduledValues() {},
      setValueAtTime(value: number) {
        this.value = value
      },
      setTargetAtTime(value: number) {
        this.value = value
      },
      exponentialRampToValueAtTime() {},
    }
  }
  const gain = parameter()
  const rate = parameter()
  const connect = (output: unknown) => output
  const sources: { onended: () => void }[] = []
  function source() {
    const node = {
      connect,
      frequency: parameter(),
      playbackRate: rate,
      loop: false,
      started: false,
      start() {
        this.started = true
      },
      stop() {},
      onended() {},
    }
    sources.push(node)
    return node
  }
  const context = {
    state: 'running',
    currentTime: 0,
    createGain: () => ({ connect, gain }),
    createOscillator: source,
    createBufferSource: source,
    async decodeAudioData() {
      if (decodeFails) throw new Error('Undecodable WAV')
      return { duration: 4.5 }
    },
    async resume() {
      this.state = 'running'
    },
    async suspend() {
      this.state = 'suspended'
    },
  }
  const audio = new FlightAudio({} as ConstructorParameters<typeof FlightAudio>[0])
  audio.init(context as unknown as AudioContext)
  return { audio, context, sources, gain, rate }
}

test('the sampled engine loops in flight, rises with speed and fades out on pause', async (t) => {
  const { audio, sources, gain, rate } = setup(t)
  await setImmediate()
  assert.equal(sources.length, 1)
  assert.partialDeepStrictEqual(sources[0], { loop: true, started: true, buffer: { duration: 4.5 } })
  assert.equal(gain.value, 0)
  audio.update(true, 0)
  const idle = { volume: gain.value, pitch: rate.value }
  assert.ok(idle.volume > 0)
  audio.update(true, 110)
  assert.ok(rate.value > idle.pitch && gain.value > idle.volume)
  audio.update(false, 0)
  assert.equal(gain.value, 0)
  assert.equal(sources.length, 1)
})

test('sound starts enabled and the latest death cry stays active from request through playback', async (t) => {
  const { audio, sources } = setup(t)
  assert.equal(audio.enabled, true)
  assert.equal(audio.dragonPlaying, false)
  audio.dragon()
  assert.equal(audio.dragonPlaying, true)
  await setImmediate()
  const first = sources.at(-1)!
  assert.equal(audio.dragonPlaying, true)
  audio.dragon()
  await setImmediate()
  first.onended()
  assert.equal(audio.dragonPlaying, true)
  sources.at(-1)!.onended()
  assert.equal(audio.dragonPlaying, false)
})

test('clearing during decode cancels the wait and prevents late playback', async (t) => {
  const { audio, sources } = setup(t)
  const count = sources.length
  audio.dragon()
  audio.clear()
  assert.equal(audio.dragonPlaying, false)
  await setImmediate()
  assert.equal(sources.length, count)
})

test('suspended audio cannot stall results and a gesture respects an explicit mute', async (t) => {
  const { audio, context } = setup(t)
  await context.suspend()
  audio.dragon()
  await setImmediate()
  assert.equal(audio.dragonPlaying, false)
  audio.resume()
  assert.equal(audio.dragonPlaying, true)
  audio.toggle()
  assert.equal(audio.dragonPlaying, false)
  audio.resume()
  assert.equal(context.state, 'suspended')
  assert.equal(audio.enabled, false)
})

test('a failed decode waits only for the fallback tone', async (t) => {
  const { audio, sources } = setup(t, true)
  audio.dragon()
  await setImmediate()
  assert.equal(audio.dragonPlaying, true)
  sources.at(-1)!.onended()
  assert.equal(audio.dragonPlaying, false)
})
