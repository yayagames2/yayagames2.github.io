// Song themes for the adaptive music player (lib/music2.js). Each game gets its own sound.
import { P, SC } from './music2.js';

export const SPLASH = {
  title: { bpm: 100, style: 'bounce', seed: 5, scale: SC('F', 'pent', 65, 9), pad: 'warm', strum: 1, bass: 'reggae', drums: 'pop', clap: 1, swing: .12,
    lead: 'steel', leadV: .034, leadAlways: 1, arp: 'marimba', arpV: .014,
    sec: { A: { prog: P('F Dm Bb C F Dm Gm C') }, B: { prog: P('Bb C Am Dm Bb C F C') }, C: { prog: P('Dm Bb F C Dm Bb Gm C') } } },
  race: { bpm: 128, style: 'busy', seed: 17, scale: SC('G', 'pent', 67, 9), pad: 'soft', strum: 1, bass: 'bounce', drums: 'dembow', clap: 1,
    lead: 'steel', leadV: .036, lead2: 'whistle', lead2Oct: 0, arp: 'marimba', arpV: .016,
    sec: { A: { prog: P('G Em C D G Em C D') }, B: { prog: P('C D Bm Em C D G D') }, C: { prog: P('Em C G D Em C Am D') } } },
  endless: { bpm: 136, style: 'busy', seed: 29, scale: SC('E', 'mpent', 64, 9), pad: 'strings', bass: 'drive', drums: 'pop', clap: 1,
    lead: 'synth', leadV: .03, lead2: 'steel', lead2Oct: 12, arp: 'pluck', arpV: .016,
    sec: { A: { prog: P('Em C G D Em C G B') }, B: { prog: P('C D Em Em C D B B') }, C: { prog: P('Am Em C D Am Em C B') } } },
};

export const SPIRE = {
  title: { bpm: 92, style: 'calm', seed: 3, scale: SC('A', 'minor', 69, 9), pad: 'glass', bass: 'soft', drums: 'none', lead: 'bell', leadV: .03, leadAlways: 1, arp: 'kalimba', arpV: .012,
    sec: { A: { prog: P('Am F C G Am Dm Em E') }, B: { prog: P('F G Em Am F G C E') } } },
  ice: { bpm: 104, style: 'calm', seed: 11, scale: SC('A', 'minor', 69, 9), pad: 'glass', bass: 'pluck', drums: 'light', lead: 'bell', leadV: .03, lead2: 'kalimba', lead2Oct: 12, arp: 'bell', arpV: .01,
    sec: { A: { prog: P('Am F C G Am Dm Em E') }, B: { prog: P('F G Am Am F G E E') }, C: { prog: P('Dm Am F C Dm Am Em E') } } },
  candy: { bpm: 124, style: 'bounce', seed: 23, scale: SC('C', 'pent', 72, 9), pad: 'soft', bass: 'bounce', drums: 'bounce', clap: 1, lead: 'marimba', leadV: .036, lead2: 'chip', lead2Oct: 12, arp: 'chip', arpV: .008,
    sec: { A: { prog: P('C Am F G C Em F G') }, B: { prog: P('F G Em Am F G C G') }, C: { prog: P('Am F C G Am F D G') } } },
  jungle: { bpm: 108, style: 'busy', seed: 37, scale: SC('D', 'dorian', 62, 9), pad: 'warm', bass: 'deep', drums: 'tribal', lead: 'kalimba', leadV: .034, lead2: 'flute', lead2Oct: 12, arp: 'marimba', arpV: .014,
    sec: { A: { prog: P('Dm C Bb C Dm F G Em') }, B: { prog: P('G Dm C Dm G Am Bb C') }, C: { prog: P('Bb C Dm Dm Bb C A A') } } },
  sunset: { bpm: 120, style: 'busy', seed: 41, scale: SC('E', 'minor', 64, 9), pad: 'strings', bass: 'drive', drums: 'rock', lead: 'brass', leadV: .03, lead2: 'synth', lead2Oct: 0, arp: 'pluck', arpV: .014,
    sec: { A: { prog: P('Em C D B Em G C B') }, B: { prog: P('C D Em Em C D B B') }, C: { prog: P('Am Em C D Am Em C B') } } },
  boss: { bpm: 140, style: 'busy', seed: 59, scale: SC('E', 'minor', 64, 9), pad: 'organ', bass: 'drive', drums: 'boss', lead: 'brass', leadV: .032, lead2: 'synth', arp: 'synth', arpV: .01,
    sec: { A: { prog: P('Em F Em Dm Em F G B') }, B: { prog: P('C D Em Em C D B B') } } },
};

export const KIBO = {
  title: { bpm: 96, style: 'calm', seed: 7, scale: SC('C', 'pent', 67, 9), pad: 'warm', bass: 'soft', drums: 'light', lead: 'marimba', leadV: .034, leadAlways: 1, arp: 'kalimba', arpV: .012,
    sec: { A: { prog: P('C Am F G C Am Dm G') }, B: { prog: P('F G Em Am F G C G') } } },
  day: { bpm: 116, style: 'bounce', seed: 13, scale: SC('C', 'pent', 67, 9), pad: 'warm', bass: 'bounce', drums: 'bounce', lead: 'marimba', leadV: .036, lead2: 'whistle', lead2Oct: 0, arp: 'kalimba', arpV: .014, strum: 1,
    sec: { A: { prog: P('C Am F G C Am Dm G') }, B: { prog: P('F G Em Am F G C G') }, C: { prog: P('Am F C G Am F D G') } } },
  river: { bpm: 104, style: 'bounce', seed: 19, scale: SC('F', 'pent', 65, 9), pad: 'soft', bass: 'reggae', drums: 'pop', swing: .14, lead: 'steel', leadV: .034, lead2: 'flute', arp: 'marimba', arpV: .012, strum: 1,
    sec: { A: { prog: P('F Dm Bb C F Am Bb C') }, B: { prog: P('Bb C Dm Dm Bb C F C') } } },
  temple: { bpm: 100, style: 'calm', seed: 31, scale: SC('D', 'dorian', 62, 9), pad: 'organ', bass: 'deep', drums: 'tribal', lead: 'flute', leadV: .03, lead2: 'kalimba', lead2Oct: 12, arp: 'bell', arpV: .009,
    sec: { A: { prog: P('Dm C Dm Bb Dm C Gm A') }, B: { prog: P('Bb C Dm Dm Gm C A A') } } },
  chase: { bpm: 150, style: 'busy', seed: 43, scale: SC('A', 'minor', 69, 9), pad: 'strings', bass: 'drive', drums: 'rock', lead: 'brass', leadV: .03, lead2: 'synth', arp: 'pluck', arpV: .016, leadAlways: 1,
    sec: { A: { prog: P('Am F G E Am F G E') }, B: { prog: P('Dm Am F E Dm Am F E') } } },
  falls: { bpm: 112, style: 'bounce', seed: 47, scale: SC('G', 'pent', 67, 9), pad: 'glass', bass: 'pluck', drums: 'pop', lead: 'kalimba', leadV: .036, lead2: 'bell', lead2Oct: 12, arp: 'marimba', arpV: .014,
    sec: { A: { prog: P('G Em C D G Bm C D') }, B: { prog: P('C D Em Em C D G D') } } },
  boss: { bpm: 138, style: 'busy', seed: 53, scale: SC('E', 'minor', 64, 9), pad: 'organ', bass: 'drive', drums: 'boss', lead: 'brass', leadV: .032, lead2: 'synth', arp: 'synth', arpV: .01, leadAlways: 1,
    sec: { A: { prog: P('Em C Em D Em C B B') }, B: { prog: P('Am Em C B Am Em C B') } } },
};

export const CAPY = {
  title: { bpm: 96, style: 'calm', seed: 9, scale: SC('D', 'pent', 66, 9), pad: 'warm', bass: 'reggae', drums: 'light', swing: .12, lead: 'flute', leadV: .03, leadAlways: 1, arp: 'kalimba', arpV: .012, strum: 1,
    sec: { A: { prog: P('D Bm G A D Bm Em A') }, B: { prog: P('G A F#m Bm G A D A') } } },
  river: { bpm: 118, style: 'bounce', seed: 21, scale: SC('C', 'pent', 67, 9), pad: 'soft', bass: 'reggae', drums: 'pop', swing: .1, clap: 1, lead: 'steel', leadV: .034, lead2: 'whistle', lead2Oct: 0, arp: 'marimba', arpV: .014, strum: 1,
    sec: { A: { prog: P('C Am F G C Am F G') }, B: { prog: P('F G Em Am F G C G') }, C: { prog: P('Am Em F C Am Em F G') } } },
};

export const SURF = {
  title: { bpm: 88, style: 'calm', seed: 61, scale: SC('D', 'pent', 66, 9), pad: 'warm', bass: 'soft', drums: 'light', swing: .1, lead: 'pluck', leadV: .03, leadAlways: 1, arp: 'kalimba', arpV: .012, strum: 1,
    sec: { A: { prog: P('D A Bm G D A G A') }, B: { prog: P('G A F#m Bm G A D A') } } },
  surf: { bpm: 132, style: 'busy', seed: 67, scale: SC('E', 'mixo', 64, 9), pad: 'soft', bass: 'walk', drums: 'rock', strum: 1, lead: 'pluck', leadV: .036, lead2: 'organ', lead2Oct: -12, arp: 'pluck', arpV: .014,
    sec: { A: { prog: P('E E A A E E B A') }, B: { prog: P('A A E E B A E B') }, C: { prog: P('C#m A E B C#m A B B') } } },
  sunset: { bpm: 96, style: 'bounce', seed: 71, scale: SC('A', 'pent', 69, 9), pad: 'warm', bass: 'reggae', drums: 'pop', swing: .14, strum: 1, lead: 'steel', leadV: .032, lead2: 'flute', arp: 'marimba', arpV: .012,
    sec: { A: { prog: P('A F#m D E A F#m D E') }, B: { prog: P('D E C#m F#m D E A E') } } },
  morning: { bpm: 108, style: 'bounce', seed: 73, scale: SC('G', 'pent', 67, 9), pad: 'glass', bass: 'pluck', drums: 'light', strum: 1, lead: 'kalimba', leadV: .034, lead2: 'whistle', lead2Oct: 0, arp: 'kalimba', arpV: .012,
    sec: { A: { prog: P('G D Em C G D C D') }, B: { prog: P('C D Bm Em C D G D') } } },
  giant: { bpm: 120, style: 'busy', seed: 79, scale: SC('D', 'minor', 62, 9), pad: 'strings', bass: 'deep', drums: 'tribal', lead: 'brass', leadV: .03, lead2: 'synth', arp: 'pluck', arpV: .014,
    sec: { A: { prog: P('Dm Bb C Am Dm Bb C A') }, B: { prog: P('Bb C Dm Dm Bb C A A') }, C: { prog: P('Gm Dm Bb C Gm Dm A A') } } },
  night: { bpm: 90, style: 'calm', seed: 83, scale: SC('B', 'minor', 66, 9), pad: 'glass', bass: 'soft', drums: 'light', lead: 'bell', leadV: .03, lead2: 'kalimba', lead2Oct: 12, arp: 'bell', arpV: .01,
    sec: { A: { prog: P('Bm G D A Bm G Em F#') }, B: { prog: P('G A F#m Bm G A F# F#') } } },
  storm: { bpm: 138, style: 'busy', seed: 89, scale: SC('E', 'minor', 64, 9), pad: 'organ', bass: 'drive', drums: 'rock', lead: 'synth', leadV: .03, lead2: 'brass', arp: 'synth', arpV: .01,
    sec: { A: { prog: P('Em C D B Em C Am B') }, B: { prog: P('C D Em Em C D B B') } } },
  contest: { bpm: 128, style: 'busy', seed: 97, scale: SC('C', 'pent', 67, 9), pad: 'soft', bass: 'bounce', drums: 'pop', clap: 1, strum: 1, lead: 'steel', leadV: .034, lead2: 'brass', lead2Oct: 0, arp: 'marimba', arpV: .014,
    sec: { A: { prog: P('C G Am F C G F G') }, B: { prog: P('F G Em Am F G C G') }, C: { prog: P('Am F C G Am F D G') } } },
};
// Siren Rush: night-city cruising, a tense pursuit theme, the cop side and the title
export const CHASE = {
  title: { bpm: 100, style: 'bounce', seed: 101, scale: SC('A', 'minor', 64, 9), pad: 'glass', bass: 'deep', drums: 'light', swing: .08, lead: 'synth', leadV: .022, leadAlways: 1, arp: 'pluck', arpV: .012,
    sec: { A: { prog: P('Am F C G Am F G G') }, B: { prog: P('F G Em Am F G E E') } } },
  cruise: { bpm: 104, style: 'bounce', seed: 107, scale: SC('E', 'minor', 64, 9), pad: 'glass', bass: 'pluck', drums: 'pop', clap: 1, swing: .1, lead: 'kalimba', leadV: .028, arp: 'pluck', arpV: .012,
    sec: { A: { prog: P('Em C G D Em C Am B') }, B: { prog: P('C D Bm Em C D B B') } } },
  pursuit: { bpm: 152, style: 'busy', seed: 113, scale: SC('D', 'minor', 62, 9), pad: 'strings', bass: 'drive', drums: 'boss', lead: 'brass', leadV: .03, lead2: 'synth', lead2Oct: 0, arp: 'synth', arpV: .012,
    form: ['A', 'A', 'B', 'A', 'C', 'B'], sec: { A: { prog: P('Dm Dm Bb A Dm Dm Bb A') }, B: { prog: P('Gm A Dm Bb Gm A A A') }, C: { prog: P('Bb C Dm Dm Bb C A A') } } },
  cop: { bpm: 140, style: 'busy', seed: 127, scale: SC('C', 'dorian', 62, 9), pad: 'strings', bass: 'drive', drums: 'rock', lead: 'brass', leadV: .03, lead2: 'synth', arp: 'pluck', arpV: .014,
    sec: { A: { prog: P('Cm Cm Ab Bb Cm Cm Ab G') }, B: { prog: P('Ab Bb Gm Cm Ab Bb G G') } } },
};
// Case Craft: the phone shop, designing, the oven countdown and the big reveal
export const CASE = {
  shop: { bpm: 104, style: 'bounce', seed: 131, scale: SC('F', 'pent', 65, 9), pad: 'glass', bass: 'pluck', drums: 'pop', clap: 1, swing: .1, strum: 1, lead: 'marimba', leadV: .03, leadAlways: 1, arp: 'kalimba', arpV: .012,
    sec: { A: { prog: P('F Dm Bb C F Dm Bb C') }, B: { prog: P('Bb C Am Dm Bb C F C') } } },
  design: { bpm: 92, style: 'calm', seed: 137, scale: SC('A', 'pent', 66, 9), pad: 'warm', bass: 'soft', drums: 'light', swing: .12, lead: 'kalimba', leadV: .026, arp: 'bell', arpV: .01,
    sec: { A: { prog: P('A F#m D E A F#m D E') }, B: { prog: P('D E C#m F#m D E A E') } } },
  oven: { bpm: 126, style: 'busy', seed: 139, scale: SC('D', 'minor', 62, 9), pad: 'strings', bass: 'drive', drums: 'march', lead: 'pluck', leadV: .024, arp: 'synth', arpV: .01,
    form: ['A', 'B'], sec: { A: { prog: P('Dm Bb C A Dm Bb C A') }, B: { prog: P('Bb C Dm Dm Bb C A A') } } },
  reveal: { bpm: 120, style: 'bounce', seed: 149, scale: SC('C', 'pent', 67, 9), pad: 'soft', bass: 'bounce', drums: 'pop', clap: 1, strum: 1, lead: 'steel', leadV: .034, lead2: 'bell', lead2Oct: 12, arp: 'marimba', arpV: .014,
    sec: { A: { prog: P('C G Am F C G F G') }, B: { prog: P('F G Em Am F G C G') }, C: { prog: P('Am F C G Am F D G') } } },
};
// Lemon Lane: sunny title, calm morning prep, a bossa-style shop day that grows with the line, evening report
export const LEMON = {
  title: { bpm: 108, style: 'bounce', seed: 151, scale: SC('G', 'pent', 67, 9), pad: 'warm', bass: 'reggae', drums: 'pop', clap: 1, swing: .12, strum: 1, lead: 'steel', leadV: .032, leadAlways: 1, arp: 'marimba', arpV: .012,
    sec: { A: { prog: P('G Em C D G Em C D') }, B: { prog: P('C D Bm Em C D G D') } } },
  prep: { bpm: 90, style: 'calm', seed: 157, scale: SC('D', 'pent', 66, 9), pad: 'glass', bass: 'soft', drums: 'light', swing: .1, lead: 'kalimba', leadV: .026, arp: 'kalimba', arpV: .01, strum: 1,
    sec: { A: { prog: P('D Bm G A D Bm G A') }, B: { prog: P('G A F#m Bm G A D A') } } },
  day: { bpm: 116, style: 'bounce', seed: 163, scale: SC('A', 'mixo', 64, 9), pad: 'soft', bass: 'walk', drums: 'dembow', swing: .1, strum: 1, lead: 'marimba', leadV: .03, lead2: 'whistle', lead2Oct: 0, arp: 'steel', arpV: .012,
    sec: { A: { prog: P('A D E D A D E E') }, B: { prog: P('D E C#m F#m D E A E') }, C: { prog: P('F#m D A E F#m D E E') } } },
  report: { bpm: 84, style: 'calm', seed: 167, scale: SC('F', 'pent', 65, 9), pad: 'warm', bass: 'soft', drums: 'light', lead: 'bell', leadV: .026, leadAlways: 1, arp: 'bell', arpV: .009,
    sec: { A: { prog: P('F Dm Bb C F Dm Bb C') }, B: { prog: P('Bb C Am Dm Bb C F C') } } },
};

export const PAJAMA = {
  title: { bpm: 92, style: 'calm', seed: 211, scale: SC('C', 'pent', 72, 9), pad: 'glass', bass: 'soft', drums: 'light', swing: .08, lead: 'kalimba', leadV: .03, leadAlways: 1, arp: 'bell', arpV: .011,
    sec: { A: { prog: P('C Am F G C Am F G') }, B: { prog: P('F G Em Am F G C G') } } },
  room: { bpm: 100, style: 'bounce', seed: 223, scale: SC('F', 'pent', 70, 9), pad: 'warm', bass: 'soft', drums: 'pop', clap: 1, swing: .1, lead: 'marimba', leadV: .03, leadAlways: 1, arp: 'kalimba', arpV: .012,
    sec: { A: { prog: P('F Dm Bb C F Dm Bb C') }, B: { prog: P('Bb C Am Dm Bb C F C') } } },
  play: { bpm: 118, style: 'bounce', seed: 229, scale: SC('G', 'pent', 67, 9), pad: 'soft', bass: 'walk', drums: 'pop', clap: 1, swing: .12, strum: 1, lead: 'whistle', leadV: .028, arp: 'marimba', arpV: .013,
    sec: { A: { prog: P('G Em C D G Em C D') }, B: { prog: P('C D Bm Em C D G D') } } },
  night: { bpm: 66, style: 'calm', seed: 233, scale: SC('D', 'pent', 74, 9), pad: 'glass', bass: 'soft', drums: 'none', lead: 'bell', leadV: .024, leadAlways: 1, arp: 'kalimba', arpV: .009,
    sec: { A: { prog: P('D Bm G A D Bm G A') }, B: { prog: P('G A F#m Bm G A D A') } } },
};

export const DISCO = {
  title: { bpm: 112, style: 'bounce', seed: 307, scale: SC('A', 'dorian', 69, 9), pad: 'warm', bass: 'walk', drums: 'bounce', clap: 1, swing: .04, strum: 1, lead: 'whistle', leadV: .028, leadAlways: 1, arp: 'marimba', arpV: .012,
    sec: { A: { prog: P('Am D Am D F G Am Am') }, B: { prog: P('F G Em Am F G Am G') } } },
  play: { bpm: 124, style: 'bounce', seed: 311, scale: SC('E', 'dorian', 64, 9), pad: 'soft', bass: 'walk', drums: 'bounce', clap: 1, swing: .03, strum: 1, lead: 'steel', leadV: .03, lead2: 'whistle', lead2Oct: 0, arp: 'marimba', arpV: .014,
    sec: { A: { prog: P('Em A Em A C D Em Em') }, B: { prog: P('C D Bm Em C D Em D') }, C: { prog: P('Am D G C Am B Em Em') } } },
  win: { bpm: 118, style: 'bounce', seed: 317, scale: SC('G', 'pent', 67, 9), pad: 'warm', bass: 'walk', drums: 'bounce', clap: 1, lead: 'bell', leadV: .03, leadAlways: 1, arp: 'marimba', arpV: .012,
    sec: { A: { prog: P('G Em C D G Em C D') }, B: { prog: P('C D Bm Em C D G D') } } },
};

export const ZORI = {
  title: { bpm: 98, style: 'calm', seed: 61, scale: SC('D', 'dorian', 62, 9), pad: 'warm', bass: 'soft', drums: 'tribal', lead: 'flute', leadV: .032, leadAlways: 1, arp: 'kalimba', arpV: .012,
    sec: { A: { prog: P('Dm C Bb C Dm F G Am') }, B: { prog: P('Bb C Dm Dm Bb C A A') } } },
  sunrise: { bpm: 112, style: 'bounce', seed: 67, scale: SC('C', 'pent', 67, 9), pad: 'warm', bass: 'bounce', drums: 'tribal', lead: 'marimba', leadV: .034, lead2: 'flute', lead2Oct: 0, arp: 'kalimba', arpV: .014, strum: 1,
    sec: { A: { prog: P('C Am F G C Am Dm G') }, B: { prog: P('F G Em Am F G C G') }, C: { prog: P('Am F C G Am F D G') } } },
  river: { bpm: 116, style: 'bounce', seed: 71, scale: SC('F', 'pent', 65, 9), pad: 'soft', bass: 'reggae', drums: 'tribal', swing: .1, lead: 'steel', leadV: .034, lead2: 'kalimba', lead2Oct: 12, arp: 'marimba', arpV: .014,
    sec: { A: { prog: P('F Dm Bb C F Am Bb C') }, B: { prog: P('Bb C Dm Dm Bb C F C') }, C: { prog: P('Dm Bb F C Dm Bb Gm C') } } },
  falls: { bpm: 108, style: 'busy', seed: 73, scale: SC('A', 'minor', 69, 9), pad: 'glass', bass: 'pluck', drums: 'tribal', lead: 'kalimba', leadV: .034, lead2: 'bell', lead2Oct: 12, arp: 'marimba', arpV: .014,
    sec: { A: { prog: P('Am F C G Am F G E') }, B: { prog: P('F G Em Am F G E E') }, C: { prog: P('Dm Am F C Dm Am Em E') } } },
  bamboo: { bpm: 104, style: 'calm', seed: 79, scale: SC('E', 'mpent', 64, 9), pad: 'soft', bass: 'deep', drums: 'tribal', lead: 'flute', leadV: .032, lead2: 'kalimba', lead2Oct: 12, arp: 'pluck', arpV: .012,
    sec: { A: { prog: P('Em D C D Em G Am B') }, B: { prog: P('C D Em Em C D B B') } } },
  night: { bpm: 96, style: 'calm', seed: 83, scale: SC('D', 'minor', 62, 9), pad: 'strings', bass: 'deep', drums: 'light', lead: 'bell', leadV: .03, lead2: 'flute', arp: 'kalimba', arpV: .011,
    sec: { A: { prog: P('Dm Bb F C Dm Bb Gm A') }, B: { prog: P('Bb C Dm Dm Gm C A A') } } },
  temple: { bpm: 104, style: 'busy', seed: 89, scale: SC('D', 'dorian', 62, 9), pad: 'organ', bass: 'deep', drums: 'tribal', lead: 'flute', leadV: .03, lead2: 'kalimba', lead2Oct: 12, arp: 'bell', arpV: .01,
    sec: { A: { prog: P('Dm C Dm Bb Dm C Gm A') }, B: { prog: P('Bb C Dm Dm Gm C A A') }, C: { prog: P('Gm Dm Bb A Gm Dm Bb A') } } },
  volcano: { bpm: 132, style: 'busy', seed: 97, scale: SC('E', 'minor', 64, 9), pad: 'strings', bass: 'drive', drums: 'rock', lead: 'brass', leadV: .03, lead2: 'synth', arp: 'pluck', arpV: .015,
    sec: { A: { prog: P('Em C D B Em G C B') }, B: { prog: P('C D Em Em C D B B') }, C: { prog: P('Am Em C D Am Em C B') } } },
  storm: { bpm: 138, style: 'busy', seed: 101, scale: SC('A', 'minor', 69, 9), pad: 'strings', bass: 'drive', drums: 'boss', lead: 'brass', leadV: .032, lead2: 'synth', arp: 'synth', arpV: .01, leadAlways: 1,
    sec: { A: { prog: P('Am F G E Am F G E') }, B: { prog: P('Dm Am F E Dm Am F E') } } },
};

export const PIP = {
  title: { bpm: 92, style: 'calm', seed: 131, scale: SC('F', 'pent', 65, 9), pad: 'glass', bass: 'soft', drums: 'light', lead: 'marimba', leadV: .032, leadAlways: 1, arp: 'kalimba', arpV: .013,
    sec: { A: { prog: P('F Dm Bb C F Am Bb C') }, B: { prog: P('Bb C Am Dm Bb C F C') } } },
  tank: { bpm: 112, style: 'bounce', seed: 137, scale: SC('C', 'pent', 67, 9), pad: 'warm', bass: 'bounce', drums: 'light', lead: 'kalimba', leadV: .034, lead2: 'marimba', lead2Oct: 12, arp: 'bell', arpV: .012, strum: 1,
    sec: { A: { prog: P('C Am F G C Am Dm G') }, B: { prog: P('F G Em Am F G C G') }, C: { prog: P('Am F C G Am F D G') } } },
  reef: { bpm: 116, style: 'bounce', seed: 139, scale: SC('G', 'pent', 67, 9), pad: 'soft', bass: 'reggae', drums: 'tribal', swing: .1, lead: 'steel', leadV: .034, lead2: 'kalimba', lead2Oct: 12, arp: 'marimba', arpV: .014,
    sec: { A: { prog: P('G Em C D G Bm C D') }, B: { prog: P('C D Em Em C D G D') }, C: { prog: P('Em C G D Em C Am D') } } },
  kelp: { bpm: 100, style: 'calm', seed: 149, scale: SC('D', 'dorian', 62, 9), pad: 'warm', bass: 'soft', drums: 'tribal', lead: 'flute', leadV: .032, lead2: 'kalimba', lead2Oct: 12, arp: 'pluck', arpV: .012,
    sec: { A: { prog: P('Dm C Bb C Dm F G Am') }, B: { prog: P('Bb C Dm Dm Bb C A A') } } },
  wreck: { bpm: 104, style: 'busy', seed: 151, scale: SC('A', 'minor', 69, 9), pad: 'glass', bass: 'pluck', drums: 'tribal', lead: 'bell', leadV: .03, lead2: 'flute', lead2Oct: 0, arp: 'marimba', arpV: .013,
    sec: { A: { prog: P('Am F C G Am F G E') }, B: { prog: P('F G Em Am F G E E') }, C: { prog: P('Dm Am F C Dm Am Em E') } } },
  deep: { bpm: 90, style: 'calm', seed: 157, scale: SC('E', 'minor', 64, 9), pad: 'strings', bass: 'deep', drums: 'light', lead: 'bell', leadV: .03, lead2: 'flute', arp: 'kalimba', arpV: .011,
    sec: { A: { prog: P('Em C D B Em G C B') }, B: { prog: P('C D Em Em Am C B B') } } },
  chase: { bpm: 152, style: 'busy', seed: 167, scale: SC('D', 'minor', 62, 9), pad: 'strings', bass: 'drive', drums: 'boss', lead: 'brass', leadV: .03, lead2: 'synth', lead2Oct: 0, arp: 'synth', arpV: .012, leadAlways: 1,
    sec: { A: { prog: P('Dm Dm Bb A Dm Dm Bb A') }, B: { prog: P('Gm Dm Bb A Gm Dm Bb A') } } },
  ice: { bpm: 108, style: 'bounce', seed: 163, scale: SC('E', 'pent', 64, 9), pad: 'glass', bass: 'soft', drums: 'light', lead: 'bell', leadV: .032, lead2: 'kalimba', lead2Oct: 12, arp: 'kalimba', arpV: .014,
    sec: { A: { prog: P('E C#m A B E G#m A B') }, B: { prog: P('A B C#m C#m A B E B') } } },
};
