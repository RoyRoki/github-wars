'use client';

import { useState, useCallback } from 'react';

type SoundType = 'click' | 'battle' | 'victory' | 'defeat' | 'upgrade' | 'notification' | 'hover' | 'collect';

interface SoundManagerState {
  isMuted: boolean;
  volume: number;
}

interface WebkitWindow extends Window {
  webkitAudioContext: typeof AudioContext;
}

class SoundManager {
  private audioContext: AudioContext | null = null;
  private sounds: Map<SoundType, AudioBuffer> = new Map();
  private isMuted: boolean = false;
  private volume: number = 0.5;

  constructor() {
    if (typeof window !== 'undefined') {
      this.initAudioContext();
    }
  }

  private initAudioContext() {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as WebkitWindow).webkitAudioContext;
      this.audioContext = new AudioCtx();
      this.generateSounds();
    } catch {
      console.warn('Audio not supported');
    }
  }

  private generateSounds() {
    if (!this.audioContext) return;

    const sounds: { soundType: SoundType; frequency: number; duration: number; waveType: OscillatorType }[] = [
      { soundType: 'click', frequency: 800, duration: 0.1, waveType: 'sine' },
      { soundType: 'hover', frequency: 600, duration: 0.05, waveType: 'sine' },
      { soundType: 'battle', frequency: 200, duration: 0.3, waveType: 'sawtooth' },
      { soundType: 'victory', frequency: 523, duration: 0.5, waveType: 'sine' },
      { soundType: 'defeat', frequency: 200, duration: 0.5, waveType: 'sawtooth' },
      { soundType: 'upgrade', frequency: 440, duration: 0.2, waveType: 'sine' },
      { soundType: 'notification', frequency: 600, duration: 0.15, waveType: 'sine' },
      { soundType: 'collect', frequency: 1000, duration: 0.1, waveType: 'sine' },
    ];

    sounds.forEach(({ soundType, frequency, duration, waveType }) => {
      const buffer = this.generateTone(frequency, duration, waveType);
      this.sounds.set(soundType, buffer);
    });
  }

  private generateTone(frequency: number, duration: number, type: OscillatorType): AudioBuffer {
    if (!this.audioContext) throw new Error('No audio context');
    
    const sampleRate = this.audioContext.sampleRate;
    const length = sampleRate * duration;
    const buffer = this.audioContext.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      let sample = 0;
      
      if (type === 'sine') {
        sample = Math.sin(2 * Math.PI * frequency * t);
      } else if (type === 'sawtooth') {
        sample = (2 * (t * frequency - Math.floor(t * frequency + 0.5)));
      } else if (type === 'square') {
        sample = Math.sin(2 * Math.PI * frequency * t) > 0 ? 1 : -1;
      }

      const envelope = Math.exp(-3 * t / duration);
      data[i] = sample * envelope * 0.3;
    }

    return buffer;
  }

  play(soundType: SoundType) {
    if (this.isMuted || !this.audioContext) return;

    try {
      if (this.audioContext.state === 'suspended') {
        this.audioContext.resume();
      }

      const source = this.audioContext.createBufferSource();
      const gainNode = this.audioContext.createGain();
      
      const buffer = this.sounds.get(soundType);
      if (!buffer) return;
      source.buffer = buffer;
      gainNode.gain.value = this.volume;
      
      source.connect(gainNode);
      gainNode.connect(this.audioContext.destination);
      
      source.start(0);
    } catch {
      // Silently fail if audio doesn't work
    }
  }

  setMuted(muted: boolean) {
    this.isMuted = muted;
  }

  setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
  }

  getState(): SoundManagerState {
    return { isMuted: this.isMuted, volume: this.volume };
  }
}

const soundManager = typeof window !== 'undefined' ? new SoundManager() : null;

export function useSound() {
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.5);

  const play = useCallback((type: SoundType) => {
    soundManager?.play(type);
  }, []);

  const toggleMute = useCallback(() => {
    soundManager?.setMuted(!isMuted);
    setIsMuted(!isMuted);
  }, [isMuted]);

  const changeVolume = useCallback((vol: number) => {
    soundManager?.setVolume(vol);
    setVolume(vol);
  }, []);

  return { play, isMuted, toggleMute, volume, changeVolume };
}

export { soundManager };
