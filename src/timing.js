// Seconds on the shared playback and export timeline, at 100 BPM.
export const EIGHTH=.3, ACCENT=24, PEAK=7.2, OPEN=10.2, PHOTOS=12.6, CARD=3.6;

// The helix and the camera use the same authored keyframes. Ease into the
// climb at lake level, then release the burst at normal speed at the summit.
export function introTime(seconds){
 const landing=.85;
 if(seconds<landing)return .23*seconds/landing;
 if(seconds>=PEAK)return 2.4+(seconds-PEAK);
 const u=(seconds-landing)/(PEAK-landing);
 const rise=u-.32*u*(1-u)*(1-2*u);
 return .23+2.17*rise
}
