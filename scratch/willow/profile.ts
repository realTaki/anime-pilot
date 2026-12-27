import type { Textile } from '../../base/garments/textile';
export const MANTLE_RIBS = Array.from({length:12},(_,i)=>.99+(2*Math.PI-1.98)*i/11);
// Measurements in metres in the Pilot bind space: +Y up, +Z toward camera.
// Character-owned data. The visible wardrobe can be replaced without touching the head rig.
export const willow = {
  id: 'willow-swordswoman', headSocket: 'Head', // a separately authored head may be attached later
  palette: {
    skin: 0xffe3d0, ivory: 0xfffdf7, lace: 0xf9f0e9, warmSeam: 0xb7a39b,
    bodice: 0x5a4845, bone: 0x806961, leather: 0xc98d6a, edge: 0x815139,
    brass: 0xddad67, coat: 0xa9b1bf, piping: 0x788294, collar: 0xbac0cc,
    cuff: 0xc0a697, boot: 0xb2998d, sole: 0x786458
  },
  stays: { bottom: .994, top: 1.215, boning: [-2.40,-1.67,-1.04,-.49,.49,1.04,1.67,2.40] },
  blouse: { bottom:1.199, top:1.295, pleats: 26 },
  shorts: { waist:.999, fork:.825, seam:.911, hem:.828 },
  boots: { top:.456, cuffLow:.361, ankle:.118, sole:.021 },
  // height fraction, half width, front depth, back depth, z centre
  mantle: [[0,.239,.124,.168,-.023],[.12,.238,.124,.171,-.025],[.33,.218,.126,.171,-.023],[.60,.185,.120,.143,-.016],[.8,.157,.118,.120,-.009],[1,.169,.113,.102,-.008]],
  // Native Pilot coat: stiff 15, loose 9, damping .5, air 1.15, limit .19.
  // Willow has a broader, much lighter and more fluid travelling mantle.
  fabric: {
    mantle:{ thickness:.0018, stiff:9, loose:6.4, damping:.65, air:1.8, inertia:.40, weight:5, limit:.43 },
    sleeve:{ thickness:.0026, stiff:17, loose:12, damping:.72, air:1.3, inertia:.19, weight:5, limit:.35 }
  },
  sleeves:[[0,.055],[.055,.070],[.12,.066],[.25,.057],[.52,.056],[.73,.068],[.84,.071],[.92,.052],[1,.032]]
} as const;

/** Optional caller overrides are typed as dimensions, not default literal values. */
export type WillowProfile = {
  id: string; headSocket: string; palette: Record<keyof typeof willow.palette,number>;
  stays: {bottom:number;top:number;boning:ReadonlyArray<number>};
  blouse: {bottom:number;top:number;pleats:number};
  shorts: {waist:number;fork:number;seam:number;hem:number};
  boots: {top:number;cuffLow:number;ankle:number;sole:number};
  fabric: {mantle: Textile;sleeve: Textile};
  mantle: ReadonlyArray<readonly number[]>;sleeves:ReadonlyArray<readonly number[]>;
};
