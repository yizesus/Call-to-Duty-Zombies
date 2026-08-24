// Web Audio API Procedural Sound Engine for Call of Duty: Zombies
// High performance, zero latency, 100% reliable without external audio network dependencies

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private voiceVolume = 0.8;
  private isMuted: boolean = false;
  private heartbeatInterval: any = null;
  private menuThemeInterval: any = null;

  constructor() {
    // Lazy initialize on first user gesture
  }

  public init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    this.ctx = new AudioContextClass();
    this.masterGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();
    this.musicGain = this.ctx.createGain();

    this.masterGain.gain.setValueAtTime(0.7, this.ctx.currentTime);
    this.sfxGain.gain.setValueAtTime(0.8, this.ctx.currentTime);
    this.musicGain.gain.setValueAtTime(0.6, this.ctx.currentTime);

    this.sfxGain.connect(this.masterGain);
    this.musicGain.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);
  }

  public setVolumes(master: number, sfx: number, music: number) {
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.musicGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(master, now, 0.05);
    this.sfxGain.gain.setTargetAtTime(sfx, now, 0.05);
    this.musicGain.gain.setTargetAtTime(music, now, 0.05);
  }

  public setVoiceVolume(volume: number) {
    this.voiceVolume = Math.max(0, Math.min(1, volume));
  }

  // --- WEAPON SOUNDS ---
  public playGunshot(type: 'pistol' | 'rifle' | 'smg' | 'shotgun' | 'revolver' | 'lmg' | 'raygun' | 'wonder' | 'pap_pistol') {
    if (!this.ctx || !this.sfxGain) this.init();
    if (!this.ctx || !this.sfxGain) return;

    const now = this.ctx.currentTime;

    if (type === 'raygun') {
      // Iconic Green Ray Gun Sci-fi Laser Pew
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1400, now);
      osc.frequency.exponentialRampToValueAtTime(120, now + 0.22);
      
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3200, now);
      filter.frequency.exponentialRampToValueAtTime(300, now + 0.22);

      gain.gain.setValueAtTime(0.6, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(now);
      osc.stop(now + 0.25);
      return;
    }

    if (type === 'wonder') {
      // Wunderwaffe DG-2 Electric arc blast
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(80, now);
      osc.frequency.linearRampToValueAtTime(2400, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.4);

      gain.gain.setValueAtTime(0.7, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.45);
      this.playNoise(0.2, 2800, 0.4);
      return;
    }

    if (type === 'pap_pistol') {
      // Mustang & Sally explosive pop
      this.playTone(180, 'triangle', 0.15, 0.6);
      this.playNoise(0.28, 400, 0.9);
      return;
    }

    // Standard ballistic firearms (Pistol, Rifle, SMG, Shotgun, LMG)
    const duration = type === 'shotgun' ? 0.38 : type === 'revolver' ? 0.32 : type === 'rifle' || type === 'lmg' ? 0.25 : 0.18;
    const baseFreq = type === 'shotgun' ? 110 : type === 'revolver' ? 140 : type === 'rifle' ? 160 : 190;
    const volume = type === 'shotgun' ? 0.85 : type === 'revolver' ? 0.75 : 0.6;

    // Transient thud
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(35, now + duration);

    oscGain.gain.setValueAtTime(volume, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(oscGain);
    oscGain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration);

    // Blast noise
    this.playNoise(duration, type === 'shotgun' ? 1200 : 2500, volume);
  }

  // --- HITMARKER ---
  public playHitmarker(isHeadshot: boolean = false, isKill: boolean = false) {
    if (!this.ctx || !this.sfxGain) this.init();
    if (!this.ctx || !this.sfxGain) return;

    const now = this.ctx.currentTime;
    // Classic CoD hit tick sound
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isHeadshot || isKill ? 1800 : 1250, now);
    osc.frequency.exponentialRampToValueAtTime(isHeadshot || isKill ? 2400 : 800, now + 0.06);

    gain.gain.setValueAtTime(isKill ? 0.55 : isHeadshot ? 0.45 : 0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.07);

    if (isHeadshot) {
      // Crunchy skull pop layer
      this.playTone(320, 'sine', 0.08, 0.4);
    }

    if (isKill) {
      // Solid kill confirmation low-end punch & second crisp tick
      this.playTone(180, 'triangle', 0.07, 0.45, now);
      this.playTone(2200, 'sine', 0.04, 0.35, now + 0.03);
    }
  }

  // --- RELOAD & INTERACTIONS ---
  public playReload(part: 'mag_out' | 'mag_in' | 'slide_pull' | 'pump') {
    if (!this.ctx || !this.sfxGain) this.init();
    if (!this.ctx || !this.sfxGain) return;

    const now = this.ctx.currentTime;
    if (part === 'mag_out') {
      this.playTone(380, 'sine', 0.05, 0.2);
      this.playNoise(0.08, 3000, 0.15);
    } else if (part === 'mag_in') {
      this.playTone(220, 'square', 0.07, 0.25);
      this.playNoise(0.1, 1800, 0.3);
    } else if (part === 'slide_pull' || part === 'pump') {
      this.playTone(500, 'sawtooth', 0.06, 0.2);
      this.playTone(280, 'sine', 0.08, 0.3);
      this.playNoise(0.12, 4000, 0.2);
    }
  }

  public playDryFire() {
    this.playTone(700, 'square', 0.03, 0.25);
  }

  public playKnifeSlash() {
    if (!this.ctx || !this.sfxGain) this.init();
    if (!this.ctx || !this.sfxGain) return;
    this.playNoise(0.18, 2200, 0.4);
    this.playTone(350, 'sawtooth', 0.1, 0.3);
  }

  public playKnifeHit() {
    this.playTone(160, 'triangle', 0.15, 0.5);
    this.playNoise(0.2, 800, 0.6);
  }

  public playPurchase() {
    // Classic chalk buy cash register / coin sound
    if (!this.ctx || !this.sfxGain) this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.playTone(1050, 'sine', 0.08, 0.3, now);
    this.playTone(1400, 'sine', 0.14, 0.35, now + 0.07);
  }

  public playBarrierRepair() {
    // Wood hammering plank sound
    this.playTone(180, 'square', 0.08, 0.35);
    this.playNoise(0.1, 900, 0.45);
  }

  public playDoorOpen() {
    this.playTone(90, 'sawtooth', 0.5, 0.5);
    this.playNoise(0.6, 600, 0.6);
  }

  public playPowerOn() {
    if (!this.ctx || !this.sfxGain) this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Heavy electrical generator switch & high voltage surge
    this.playTone(60, 'square', 0.3, 0.6, now);
    this.playTone(120, 'sawtooth', 0.6, 0.5, now + 0.2);
    this.playTone(440, 'sine', 1.0, 0.4, now + 0.4);
    this.playNoise(0.8, 1500, 0.5);
  }

  // --- ZOMBIE SOUNDS ---
  public playZombieGroan(isAggro: boolean = false) {
    if (!this.ctx || !this.sfxGain) this.init();
    if (!this.ctx || !this.sfxGain) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'sawtooth';
    const startPitch = isAggro ? 220 + Math.random() * 80 : 130 + Math.random() * 40;
    const endPitch = isAggro ? startPitch - 90 : startPitch - 40;

    osc.frequency.setValueAtTime(startPitch, now);
    osc.frequency.exponentialRampToValueAtTime(endPitch, now + 0.6);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(650, now);
    filter.Q.setValueAtTime(3, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(isAggro ? 0.35 : 0.2, now + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.7);
  }

  public playZombieAttack() {
    this.playZombieGroan(true);
    this.playNoise(0.2, 1400, 0.4);
  }

  public playZombieVaultWindow() {
    if (!this.ctx || !this.sfxGain) this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Wood scramble / vault thump and guttural heave
    this.playTone(85, 'triangle', 0.22, 0.4, now);
    this.playNoise(0.15, 600, 0.35);
    this.playZombieGroan(true);
  }

  public playHellhoundBark() {
    if (!this.ctx || !this.sfxGain) this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Hellhound fiery snarl
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(450, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.25);
    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public playHellhoundSpawn() {
    if (!this.ctx || !this.sfxGain) this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.playTone(70, 'sawtooth', 0.45, 0.75, now);
    this.playNoise(0.5, 700, 0.8);
  }

  // --- ROUND SOUNDS ---
  public playRoundStart(isSpecialDogRound: boolean = false) {
    if (!this.ctx || !this.musicGain) this.init();
    if (!this.ctx || !this.musicGain) return;

    const now = this.ctx.currentTime;
    if (isSpecialDogRound) {
      // Eerie lightning chord & voice cue
      this.playTone(85, 'sawtooth', 1.8, 0.6, now);
      this.playTone(127, 'sawtooth', 1.8, 0.5, now + 0.1);
      this.playTone(180, 'sawtooth', 1.8, 0.5, now + 0.2);
      this.playNoise(1.5, 900, 0.5);
      this.speakAnnouncement('FETCH ME THEIR SOULS');
      return;
    }

    // Classic CoD Zombies round start brass & piano riff
    const notes = [164.81, 196.0, 220.0, 261.63, 196.0]; // E3, G3, A3, C4, G3
    notes.forEach((freq, idx) => {
      this.playTone(freq, 'sawtooth', 0.45, 0.4, now + idx * 0.18);
      this.playTone(freq * 0.5, 'triangle', 0.6, 0.5, now + idx * 0.18);
    });
  }

  public playRoundEnd() {
    if (!this.ctx || !this.musicGain) this.init();
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    // Classic chilling minor resolution
    const notes = [220.0, 196.0, 164.81, 110.0];
    notes.forEach((freq, idx) => {
      this.playTone(freq, 'triangle', 0.5, 0.4, now + idx * 0.22);
    });
  }

  // --- POWER-UPS & ANNOUNCER ---
  public playPowerupSpawn() {
    if (!this.ctx || !this.sfxGain) this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.playTone(523.25, 'sine', 0.1, 0.3, now);
    this.playTone(659.25, 'sine', 0.1, 0.3, now + 0.08);
    this.playTone(783.99, 'sine', 0.2, 0.35, now + 0.16);
  }

  public playPowerupPickup(type: string) {
    if (!this.ctx || !this.sfxGain) this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // Fanfare jingle
    [440, 554.37, 659.25, 880].forEach((f, i) => {
      this.playTone(f, 'square', 0.18, 0.3, now + i * 0.07);
    });

    // Voice announcement
    let text = '';
    if (type === 'insta_kill') text = 'INSTA-KILL!';
    else if (type === 'max_ammo') text = 'MAX AMMO!';
    else if (type === 'double_points') text = 'DOUBLE POINTS!';
    else if (type === 'nuke') {
      text = 'KABOOM!';
      this.playExplosion(true);
    } else if (type === 'carpenter') text = 'CARPENTER!';
    else if (type === 'fire_sale') text = 'FIRE SALE!';

    this.speakAnnouncement(text);
  }

  public playMysteryBoxJingle() {
    if (!this.ctx || !this.musicGain) this.init();
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    // Whimsical circus arpeggio
    const melody = [523, 587, 659, 698, 784, 880, 987, 1046];
    melody.forEach((freq, idx) => {
      this.playTone(freq, 'triangle', 0.15, 0.3, now + idx * 0.1);
    });
  }

  public playTeddyBearLaugh() {
    if (!this.ctx || !this.sfxGain) this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // High-pitched cackling giggle
    [800, 1100, 850, 1200, 900, 1300].forEach((freq, idx) => {
      this.playTone(freq, 'sawtooth', 0.08, 0.4, now + idx * 0.1);
    });
    this.speakAnnouncement('BYE BYE!');
  }

  public playPerkJingle(perk: string) {
    if (!this.ctx || !this.musicGain) this.init();
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    // Distinct melodic chimes for each perk
    if (perk === 'juggernog') {
      // "When you need some help to get by, something to make you feel strong..."
      [261, 329, 392, 523, 392, 523].forEach((f, i) => this.playTone(f, 'square', 0.2, 0.3, now + i * 0.12));
    } else if (perk === 'speedcola') {
      // Fast zippy tune
      [440, 554, 659, 880, 1108].forEach((f, i) => this.playTone(f, 'sawtooth', 0.12, 0.25, now + i * 0.08));
    } else if (perk === 'doubletap') {
      // Root beer swing
      [300, 375, 450, 600].forEach((f, i) => this.playTone(f, 'triangle', 0.18, 0.35, now + i * 0.14));
    } else if (perk === 'quickrevive') {
      // Fish / revitalizing bubble notes
      [587, 659, 783, 987].forEach((f, i) => this.playTone(f, 'sine', 0.2, 0.35, now + i * 0.1));
    } else {
      [350, 440, 523, 700].forEach((f, i) => this.playTone(f, 'triangle', 0.18, 0.3, now + i * 0.12));
    }
  }

  // --- PERK BOTTLE DRINKING AUDIO FX ---
  public playPerkBottleOpen() {
    if (!this.ctx || !this.sfxGain) this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Sharp metal bottlecap pry/pop
    this.playTone(920, 'triangle', 0.06, 0.45, now);
    this.playTone(1450, 'sawtooth', 0.04, 0.35, now + 0.02);
    // Carbonation hiss fizz
    this.playNoise(0.22, 3600, 0.35);
    // Bottlecap metallic flick/spin clink
    this.playTone(2400, 'sine', 0.12, 0.25, now + 0.08);
  }

  public playPerkDrinking() {
    if (!this.ctx || !this.sfxGain) this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Deep liquid glug / gulping swallows
    this.playTone(190, 'sine', 0.08, 0.5, now);
    this.playTone(260, 'triangle', 0.07, 0.4, now + 0.02);
    this.playTone(140, 'sine', 0.1, 0.55, now + 0.06);
    this.playNoise(0.06, 800, 0.15);
  }

  public playPerkFinished() {
    if (!this.ctx || !this.sfxGain) this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Satisfied deep breath / throat exhale
    this.playNoise(0.35, 1200, 0.25);
    // Glass bottle toss clink & drop
    this.playTone(1650, 'sine', 0.15, 0.3, now + 0.15);
    this.playTone(1100, 'triangle', 0.1, 0.25, now + 0.22);
    this.playNoise(0.18, 500, 0.4);
  }

  public playPackAPunchInsert() {
    if (!this.ctx || !this.sfxGain) this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Heavy mechanical sliding clunk + magnetic clamp latch
    this.playNoise(0.35, 600, 0.7);
    this.playTone(180, 'sawtooth', 0.25, 0.5, now + 0.05);
    this.playTone(130, 'triangle', 0.4, 0.6, now + 0.15);
  }

  public playPackAPunchProcessing() {
    if (!this.ctx || !this.sfxGain) this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Electric plasma arcing buzz
    this.playTone(220, 'sawtooth', 0.15, 0.25, now);
    this.playTone(440, 'sine', 0.2, 0.3, now + 0.05);
    this.playTone(660, 'square', 0.18, 0.2, now + 0.1);
  }

  public playPackAPunchUpgrade() {
    if (!this.ctx || !this.sfxGain) this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Divine energy surge + triumphant jingle
    [261, 329, 392, 523, 659, 783, 1046, 1318].forEach((f, i) => {
      this.playTone(f, 'sine', 0.35, 0.45, now + i * 0.09);
    });
    this.playNoise(0.7, 2200, 0.45);
  }

  public playPackAPunchRetrieve() {
    if (!this.ctx || !this.sfxGain) this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Crispy weapon cocking & magical chime
    this.playTone(784, 'sine', 0.2, 0.4, now);
    this.playTone(1046, 'sine', 0.35, 0.45, now + 0.08);
    this.playNoise(0.2, 3500, 0.4);
  }

  // --- EXPLOSIONS & GRENADES ---
  public playExplosion(isNuke: boolean = false) {
    if (!this.ctx || !this.sfxGain) this.init();
    if (!this.ctx || !this.sfxGain) return;

    const now = this.ctx.currentTime;
    const duration = isNuke ? 1.8 : 0.8;

    // Sub rumble
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isNuke ? 120 : 90, now);
    osc.frequency.exponentialRampToValueAtTime(20, now + duration);

    gain.gain.setValueAtTime(0.9, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration);

    this.playNoise(duration, isNuke ? 800 : 1200, 0.9);
  }

  // --- PHD FLOPPER EXPLOSION ---
  public playPhdExplosion() {
    if (!this.ctx || !this.sfxGain) this.init();
    if (!this.ctx || !this.sfxGain) return;

    const now = this.ctx.currentTime;
    const duration = 1.3;

    // Heavy nuclear sub-boom
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(18, now + duration);

    gain.gain.setValueAtTime(1.0, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration);

    // Purple plasma electric discharge zap
    this.playTone(680, 'sine', 0.25, 0.45, now);
    this.playTone(340, 'triangle', 0.4, 0.6, now + 0.04);
    this.playTone(85, 'sine', 0.6, 0.7, now + 0.08);

    // Explosive fire blast roar
    this.playNoise(duration, 1500, 1.0);
  }

  // --- POWER SWITCH ---
  public playPowerSwitch() {
    if (!this.ctx || !this.sfxGain) this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Heavy mechanical clunk + electric power generator hum up
    this.playNoise(0.3, 800, 0.7);
    this.playTone(110, 'sawtooth', 0.8, 0.5, now + 0.1);
    this.playTone(220, 'sine', 1.2, 0.4, now + 0.2);
    this.playTone(440, 'sine', 1.5, 0.3, now + 0.4);
  }

  // --- STANCE & MOVEMENT AUDIO ---
  public playDolphinDive() {
    if (!this.ctx || !this.sfxGain) this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // Launch aerodynamic burst / jump whoosh
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.45);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(800, now);
    filter.frequency.exponentialRampToValueAtTime(200, now + 0.45);
    filter.Q.setValueAtTime(2.0, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    noise.start(now);
    this.playTone(150, 'sine', 0.35, 0.3, now);
  }

  public playDiveImpact() {
    if (!this.ctx || !this.sfxGain) this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // Heavy belly flop / ground impact thud & slide
    this.playTone(85, 'triangle', 0.25, 0.55, now);
    this.playTone(55, 'sine', 0.3, 0.65, now);
    this.playNoise(0.2, 800, 0.4);
  }

  public playSlide() {
    if (!this.ctx || !this.sfxGain) this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    
    // Concrete / ground friction sliding swoosh
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.65);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(350, now + 0.65);
    filter.Q.setValueAtTime(3.0, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    noise.start(now);

    // Subtle low whoosh
    this.playTone(180, 'sine', 0.4, 0.25, now);
  }

  public playStanceChange(stance: 'stand' | 'crouch' | 'prone') {
    if (!this.ctx || !this.sfxGain) this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Gear rustle / cloth sound
    this.playNoise(0.12, 1200, 0.15);
    if (stance === 'prone') {
      this.playTone(120, 'triangle', 0.15, 0.2, now);
    } else if (stance === 'crouch') {
      this.playTone(160, 'triangle', 0.1, 0.15, now);
    } else {
      this.playTone(220, 'triangle', 0.1, 0.15, now);
    }
  }

  // --- HEARTBEAT FOR LOW HP ---
  public startHeartbeat() {
    if (this.heartbeatInterval) return;
    this.heartbeatInterval = setInterval(() => {
      this.playTone(65, 'sine', 0.12, 0.5);
      setTimeout(() => this.playTone(55, 'sine', 0.15, 0.4), 180);
    }, 850);
  }

  public stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  public startMenuTheme() {
    if (!this.ctx || !this.musicGain) this.init();
    if (!this.ctx || !this.musicGain || this.menuThemeInterval) return;

    const playPhrase = () => {
      if (!this.ctx || !this.musicGain) return;
      const now = this.ctx.currentTime;
      const notes = [55, 65.41, 73.42, 49, 55, 82.41];
      notes.forEach((frequency, index) => {
        this.playMusicTone(frequency, 'sawtooth', 2.8, 0.08, now + index * 0.62);
        this.playMusicTone(frequency * 2, 'triangle', 1.4, 0.03, now + index * 0.62 + 0.08);
      });
      this.playMusicTone(36.71, 'sine', 3.4, 0.12, now);
      this.playMusicTone(43.65, 'sine', 3.4, 0.1, now + 2.1);
    };

    playPhrase();
    this.menuThemeInterval = setInterval(playPhrase, 3800);
  }

  public stopMenuTheme() {
    if (this.menuThemeInterval) {
      clearInterval(this.menuThemeInterval);
      this.menuThemeInterval = null;
    }
  }

  // --- INTERNAL SYNTH UTILS ---
  // --- MENU & UI AUDIO ---
  public playMenuHover() {
    if (!this.ctx || !this.sfxGain) this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.playTone(850, 'sine', 0.04, 0.15, now);
  }

  public playMenuSelect() {
    if (!this.ctx || !this.sfxGain) this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.playTone(520, 'triangle', 0.08, 0.4, now);
    this.playTone(1040, 'sine', 0.12, 0.35, now + 0.03);
    this.playNoise(0.06, 2500, 0.2);
  }

  public playMenuBack() {
    if (!this.ctx || !this.sfxGain) this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.playTone(600, 'sine', 0.06, 0.3, now);
    this.playTone(400, 'sine', 0.09, 0.25, now + 0.04);
  }

  private playTone(freq: number, type: OscillatorType, duration: number, volume: number, startTime?: number) {
    if (!this.ctx || !this.sfxGain) return;
    const t = startTime || this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);

    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + duration);
  }

  private playMusicTone(freq: number, type: OscillatorType, duration: number, volume: number, startTime: number) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  private playNoise(duration: number, cutoff: number, volume: number) {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, now);
    filter.frequency.exponentialRampToValueAtTime(100, now + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    noise.start(now);
  }

  private speakAnnouncement(text: string) {
    if (!('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95;
      utterance.pitch = 0.65; // Deep sinister announcer tone
      utterance.volume = this.voiceVolume;
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      // Ignore if speech synth is unavailable
    }
  }
}

export const soundEngine = new SoundEngine();
