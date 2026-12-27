import type { Swing } from '../../src/player/springs';
export type Textile = Pick<Swing,'stiff'|'loose'|'damping'|'air'|'inertia'|'weight'|'limit'> & { thickness:number };

/** Pilot's original coat motion, usable as a material calibration reference. */
export const pilotCoatMotion = {stiff:15,loose:9,damping:.5,air:1.15,inertia:.29,weight:5,limit:.19} as const;
