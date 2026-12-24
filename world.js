// The living view behind the tree. It draws the scenes from art.js with real light, weather, water and
// depth, and pulls the camera back through them as you add generations. Use: Backdrop.to(generations)
const Backdrop = (() => {
  const LAST = 88, CORE = 13;                       // one scene for every generation, 1 to 89. The first 14 are painted before the page opens, the rest after
  const { min, max, exp, abs, sin, cos, floor, hypot, PI } = Math;
  const rest = g => min(LAST, max(0, g - 1));
  const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), ease = t => t * t * (3 - 2 * t), sm = (a, b, x) => ease(clamp((x - a) / (b - a)));
  const hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255);

  // light and weather for each scene. sun and moon: x (share of the half width), y, strength
  const PLACES = [
    { dim:.86, top:'#0c2b2c', mid:'#6f9a4a', hor:'#fbe79a', sun:[-.55,-.46,.9], moon:[.6,.5,0], sunC:'#ffe9a8', cloudA:'#d8f0b0', cloudB:'#1f4a3a', cloud:.0, stars:0, aur:0, hz:.2, water:0, shaft:1.0, rays:1.7, fog:'#a9b866', far:'#3a5f3c', midC:'#11291c', near:'#04100d', haze:[.7,.12,.0], blur:[2.4,1.1,1.1], rim:.3, mist:.32 },
    { dim:.8, top:'#3b86a6', mid:'#9fd0c2', hor:'#fff0b8', sun:[-.52,-.27,.8], moon:[.6,.5,0], sunC:'#fff0b0', cloudA:'#ffffff', cloudB:'#8fb9bd', cloud:.42, stars:0, aur:0, hz:.12, water:0, shaft:.2, rays:.8, fog:'#ecf0b8', far:'#7fb08a', midC:'#3f7a4a', near:'#0f2f1d', haze:[.66,.36,.04], blur:[1.6,.8,1.4], rim:.6, mist:.4 },
    { dim:.88, top:'#27407a', mid:'#d9715a', hor:'#ffd27a', sun:[-.34,.03,1.1], moon:[.6,.5,0], sunC:'#ffc065', cloudA:'#ffb070', cloudB:'#6a3f66', cloud:.6, stars:.04, aur:0, hz:.14, water:0, shaft:.2, rays:1, fog:'#ffb873', far:'#a8605c', midC:'#5c3442', near:'#150f16', haze:[.5,.3,.04], blur:[.8,.3,.8], rim:.95, mist:.45 },
    { dim:.95, top:'#0c1440', mid:'#643a7a', hor:'#ff8a5c', sun:[-.5,.115,.62], moon:[.62,-.34,.25], sunC:'#ff8d52', cloudA:'#ff8f78', cloudB:'#2c2354', cloud:.56, stars:.35, aur:0, hz:.12, water:0, shaft:.06, rays:.45, fog:'#c0647a', far:'#4e3566', midC:'#2a1f42', near:'#0b0a18', haze:[.5,.32,.04], blur:[.6,.2,.8], rim:.7, mist:.34 },
    { dim:.95, top:'#050c22', mid:'#14365f', hor:'#e58e74', sun:[-.7,.27,.3], moon:[-.36,-.27,.8], sunC:'#ff9a70', cloudA:'#8fa4c8', cloudB:'#122345', cloud:.44, stars:.7, aur:0, hz:.1, water:1, shaft:.0, rays:.3, fog:'#3f5a80', far:'#24405f', midC:'#12233a', near:'#040a14', haze:[.35,.2,.03], blur:[.5,.2,.8], rim:.35, mist:.3 },
    { dim:1, top:'#02040f', mid:'#07183a', hor:'#1d4a66', sun:[-.9,.5,0], moon:[-.44,-.2,1.25], sunC:'#a8c4ff', cloudA:'#7d93c4', cloudB:'#050b1e', cloud:.36, stars:1, aur:1, hz:.12, water:1, shaft:.0, rays:.4, fog:'#1d3c58', far:'#0c1c30', midC:'#081424', near:'#03070f', haze:[.3,.2,.03], blur:[.5,.2,.8], rim:.3, mist:.2 },
    { dim:.84, top:'#3a5d96', mid:'#eba58c', hor:'#ffdc98', sun:[-.44,.02,1], moon:[-.8,-.4,0], sunC:'#ffd98c', cloudA:'#ffd0a8', cloudB:'#8a6a90', cloud:.55, stars:.05, aur:0, hz:.12, water:0, shaft:.14, rays:.95, fog:'#ffd2a0', far:'#b58496', midC:'#6c7a4a', near:'#1a2618', haze:[.6,.42,.05], blur:[.6,.2,.8], rim:.85, mist:.5 }
  ];
  const now = (p, o) => ({ rough: 1, flash: 0, bow: 0, ...PLACES[p], ...o });
  const LOOK = [
    now(0, { dim:1, top:'#03101c', mid:'#12405a', hor:'#5fa6a0', sun:[-.55,-.46,0], moon:[-.5,-.4,1.1], sunC:'#a9d8ff', fog:'#3f7f86', far:'#1c4a56', midC:'#0a2230', near:'#030b12', stars:.5, rays:.8, shaft:.0, beam:.5 }),   // the acorn, asleep under the moon
    now(0), now(1), now(2), now(3),
    now(3, { dim:.95, top:'#152455', mid:'#5a6fb4', hor:'#ffd0c4', sun:[-.5,.1,.3], moon:[.62,-.34,.5], cloudA:'#d3dcff', cloudB:'#46558f', cloud:.7, stars:.25, fog:'#c4d0ee', far:'#8294c6', midC:'#5d70a6', near:'#28365e', rim:.3, mist:.5, shaft:0 }),   // first snow
    now(4),
    now(4, { dim:.86, top:'#4a7fb8', mid:'#f0b6a4', hor:'#ffe2a8', sun:[-.55,-.02,1], moon:[-.36,-.5,0], sunC:'#ffd08c', cloudA:'#ffe0cc', cloudB:'#a888a8', cloud:.52, stars:0, fog:'#ffd8b8', far:'#a98a9c', midC:'#6d5a72', near:'#22263a', rays:.8, shaft:.16, mist:.5 }),   // the morning tide
    now(4, { dim:1.1, top:'#0a1418', mid:'#26393f', hor:'#5e7670', sun:[-.7,.27,0], moon:[-.36,-.5,0], cloudA:'#7f979a', cloudB:'#0d181c', cloud:1.02, stars:0, fog:'#5a7072', far:'#26383c', midC:'#14211f', near:'#050c0e', rough:2.1, flash:1, mist:.5 }),   // the storm
    now(5),
    now(5, { dim:.9, top:'#2f3f86', mid:'#e0705c', hor:'#ffcf78', sun:[-.46,.035,1.15], moon:[.7,-.4,.12], sunC:'#ffbe62', cloudA:'#ffb487', cloudB:'#74467a', cloud:.62, stars:.06, aur:0, fog:'#ffb27c', far:'#6c4a6c', midC:'#3b2c4c', near:'#171628', rays:1, shaft:.2, rough:1.2 }),   // open water
    now(6),
    now(6, { dim:.82, top:'#2f7fcf', mid:'#8fcdf0', hor:'#e9f8f0', sun:[.2,-.4,.85], moon:[-.8,-.4,0], sunC:'#fff4c8', cloudA:'#ffffff', cloudB:'#a7c4dc', cloud:.56, stars:0, fog:'#d8f2dc', far:'#8fc39a', midC:'#5ea35c', near:'#1c4a22', haze:[.5,.24,.02], rays:.6, shaft:.1, mist:.3, bow:1 }),   // spring, after rain
    now(6, { dim:1, top:'#0b0a2c', mid:'#4a2f86', hor:'#f58fae', sun:[-.5,.14,.4], moon:[-.42,-.27,1.1], sunC:'#ff9fb4', cloudA:'#d59ae8', cloudB:'#241c52', cloud:.5, stars:.9, aur:.35, hz:.12, fog:'#8f78c4', far:'#4a3f84', midC:'#241f4a', near:'#090818', haze:[.45,.25,.03], rim:.5, rays:.4, shaft:0, mist:.6 }),   // long ago
    now(6, { dim:.84, top:'#4f86bc', mid:'#f0c4a0', hor:'#ffe6b4', sun:[-.5,-.1,.9], moon:[-.8,-.4,0], sunC:'#ffe0a0', cloudA:'#fff0dc', cloudB:'#b89aa4', cloud:.5, stars:0, hz:.16, fog:'#ffdcb0', far:'#b8968c', midC:'#7a5a5c', near:'#2a1d24', rays:.7, shaft:.14, mist:.4 }),   // Tudor market
    now(6, { dim:1, top:'#0a0c2e', mid:'#2c2f6e', hor:'#b0608a', sun:[-.5,.2,.15], moon:[-.5,-.3,1.15], sunC:'#ff9fb4', cloudA:'#8f8cd0', cloudB:'#15163c', cloud:.42, stars:1, hz:.16, fog:'#5d5a9a', far:'#3b3a72', midC:'#1f1f48', near:'#090a1c', rays:.4, shaft:0, mist:.4 }),   // lantern night
    now(6, { dim:.82, top:'#3f8ccb', mid:'#a9d6e6', hor:'#fff0bc', sun:[-.42,-.24,1], moon:[-.8,-.4,0], sunC:'#fff0b0', cloudA:'#ffffff', cloudB:'#a9bfd4', cloud:.52, stars:0, hz:.15, fog:'#fbe9b0', far:'#a8b07a', midC:'#7f8a48', near:'#4a3312', rays:.7, shaft:.12, mist:.28 }),   // harvest
    now(6, { dim:.92, top:'#33507e', mid:'#93aedb', hor:'#ffe0dc', sun:[-.5,.06,.45], moon:[-.8,-.4,0], sunC:'#ffd8c0', cloudA:'#f0f4ff', cloudB:'#6d82b0', cloud:.72, stars:0, hz:.15, fog:'#dbe6fb', far:'#a3b5dc', midC:'#6f84b4', near:'#2d3d66', rays:.3, shaft:0, mist:.5 }),   // the mill in snow
    now(6, { dim:.88, top:'#3a3a80', mid:'#e8795a', hor:'#ffd070', sun:[-.4,.04,1.2], moon:[.6,-.4,.1], sunC:'#ffb850', cloudA:'#ffae7c', cloudB:'#70406e', cloud:.6, stars:.06, hz:.15, fog:'#ffb060', far:'#a0605c', midC:'#643848', near:'#24121a', rays:1.1, shaft:.24, rim:.95, mist:.45 }),   // bringing it in
    now(6, { dim:.82, top:'#4a94cc', mid:'#b4dcea', hor:'#fff3d4', sun:[-.5,-.3,.95], moon:[-.8,-.4,0], sunC:'#fff2c4', cloudA:'#ffffff', cloudB:'#9fb9cf', cloud:.6, stars:0, hz:.17, fog:'#f0f0d4', far:'#a8b8a4', midC:'#76865c', near:'#263518', rays:.6, shaft:.18, mist:.3 }),   // raising the church
    now(6, { dim:.98, top:'#1a1648', mid:'#7a3f86', hor:'#ff9a72', sun:[-.55,.1,.6], moon:[.5,-.36,.5], sunC:'#ff9a66', cloudA:'#ff9c98', cloudB:'#3a2862', cloud:.6, stars:.5, hz:.17, fog:'#b87098', far:'#6a4a7e', midC:'#3a2a56', near:'#110e24', rays:.6, shaft:.08, rim:.7, mist:.45 }),   // the church at dusk
    now(6, { dim:.8, top:'#2a86d8', mid:'#98d2f4', hor:'#f4fbe4', sun:[-.46,-.32,.9], moon:[-.8,-.4,0], sunC:'#fff6cc', cloudA:'#ffffff', cloudB:'#9fc0dc', cloud:.5, stars:0, hz:.16, fog:'#e0f4d0', far:'#8fbf9c', midC:'#5a9a58', near:'#1c4420', rays:.6, shaft:.12, mist:.24 }),   // the tournament
    now(6, { dim:1, top:'#0d1238', mid:'#443a80', hor:'#f08a5c', sun:[-.6,.14,.4], moon:[-.44,-.32,.8], sunC:'#ff9458', cloudA:'#a07cc0', cloudB:'#1b1a48', cloud:.5, stars:.85, hz:.16, fog:'#9a5c78', far:'#4c3f78', midC:'#28264e', near:'#0b0d1a', rays:.5, shaft:0, mist:.5 }),   // torchlight
    now(4, { dim:.86, top:'#6f8fb4', mid:'#e8c8b0', hor:'#ffe8c0', sun:[-.5,-.03,.8], moon:[-.36,-.5,0], sunC:'#ffdca0', cloudA:'#fff0e0', cloudB:'#b09aa4', cloud:.5, stars:0, fog:'#ffe4c4', far:'#b49a90', midC:'#a8744a', near:'#3a2418', rays:.7, shaft:.12, mist:.75, rough:.55 }),   // the abbey in autumn
    now(4, { dim:1.04, top:'#050a26', mid:'#1a2c66', hor:'#6f86c4', sun:[-.7,.27,0], moon:[-.4,-.3,1.3], cloudA:'#8898d0', cloudB:'#0e1638', cloud:.34, stars:1, fog:'#6478b4', far:'#2a3a70', midC:'#16224a', near:'#060a1c', rays:.4, mist:.6, rough:.5 }),   // the abbey by moonlight
    now(6, { dim:.82, top:'#3c8fc8', mid:'#a4d8e4', hor:'#f6f6cc', sun:[-.5,-.22,.9], moon:[-.8,-.4,0], sunC:'#fff2b8', cloudA:'#ffffff', cloudB:'#98b8c8', cloud:.62, stars:0, hz:.16, fog:'#e4f0c4', far:'#88b094', midC:'#4e8250', near:'#163018', rays:.7, shaft:.16, mist:.32 }),   // the keep
    now(6, { dim:.94, top:'#2a1a48', mid:'#c04a50', hor:'#ffb058', sun:[-.42,.05,1.2], moon:[.6,-.4,.1], sunC:'#ff9a48', cloudA:'#ff8a68', cloudB:'#5a2850', cloud:.7, stars:.15, hz:.16, fog:'#e87a58', far:'#84404e', midC:'#4a2438', near:'#180c14', rays:1, shaft:.2, rim:1, mist:.4 }),   // the keep at sunset
    now(6, { dim:.96, top:'#1c2c5c', mid:'#6f88c4', hor:'#f4d4e0', sun:[-.5,.1,.3], moon:[.55,-.34,.6], sunC:'#ffd0cc', cloudA:'#dfe6ff', cloudB:'#48598f', cloud:.76, stars:.3, hz:.16, fog:'#c8d6f4', far:'#8a9cd0', midC:'#5a6ca4', near:'#202e54', rays:.3, shaft:0, mist:.5 }),   // the keep in winter
    now(5, { dim:.86, top:'#4a8cc4', mid:'#b8dce4', hor:'#ffe8bc', sun:[-.5,-.12,.9], moon:[-.44,-.6,0], sunC:'#ffe6a8', cloudA:'#ffffff', cloudB:'#a0b4cc', cloud:.56, stars:0, aur:0, fog:'#ffeccc', far:'#a4b8b4', midC:'#6c8894', near:'#12344a', rays:.7, shaft:.1, rough:1.2 }),   // the fleet
    now(5, { dim:1.05, top:'#040620', mid:'#141c5a', hor:'#5a4a94', sun:[-.9,.5,0], moon:[-.44,-.6,0], cloudA:'#6c74bc', cloudB:'#0a0e30', cloud:.3, stars:1, aur:.12, fog:'#4a4a8c', far:'#1c2250', midC:'#0e1438', near:'#040618', rays:.3 }),   // the comet of 1066
    now(5, { dim:.86, top:'#3a88c0', mid:'#a4d4de', hor:'#f4f4dc', sun:[-.5,-.26,.8], moon:[-.44,-.6,0], sunC:'#fff4cc', cloudA:'#ffffff', cloudB:'#90aec4', cloud:.6, stars:0, aur:0, fog:'#d8ecec', far:'#7ea0b4', midC:'#3f6272', near:'#0c2c40', rays:.6, shaft:.08, rough:1.15 }),   // the dragon ship
    now(5, { dim:1.05, top:'#02100f', mid:'#06303c', hor:'#2a8a7c', cloud:.16, aur:1.5, moon:[-.6,-.6,0], fog:'#1f5a5c', far:'#0e3038', midC:'#071c24', near:'#020c12' }),   // northern lights
    now(5, { dim:.9, top:'#8a86b4', mid:'#f0b4a4', hor:'#ffdcc0', sun:[-.46,-.02,.6], moon:[-.44,-.6,0], sunC:'#ffd0a4', cloudA:'#ffe8dc', cloudB:'#b094b0', cloud:.66, stars:0, aur:0, fog:'#ffd8c4', far:'#c49cac', midC:'#8c6c8c', near:'#3a3454', rays:.5, shaft:.05, mist:1, rough:.5, haze:[.72,.5,.06] }),   // into the mist
    now(6, { dim:1.04, top:'#04081f', mid:'#122a56', hor:'#3f5f8c', sun:[-.5,.3,0], moon:[-.5,-.34,.8], cloudA:'#6c84b8', cloudB:'#0a1230', cloud:.36, stars:1, aur:.35, hz:.15, fog:'#34507e', far:'#1e3258', midC:'#0e1a34', near:'#04070f', rays:.5, shaft:0, mist:.5 }),   // the hall by firelight
    now(6, { dim:.84, top:'#5c94bc', mid:'#cfe0cc', hor:'#fff0c0', sun:[-.5,-.12,.9], moon:[-.8,-.4,0], sunC:'#ffecb0', cloudA:'#fffaf0', cloudB:'#a4b4b4', cloud:.46, stars:0, hz:.15, fog:'#f0eccc', far:'#a0b49c', midC:'#52704e', near:'#16281a', rays:.8, shaft:.24, mist:.7 }),   // morning at the hall
    now(4, { dim:.84, top:'#3a86bc', mid:'#a8dae2', hor:'#f8f6d0', sun:[-.5,-.2,.9], moon:[-.36,-.5,0], sunC:'#fff2bc', cloudA:'#ffffff', cloudB:'#94b4c8', cloud:.58, stars:0, fog:'#dcf0e4', far:'#8ab0b0', midC:'#4d7480', near:'#14323a', rays:.7, shaft:.14, mist:.35, rough:1.1 }),   // the island
    now(4, { dim:1.05, top:'#030a22', mid:'#123060', hor:'#4f8aa4', sun:[-.7,.27,0], moon:[.46,-.34,1.2], cloudA:'#7c94cc', cloudB:'#0a1634', cloud:.3, stars:1, aur:.5, fog:'#3e6a94', far:'#1c3a60', midC:'#10223e', near:'#040a18', rays:.4, mist:.45, rough:.8 }),   // the island by night
    now(4, { dim:.9, top:'#4a4a94', mid:'#ec8f8a', hor:'#ffdc9c', sun:[-.46,-.0,1.2], moon:[-.36,-.5,0], sunC:'#ffcc88', cloudA:'#ffc4a8', cloudB:'#7a5488', cloud:.56, stars:.08, fog:'#ffc4a4', far:'#a4708c', midC:'#5e4468', near:'#241a34', rays:1, shaft:.22, mist:.7, rough:.7 }),   // the island at dawn
    now(6, { dim:.82, top:'#3f90d0', mid:'#b4dcec', hor:'#fff2cc', sun:[-.5,-.28,.95], moon:[-.8,-.4,0], sunC:'#fff2c0', cloudA:'#ffffff', cloudB:'#a0bcd2', cloud:.54, stars:0, hz:.16, fog:'#f2f0cc', far:'#a4bc9c', midC:'#6c8c50', near:'#223a18', rays:.6, shaft:.16, mist:.3 }),   // the palace
    now(6, { dim:.98, top:'#1c1648', mid:'#94407a', hor:'#ffa264', sun:[-.52,.07,.9], moon:[.5,-.36,.4], sunC:'#ff9c5c', cloudA:'#ff9a88', cloudB:'#40285e', cloud:.58, stars:.45, hz:.16, fog:'#cc7488', far:'#744270', midC:'#40264c', near:'#130d20', rays:.8, shaft:.12, rim:.9, mist:.45 }),   // the palace at dusk
    now(6, { dim:.94, top:'#26407c', mid:'#86a2d6', hor:'#fbdcd8', sun:[-.5,.07,.4], moon:[-.8,-.4,0], sunC:'#ffd8c4', cloudA:'#ecf2ff', cloudB:'#5e76a8', cloud:.72, stars:.05, hz:.16, fog:'#d4e0f8', far:'#98acd8', midC:'#667cae', near:'#283860', rays:.3, shaft:0, mist:.5 }),   // the palace in snow
    now(6, { dim:.86, top:'#3c6cac', mid:'#f0b088', hor:'#ffe09a', sun:[-.44,-.04,1.15], moon:[-.8,-.4,0], sunC:'#ffd284', cloudA:'#ffdcb8', cloudB:'#94708c', cloud:.44, stars:0, hz:.16, fog:'#ffd49c', far:'#b88a80', midC:'#8a6448', near:'#30201a', rays:1, shaft:.24, rim:.95, mist:.45 }),   // the ruins
    now(6, { dim:.82, top:'#3488d4', mid:'#a0d8f2', hor:'#f6fae0', sun:[-.48,-.3,.95], moon:[-.8,-.4,0], sunC:'#fff6c8', cloudA:'#ffffff', cloudB:'#a0c2dc', cloud:.56, stars:0, hz:.16, fog:'#e6f4d4', far:'#98c0a0', midC:'#66a054', near:'#1e4820', rays:.6, shaft:.12, mist:.24 }),   // the ruins in spring
    now(6, { dim:1.04, top:'#04071e', mid:'#1c2458', hor:'#7a5c94', sun:[-.5,.3,0], moon:[.44,-.33,1.2], cloudA:'#8488c8', cloudB:'#0e1030', cloud:.32, stars:1, aur:.1, hz:.16, fog:'#54508c', far:'#2e2e66', midC:'#1a1a42', near:'#070818', rays:.4, shaft:0, mist:.5 }),   // the ruins by night
    now(6, { dim:1.05, top:'#020416', mid:'#0e1a4c', hor:'#4a5aa0', sun:[-.5,.3,0], moon:[-.42,-.3,1.2], cloudA:'#7484c4', cloudB:'#080c28', cloud:.26, stars:1, aur:.15, hz:.17, fog:'#3e4c8c', far:'#22306a', midC:'#121c46', near:'#050818', rays:.4, shaft:0, mist:.6 }),   // the first stones
    now(6, { dim:.9, top:'#34509a', mid:'#f2948c', hor:'#fff0a8', sun:[-.36,.02,1.4], moon:[-.8,-.4,0], sunC:'#ffe08c', cloudA:'#ffd0b8', cloudB:'#8a5c94', cloud:.5, stars:.1, hz:.17, fog:'#ffd49c', far:'#c08890', midC:'#84586c', near:'#30202c', rays:1.4, shaft:.34, rim:1, mist:.7 }),   // first light
    // the legendary generations, from the barrows of Wessex back to the garden
    now(6, { dim:.82, top:'#4488c4', mid:'#a8d4de', hor:'#f6f2cc', sun:[-.5,-.24,.9], moon:[-.8,-.4,0], sunC:'#fff2bc', cloudA:'#ffffff', cloudB:'#9cb8c8', cloud:.6, stars:0, hz:.16, fog:'#e8f0c8', far:'#8fb094', midC:'#5a8450', near:'#1a3018', rays:.7, shaft:.14, mist:.35 }),   // the barrows
    now(6, { dim:.92, top:'#2c2458', mid:'#c8564e', hor:'#ffb860', sun:[-.44,.04,1.25], moon:[.6,-.4,.1], sunC:'#ffa450', cloudA:'#ff9870', cloudB:'#5e2c54', cloud:.62, stars:.12, hz:.16, fog:'#f08a5c', far:'#8c4a54', midC:'#50283c', near:'#1c0e18', rays:1.1, shaft:.22, rim:1, mist:.4 }),   // the barrows at sunset
    now(6, { dim:1.04, top:'#040822', mid:'#16285c', hor:'#6f6a9c', moon:[-.46,-.32,1.25], cloudA:'#8090c8', cloudB:'#0c1434', cloud:.34, aur:.08, hz:.16, fog:'#4a5a90', far:'#26386c', midC:'#141f46', near:'#060a1a', mist:.55, stars:1, sun:[-.5,.3,0], shaft:0, rays:.4 }),   // fires on the barrows
    now(4, { dim:1.02, top:'#1a2a34', mid:'#4a626c', hor:'#a8b8b0', sun:[-.7,.27,0], moon:[-.36,-.5,0], cloudA:'#b0c0c0', cloudB:'#22323a', cloud:.98, stars:0, fog:'#8a9ea0', far:'#4a6068', midC:'#30444a', near:'#101c20', rough:2, flash:.6, mist:.55 }),   // the landing in a gale
    now(4, { dim:.84, top:'#3a86c4', mid:'#a4d8e8', hor:'#fff4d4', sun:[-.6,-.24,.7], moon:[-.36,-.5,0], sunC:'#fff2c0', cloudA:'#ffffff', cloudB:'#9cbcd2', cloud:.56, stars:0, fog:'#e4f0e8', far:'#c0d0cc', midC:'#e0e4dc', near:'#1c3a30', rays:.7, shaft:.14, mist:.3, rough:1.1 }),   // the landing
    now(4, { dim:.92, top:'#3a3680', mid:'#e47a68', hor:'#ffcc84', sun:[-.48,.015,1.25], moon:[-.36,-.5,0], sunC:'#ffbc70', cloudA:'#ffb494', cloudB:'#704a7c', cloud:.58, stars:.1, fog:'#ffb48c', far:'#a8687c', midC:'#c08a84', near:'#241628', rays:1, shaft:.2, mist:.5, rough:.8 }),   // the first evening ashore
    now(0, { dim:.84, top:'#2c5a4c', mid:'#a4c89c', hor:'#fdf6c8', sun:[-.5,-.4,.8], fog:'#cfdfa8', far:'#8fb48c', midC:'#3f6c4a', near:'#0c2418', shaft:.8, rays:1.3, mist:.6, haze:[.66,.2,.02], blur:[1.6,.7,1] }),   // the carved stones
    now(0, { dim:.88, top:'#5a3020', mid:'#d08a3c', hor:'#ffe49a', sun:[-.5,-.4,.95], sunC:'#ffdc94', fog:'#eec070', far:'#b87a3c', midC:'#5c3420', near:'#1c0e0c', shaft:.9, rays:1.5, mist:.45, haze:[.6,.2,.02], blur:[1.6,.7,1] }),   // the stones in autumn
    now(0, { dim:1.02, top:'#030a1c', mid:'#0e3050', hor:'#3f8a9c', sun:[-.55,-.46,0], moon:[-.5,-.4,1.1], sunC:'#a9e8ff', fog:'#2f6f84', far:'#1a4460', midC:'#0a1e34', near:'#030812', stars:.6, rays:.7, shaft:0, beam:.35, mist:.6, haze:[.6,.18,.02], blur:[1.6,.7,1] }),   // the stones by night
    now(6, { dim:.92, top:'#2a467c', mid:'#88a6dc', hor:'#ffdcd8', sun:[-.5,.05,.5], moon:[-.8,-.4,0], sunC:'#ffd4c4', cloudA:'#f0f4ff', cloudB:'#6078b0', cloud:.74, stars:0, hz:.16, fog:'#d8e4fa', far:'#a0b4e0', midC:'#5c74ac', near:'#22305a', rays:.3, shaft:0, mist:.5 }),   // the crag in snow
    now(6, { dim:1.06, top:'#02041a', mid:'#141c54', hor:'#5a5ca8', moon:[.02,-.2,1.5], cloudA:'#8c94dc', cloudB:'#0a0e30', cloud:.4, hz:.16, fog:'#4c5096', far:'#262c68', midC:'#12163e', near:'#040616', mist:.6, rim:.5, stars:1, sun:[-.5,.3,0], shaft:0, rays:.4 }),   // the crag by moonlight
    now(6, { dim:.86, top:'#4a78b0', mid:'#f4c088', hor:'#fff0b0', sun:[-.5,-.06,1.2], moon:[-.8,-.4,0], sunC:'#ffe49c', cloudA:'#fff0d8', cloudB:'#b0909c', cloud:.46, stars:0, hz:.17, fog:'#ffe4a4', far:'#b8a078', midC:'#6c6440', near:'#221c14', rays:1.2, shaft:.3, rim:.9, mist:.6 }),   // the world tree
    now(6, { dim:1.04, top:'#02061c', mid:'#0e2c60', hor:'#3a8aa8', moon:[-.5,-.36,.7], cloudA:'#7aa0d8', cloudB:'#081230', cloud:.24, aur:.7, hz:.17, fog:'#2f6a94', far:'#1a4068', midC:'#0c1f3e', near:'#030814', mist:.65, stars:1, sun:[-.5,.3,0], shaft:0, rays:.4 }),   // the world tree by night
    now(6, { dim:1.04, top:'#0a0424', mid:'#30207a', hor:'#8a5cc0', moon:[-.52,-.34,.9], cloudA:'#a48ce0', cloudB:'#140c38', cloud:.34, aur:.25, hz:.17, fog:'#6450a4', far:'#3a2c78', midC:'#1c1646', near:'#080618', mist:.7, stars:1, sun:[-.5,.3,0], shaft:0, rays:.4 }),   // the wanderer
    now(6, { dim:.84, top:'#2f86d8', mid:'#a4dcf6', hor:'#fff6d0', sun:[-.5,-.3,1.1], moon:[-.8,-.4,0], sunC:'#fff4b8', cloudA:'#ffffff', cloudB:'#b4cce4', cloud:.6, stars:0, hz:.2, fog:'#fff4dc', far:'#f0f0f6', midC:'#d8e0f0', near:'#a8bcdc', rays:.9, shaft:.24, mist:.7, haze:[.5,.3,.1] }),   // the shining hall
    now(6, { dim:.92, top:'#4a2c80', mid:'#f07c70', hor:'#ffd07c', sun:[-.48,.03,1.3], moon:[-.8,-.4,0], sunC:'#ffb868', cloudA:'#ffb898', cloudB:'#844a80', cloud:.6, stars:.15, hz:.2, fog:'#ffb488', far:'#e89a90', midC:'#b06a88', near:'#5c3464', rays:1.1, shaft:.26, rim:.9, mist:.6, haze:[.5,.3,.1] }),   // the shining hall at dusk
    now(6, { dim:1.04, top:'#04041e', mid:'#1c1c66', hor:'#6c64b8', moon:[-.5,-.34,1], cloudA:'#9c9ce8', cloudB:'#0e0e38', cloud:.2, aur:.4, hz:.2, fog:'#5a5aa8', far:'#5058a0', midC:'#343a7c', near:'#14163c', mist:.6, stars:1, sun:[-.5,.3,0], shaft:0, rays:.4 }),   // the shining hall by starlight
    now(6, { dim:.86, top:'#2c78c0', mid:'#a0dcf0', hor:'#f4fcff', sun:[-.5,-.24,.9], moon:[-.8,-.4,0], sunC:'#fffbe4', cloudA:'#ffffff', cloudB:'#a4c8e0', cloud:.5, stars:0, hz:.17, fog:'#e4f6fc', far:'#a8d0e8', midC:'#6ea4cc', near:'#1c4a78', rays:.7, shaft:.12, mist:.5 }),   // the ice
    now(6, { dim:.9, top:'#3c3488', mid:'#d87ca8', hor:'#ffd4b0', sun:[-.46,.03,1.1], moon:[-.8,-.4,0], sunC:'#ffc4a0', cloudA:'#ffc8cc', cloudB:'#6c4c98', cloud:.56, stars:.15, hz:.17, fog:'#f4b8c4', far:'#b484b8', midC:'#785c9c', near:'#2c2454', rays:.9, shaft:.16, rim:.9, mist:.5 }),   // the ice at sunset
    now(6, { dim:1.05, top:'#011014', mid:'#053c48', hor:'#2ea890', moon:[-.6,-.6,0], cloudA:'#6cc4c0', cloudB:'#04181e', cloud:.14, aur:1.5, hz:.17, fog:'#2a7c7c', far:'#124a54', midC:'#0a2a38', near:'#020c14', mist:.5, stars:1, sun:[-.5,.3,0], shaft:0, rays:.4 }),   // the ice by night
    now(6, { dim:.82, top:'#2f88d0', mid:'#9cd8ee', hor:'#fff4bc', sun:[-.44,-.26,1.1], moon:[-.8,-.4,0], sunC:'#fff0a8', cloudA:'#ffffff', cloudB:'#a8c4d8', cloud:.48, stars:0, hz:.16, fog:'#fff0b4', far:'#c4b878', midC:'#a08c44', near:'#543a12', rays:.8, shaft:.14, mist:.28 }),   // the barley
    now(6, { dim:1, top:'#0a0e34', mid:'#363c80', hor:'#e0a07c', sun:[-.5,.2,.15], moon:[-.4,-.16,1.5], sunC:'#ffb084', cloudA:'#a4a0dc', cloudB:'#181c48', cloud:.34, stars:.9, hz:.16, fog:'#8a80ac', far:'#4c5090', midC:'#2c3264', near:'#0e1228', rays:.5, shaft:0, mist:.5 }),   // harvest moon
    now(5, { dim:.9, top:'#34408c', mid:'#ec8468', hor:'#ffdc90', sun:[-.46,.03,1.3], moon:[-.44,-.6,0], sunC:'#ffcc7c', cloudA:'#ffc09c', cloudB:'#7c5088', cloud:.56, stars:.06, aur:0, fog:'#ffbc8c', far:'#a06a80', midC:'#5c3e5c', near:'#1c1830', rays:1.1, shaft:.18, mist:.4 }),   // the last voyage
    now(5, { dim:1.02, top:'#05040f', mid:'#241030', hor:'#a83c28', sun:[.3,.1,.35], moon:[-.44,-.6,0], sunC:'#ff8038', cloudA:'#c06048', cloudB:'#12081a', cloud:.42, stars:.8, aur:0, fog:'#7a3030', far:'#3c1c34', midC:'#1c0e20', near:'#08040c', rays:.5, shaft:0, mist:.5 }),   // the burning ship
    now(6, { dim:.86, top:'#5c7898', mid:'#c4ccc0', hor:'#fff0c8', sun:[-.5,-.1,.8], moon:[-.8,-.4,0], sunC:'#ffecc0', cloudA:'#f8f4ec', cloudB:'#8c98a4', cloud:.72, stars:0, hz:.16, fog:'#e4e0cc', far:'#a09ca4', midC:'#686470', near:'#201c28', rays:.6, shaft:.14, mist:.6 }),   // the hoard
    now(6, { dim:.96, top:'#1c0a20', mid:'#8c2824', hor:'#ff9040', sun:[-.46,.06,1.1], moon:[-.8,-.4,0], sunC:'#ff7c30', cloudA:'#e85c3c', cloudB:'#2c1024', cloud:.8, stars:.1, hz:.16, fog:'#d05030', far:'#702c34', midC:'#401828', near:'#12060e', rays:1, shaft:.18, rim:1, mist:.5 }),   // the dragon wakes
    now(6, { dim:1.04, top:'#02081c', mid:'#103058', hor:'#3c7ca0', moon:[-.5,-.36,1.1], cloudA:'#7ca4d0', cloudB:'#081430', cloud:.4, aur:.15, hz:.16, fog:'#3a6a94', far:'#1e4068', midC:'#0e2040', near:'#040916', mist:.6, stars:1, sun:[-.5,.3,0], shaft:0, rays:.4 }),   // the hoard by night
    now(6, { dim:.8, top:'#2a80d4', mid:'#94d4f4', hor:'#f8ffe4', sun:[.24,-.4,.85], moon:[-.8,-.4,0], sunC:'#fff8cc', cloudA:'#ffffff', cloudB:'#a4c8e4', cloud:.5, stars:0, hz:.17, fog:'#e4f8e0', far:'#94c4b4', midC:'#5ca464', near:'#184824', rays:.6, shaft:.1, mist:.35, bow:1.3 }),   // the mountain, after the rain
    now(5, { dim:.86, top:'#4a94cc', mid:'#c0e4ec', hor:'#fff4cc', sun:[-.5,-.16,1.1], moon:[-.44,-.6,0], sunC:'#ffeeb0', cloudA:'#ffffff', cloudB:'#a8c0d4', cloud:.6, stars:0, aur:0, fog:'#fff4d4', far:'#a4c0c4', midC:'#74949c', near:'#143c50', rays:1, shaft:.24, rough:.7, mist:.4, bow:.5 }),   // the dove
    now(5, { dim:1.12, top:'#060c14', mid:'#1c2e3a', hor:'#4c646c', sun:[-.9,.5,0], moon:[-.44,-.6,0], cloudA:'#6c848c', cloudB:'#0a141a', cloud:1.06, stars:0, aur:0, fog:'#44585f', far:'#1e2e36', midC:'#101c22', near:'#04090c', rays:.2, rough:2.4, flash:1.1, mist:.6 }),   // the flood
    now(6, { dim:.88, top:'#3c4a90', mid:'#f0905c', hor:'#ffdc88', sun:[-.44,.02,1.25], moon:[-.8,-.4,0], sunC:'#ffc874', cloudA:'#ffc498', cloudB:'#805478', cloud:.36, stars:.06, hz:.16, fog:'#ffc07c', far:'#c07c5c', midC:'#8c4c3c', near:'#2c1418', rays:1, shaft:.18, rim:.95, mist:.4 }),   // the tents
    now(6, { dim:1.05, top:'#02031a', mid:'#10185a', hor:'#4c4ea0', moon:[-.55,-.36,.45], cloudA:'#7c80d0', cloudB:'#080a2c', cloud:.12, hz:.16, fog:'#40448c', far:'#2a2e70', midC:'#181a48', near:'#06061a', mist:.35, stars:1, sun:[-.5,.3,0], shaft:0, rays:.4 }),   // the tents under the stars
    now(6, { dim:.86, top:'#6c94cc', mid:'#f8c8b0', hor:'#fff0c4', sun:[-.48,-.02,1.15], moon:[.6,-.42,.15], sunC:'#ffe4b0', cloudA:'#fff0e4', cloudB:'#c49cac', cloud:.4, stars:.05, hz:.16, fog:'#ffe4c4', far:'#d4a898', midC:'#a4746c', near:'#40242c', rays:1, shaft:.2, mist:.55 }),   // the tents at daybreak
    now(6, { dim:.82, top:'#2c88d4', mid:'#a0dcf0', hor:'#fff4c4', sun:[-.46,-.3,1.05], moon:[-.8,-.4,0], sunC:'#fff2b0', cloudA:'#ffffff', cloudB:'#a8c8dc', cloud:.36, stars:0, hz:.16, fog:'#fff0c4', far:'#d0b88c', midC:'#a88c5c', near:'#2c3c1c', rays:.7, shaft:.12, mist:.3 }),   // the first cities
    now(6, { dim:.92, top:'#34246c', mid:'#dc6858', hor:'#ffc068', sun:[-.46,.04,1.3], moon:[.6,-.4,.12], sunC:'#ffac54', cloudA:'#ffa47c', cloudB:'#683468', cloud:.46, stars:.15, hz:.16, fog:'#f89c68', far:'#a4585c', midC:'#683444', near:'#200e1c', rays:1.1, shaft:.2, rim:1, mist:.4 }),   // the city at dusk
    now(6, { dim:1.04, top:'#030524', mid:'#1a246c', hor:'#6c64b4', moon:[-.48,-.34,1.2], cloudA:'#8c90dc', cloudB:'#0c0e38', cloud:.22, hz:.16, fog:'#5454a0', far:'#343a80', midC:'#1c2050', near:'#080a20', mist:.4, stars:1, sun:[-.5,.3,0], shaft:0, rays:.4 }),   // the city by night
    now(6, { dim:.92, top:'#3c2c68', mid:'#cc6c74', hor:'#ffd49c', sun:[0,.02,1.1], moon:[-.8,-.4,0], sunC:'#ffdc9c', cloudA:'#ffb8a4', cloudB:'#643c6c', cloud:.6, stars:.1, hz:.16, fog:'#f0a894', far:'#9c6074', midC:'#5c3850', near:'#1c0e1c', rays:1.2, shaft:.2, mist:.5 }),   // east of the garden
    now(6, { dim:1.02, top:'#05051e', mid:'#1c2058', hor:'#7c70ac', sun:[.3,.1,.3], moon:[-.5,-.36,.8], sunC:'#ffc880', cloudA:'#8c8ccc', cloudB:'#0e0e32', cloud:.4, stars:1, hz:.16, fog:'#5c5890', far:'#30346c', midC:'#1a1c44', near:'#07071a', rays:.7, shaft:0, mist:.6 }),   // the gate by night
    now(1, { dim:.8, top:'#2f90cc', mid:'#a0e0dc', hor:'#fffac8', sun:[-.52,-.34,1], sunC:'#fff6b8', cloudA:'#ffffff', cloudB:'#a0ccd4', cloud:.44, hz:.16, fog:'#e8fac4', far:'#8ccc9c', midC:'#46985c', near:'#0c3c24', shaft:.3, rays:1, mist:.45, blur:[1,.5,1] }),   // the garden
    now(1, { dim:.88, top:'#44407c', mid:'#f0946c', hor:'#ffe08c', sun:[-.5,-.02,1.25], sunC:'#ffcc78', cloudA:'#ffc498', cloudB:'#7c5080', cloud:.5, stars:.05, hz:.16, fog:'#ffcc88', far:'#b08c68', midC:'#6c5c3c', near:'#1c1c14', shaft:.3, rays:1.2, rim:.9, mist:.5, blur:[1,.5,1] }),   // the garden at evening
    now(1, { dim:1.02, top:'#020a24', mid:'#0c3c68', hor:'#3ca4a8', sun:[-.52,-.27,0], moon:[-.5,-.36,1.2], sunC:'#a0f0ff', cloudA:'#7cb8dc', cloudB:'#081c38', cloud:.26, stars:1, aur:.25, hz:.16, fog:'#348890', far:'#1c5c70', midC:'#0c3044', near:'#031018', shaft:0, rays:.6, rim:.3, mist:.6, blur:[1,.5,1] }),   // the garden by night
    now(1, { dim:.84, top:'#6cb0dc', mid:'#fce4c0', hor:'#fffce0', sun:[-.3,-.08,1.6], sunC:'#fff4c0', cloudA:'#ffffff', cloudB:'#d8c4c8', cloud:.44, hz:.16, fog:'#fff8d8', far:'#b8d4a8', midC:'#74a868', near:'#1c4424', shaft:.5, rays:1.6, rim:.9, mist:.75, blur:[1,.5,1] }),   // the first morning
    now(5, { dim:1.05, top:'#03030f', mid:'#17123c', hor:'#a8605c', sun:[.3,.1,0], moon:[-.8,-.6,0], sunC:'#ffdc9c', cloudA:'#6a5490', cloudB:'#08071c', cloud:.5, stars:.9, aur:0, hz:.17, water:1, fog:'#5c3c60', far:'#241c44', midC:'#14102c', near:'#04040e', rays:.5, shaft:0, rim:.3, mist:.5 })    // the first light
  ].map(l => { l = { beam: 0, ...l }; for (const k in l) if (typeof l[k] === 'string') l[k] = hex(l[k]); return l; });
  const blend = (a, b, t) => { const o = {}; for (const k in a) o[k] = typeof a[k] === 'number' ? mix(a[k], b[k], t) : a[k].map((v, i) => mix(v, b[k][i], t)); return o; };

  // ---- shaders ----
  const HEAD = `#version 300 es
precision highp float; uniform vec2 uRes; uniform float uT, uShift; uniform sampler2D uN; out vec4 o;
float n1(vec2 p){ return texture(uN, p/64.).r; }
float fbm(vec2 p){ float a=0., s=.5; for(int i=0;i<5;i++){ a+=s*n1(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; s*=.5; } return a; }
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
`;
  const VERT = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }`;
  const SKY = HEAD + `uniform vec3 uTop,uMid,uHor,uSunC,uCA,uCB; uniform vec3 uSun,uMoon; uniform float uHz,uCloud,uStars,uAur,uBow;
void main(){ vec2 p=vec2((gl_FragCoord.x-.5*uRes.x)/uRes.y-uShift, .5-gl_FragCoord.y/uRes.y);
  float h=clamp((uHz-p.y)/.62,0.,1.); vec3 c=mix(uHor,uMid,smoothstep(0.,.42,h)); c=mix(c,uTop,smoothstep(.22,1.,h));
  vec2 sv=(p-uSun.xy)*vec2(.8,1.15); float sd=length(sv), md=length(p-uMoon.xy);
  c+=uSunC*uSun.z*(exp(-sd*10.)*.36+exp(-sd*3.2)*.2); c+=vec3(.55,.68,1.)*uMoon.z*(exp(-md*13.)*.34+exp(-md*3.4)*.13);
  if(uStars>.02){ vec2 q=mat2(.82,-.57,.57,.82)*(p-vec2(.12,-.2)); float b=exp(-q.y*q.y*34.), d=fbm(q*vec2(3.2,5.)+3.), e=fbm(q*9.+20.);
    float m=b*smoothstep(.28,.78,d+.18*e)*(1.-.75*smoothstep(.46,.66,fbm(q*vec2(4.,11.)+9.))*exp(-q.y*q.y*160.));
    c+=uStars*uStars*m*mix(vec3(.2,.27,.5),vec3(.62,.44,.46),smoothstep(.4,.72,e))*.62*smoothstep(0.,.3,h); }
  if(uAur>.01) for(int i=0;i<2;i++){ float f=float(i), x=p.x*(1.25+f*.5)+f*4.7, w=fbm(vec2(x*2.2+uT*.022,uT*.017+f*9.)), y=p.y+.1+.1*f-(w-.5)*.5;
    float ray=.45+.55*n1(vec2(x*26.+w*30.,uT*.22+f*5.)), up=smoothstep(.03,-.015,y)*exp(y*(7.5+3.*f));
    c+=uAur*up*ray*smoothstep(.34,.62,w)*mix(vec3(.12,.95,.62),vec3(.5,.24,.95),clamp(-y*4.6,0.,1.))*.5; }
  if(uCloud>.02){ float d=max(uHz-p.y,0.)+.13; vec2 q=vec2(p.x/d,1.25/d)*.92+vec2(uT*.011,uT*.004); float wv=fbm(q*.6+3.); vec2 r=q+wv*1.5; float n=fbm(r);
    float dn=smoothstep(.78-uCloud*.52,1.06-uCloud*.42,n+.12*wv); vec2 tl=normalize(uSun.xy*step(.05,uSun.z)+uMoon.xy*step(uSun.z,.05)-p+1e-4); float l=clamp((n-fbm(r+tl*vec2(.34,-.34)))*3.4+.42,0.,1.);
    float near=exp(-sd*2.6)*uSun.z+exp(-md*4.)*uMoon.z*.5; vec3 cc=mix(uCB,uCA,l*.8+near*.3)+(uSunC*uSun.z+vec3(.5,.62,.9)*uMoon.z*.6)*dn*(1.-dn)*3.2*exp(-min(sd,md)*3.4);
    c=mix(c,cc,dn*.86*smoothstep(0.,.16,uHz-p.y+.03)); }
  if(uBow>.01){ float d=length((p-vec2(-.04,.42))*vec2(.92,1.))-.6, t=clamp(d/.075+.5,0.,1.); vec3 bc=clamp(abs(fract(vec3(1.,.667,.333)+(1.-t)*.78)*6.-3.)-1.,0.,1.); c=mix(c,bc*.75+.3,uBow*.5*smoothstep(0.,.2,t)*smoothstep(1.,.8,t)*smoothstep(.1,-.12,p.y)); }
  o=vec4(c*.5+(h1(gl_FragCoord.xy+fract(uT))-.5)/255.,1.); }`;                 // stored at half strength, so highlights survive
  // soft(): one look at a blurrier copy says whether an edge is near; only then are the six samples worth it
  const MAIN = HEAD + `uniform sampler2D uSky,uM0,uM1,uH0,uH1; uniform vec3 uSunC,uFog,uFar,uMidC,uNear,uHaze,uBlur; uniform vec3 uSun,uMoon; uniform float uHz,uWater,uStars,uRim,uMist,uX;
uniform vec4 uP0,uP1,uZ0,uZ1; uniform vec2 uA,uPar; uniform vec4 uHr0,uHr1,uHs0,uHs1; uniform vec4 uLamp; uniform vec3 uMeteor; uniform vec2 uSway; uniform float uShaft,uBeam,uRough,uTide; uniform vec3 uBolt; uniform vec4 uOx0,uOy0,uOx1,uOy1; uniform vec3 uPart;
vec3 sky(vec2 p){ return texture(uSky,vec2((p.x+uShift)*uRes.y/uRes.x+.5,.5-p.y)).rgb*2.; }
float msk(sampler2D t,vec2 q,int k,float l){ vec2 u=vec2((q.x+uX)/(2.*uX),(q.y+.62)/1.2); if(u.y<-.12) return 0.; u.y=min(abs(u.y),.995); return textureLod(t,u,l)[k]; }
float soft(sampler2D t,vec2 q,int k,float l){ if(l<.6) return msk(t,q,k,l); float g=msk(t,q,k,l+2.); if(g<.002||g>.998) return g; float r=exp2(l)*.0011; return (msk(t,q,k,l)*2.+msk(t,q+vec2(r,r*.6),k,l)+msk(t,q-vec2(r,r*.6),k,l)+msk(t,q+vec2(-r*.6,r),k,l)+msk(t,q+vec2(r*.6,-r),k,l))/6.; }
float soft3(sampler2D t,vec2 q,int k,float l){ if(l<.6) return msk(t,q,k,l); float g=msk(t,q,k,l+2.); if(g<.002||g>.998) return g; float r=exp2(l)*.0011; return (msk(t,q,k,l+.4)*2.+msk(t,q+vec2(r,r*.6),k,l+.4)+msk(t,q-vec2(r,r*.6),k,l+.4))/4.; }
vec2 lp(vec2 p,vec4 P,float s,float d,float ox,float oy){ return P.zw+(p-P.xy-vec2(ox,oy)-uPar*d)/s; }
vec4 hero(sampler2D t,vec2 q,vec4 H,vec4 S,float l){ vec2 r=(q-H.xy); float cs=cos(S.y),sn=sin(S.y); r-=vec2(0.,S.w); r=mat2(cs,-sn,sn,cs)*r; r+=vec2(0.,S.w);
  float up=clamp(.42-r.y/H.z,0.,1.); r.x+=S.x*up*up*(sin(uT*.9+q.y*5.)*.6+sin(uT*1.7+q.x*11.+q.y*7.)*.4)*H.z; r+=S.z*up*(vec2(n1(q*70.+uT*1.3),n1(q*70.-uT*1.1+30.))-.5)*H.z;
  vec2 u=r/H.z+.5; vec2 e=step(vec2(0.),u)*step(u,vec2(1.)); return textureLod(t,u,l)*e.x*e.y; }
void layers(inout vec3 c,vec2 p,sampler2D M,sampler2D Ht,vec4 P,vec4 Z,vec4 H,vec4 S,vec4 ox,vec4 oy,float a){ float off=0.;
  if(a<.004) return; vec2 L=normalize(uSun.xy*step(.1,uSun.z)+uMoon.xy*step(uSun.z,.1)-p+1e-4); float ls=max(uSun.z,uMoon.z*.5); vec3 lc=mix(vec3(.6,.72,1.),uSunC,step(.1,uSun.z)); vec3 B=uBlur+off*3.;
  for(int k=0;k<3;k++){ if(k==2){ vec2 q=lp(p,P,Z.w,.03,ox.w,oy.w); vec4 h=hero(Ht,q,H,S,off*3.); float f=off*.7; vec3 hc=mix(h.rgb,uFog*h.a,f); c=c*(1.-h.a*a)+hc*a; }
    float s=k==0?Z.x:k==1?Z.y:Z.z, d=k==0?.01:k==1?.02:.055; float part=ox.x>50.?uPart[k]:0.; float seam=part>0.?abs(p.x)-part+.07*(n1(vec2(p.y*14.,float(k)*9.+sign(p.x)*3.))-.5):1.; if(seam<0.) continue; vec2 q=lp(p-vec2(sign(p.x)*part,0.),P,s,d,ox.x>50.?0.:ox[k],oy[k]); if(k==2) q.x+=uSway.x*max(0.,.47-q.y)*sin(uT*1.1+q.x*6.);
    float m=soft(M,q,k,B[k]); if(part>0.) m*=smoothstep(0.,min(.09,part*2.),seam); if(m<.004) continue; float r=clamp(m-soft3(M,q+L*.0045*(1.+B[k]),k,B[k]),0.,1.);
    vec3 b=k==0?uFar:k==1?uMidC:uNear; float low=smoothstep(-.12,.34,q.y), ms=uMist*low*(k==2?.0:.75+.5*fbm(vec2(q.x*2.5-uT*.02,q.y*7.+float(k)*5.)));
    float gl=exp(-length((p-uSun.xy)*vec2(.8,1.1))*3.)*uSun.z; b*=.95+.1*n1(q*vec2(60.,110.)); b=mix(b,uFog,clamp(uHaze[k]*.55+ms*(k==0?.8:.55)+off*.6,0.,.94)); b+=uSunC*gl*(k==2?.05:.2); b+=lc*r*uRim*ls*(k==2?.75:.5);
    c=mix(c,b,m*a); } }
void main(){ vec2 p=vec2((gl_FragCoord.x-.5*uRes.x)/uRes.y-uShift, .5-gl_FragCoord.y/uRes.y); vec2 pp=p-uPar*.006; vec3 c=sky(pp); float px=1./uRes.y;
  if(uStars>.02&&p.y<uHz){ float amt=0.; vec3 sc=vec3(0.); for(int i=0;i<3;i++){ float g=30.+float(i)*38.; vec2 q=(pp+vec2(3.,2.))*g, id=floor(q), f=fract(q)-.5; float r=h1(id+float(i)*17.), r2=h1(id*1.7+3.); if(r>.62){ vec2 o2=(vec2(r2,h1(id+9.))-.5)*.7; float mag=pow(fract(r*37.),6.)+.1; float d=length(f-o2)/g; float tw=.72+.28*sin(uT*(1.+3.*r2)+r2*40.);
      float w=max(px*.8,.0009+.0009*mag); float s=exp(-d*d/(w*w))*mag*tw+mag*mag*.0016/(d+.004)*step(.55,mag)*max(0.,1.-length(f)*2.); sc+=s*mix(vec3(1.,.8,.62),vec3(.68,.82,1.),fract(r*91.)); } }
    float lum=dot(sky(pp),vec3(.33)); c+=sc*uStars*1.5*smoothstep(.0,.3,uHz-p.y)*clamp(1.35-lum*3.2,0.,1.); }
  if(uMeteor.z>0.){ vec2 d=normalize(vec2(-.86,.42)), r=pp-uMeteor.xy; float al=dot(r,d), ac=abs(dot(r,vec2(-d.y,d.x))); c+=vec3(.8,.9,1.)*uMeteor.z*exp(-ac*ac/(px*px*2.2))*smoothstep(-.26,0.,al)*step(al,0.); }
  float sd=length(pp-uSun.xy), sr=.052; c+=uSunC*uSun.z*smoothstep(sr,sr-.008,sd)*.95*(1.-uWater*step(uHz,p.y));
  if(uMoon.z>.02){ vec2 m=(pp-uMoon.xy)/.038; float r=length(m); if(r<1.25){ float z=sqrt(max(0.,1.-r*r)), t=fbm(m*1.7+z+4.)*.6+fbm(m*6.+2.)*.4; vec3 mc=mix(vec3(.6,.68,.84),vec3(1.,.98,.92),smoothstep(.34,.6,t))*(.7+.3*z); c=mix(c,mc*1.25,smoothstep(1.03,.95,r)*min(1.,uMoon.z*1.4)); } }
  float edge=uHz+uTide+(uTide>.002?.022*sin(p.x*17.+uT*1.6)+.014*sin(p.x*31.-uT*2.3):0.); if(uWater>.01&&p.y>edge-.004){ float d=max(p.y-uHz,.0004), inv=1./(d+.035); vec2 w=vec2(p.x*inv*.9,inv*2.4); float a=n1(w*vec2(1.6,2.2)+vec2(uT*.32,-uT*.5))-.5, b=n1(w*vec2(4.3,6.2)+vec2(-uT*.6,-uT*.9))-.5, e=n1(w*vec2(.5,.8)+vec2(uT*.1,uT*.16))-.5; float n=(a*.9+b*.55+e*.7)*uRough;
    vec2 rp=vec2(pp.x+n*(.03+d*.24),2.*uHz-p.y*1.-d*.25+n*(.02+d*.42)); rp.y=min(rp.y,uHz-.004); vec3 r=sky(rp); float fr=mix(.9,.34,smoothstep(0.,.42,d)); vec3 deep=mix(uFar*.5,uNear,smoothstep(0.,.35,d)); vec3 wc=mix(deep,r,fr*(.72+.6*n));
    float mw=.018+d*.2; float gl=exp(-pow((pp.x-uMoon.x)/mw,2.)); float sp=smoothstep(.1-.1*gl,.42,n+.12*gl); wc+=vec3(.82,.9,1.)*uMoon.z*(gl*(sp*1.25*(1.-d*1.5)+.05)+exp(-pow((pp.x-uMoon.x)/(mw*4.),2.))*sp*.2)*exp(-d*2.6);
    float sw=.03+d*.5; wc+=uSunC*uSun.z*exp(-pow((pp.x-uSun.x)/sw,2.))*smoothstep(0.,.4,n+.1)*.7; wc+=mix(uFog,vec3(.7,.8,1.),.5)*smoothstep(.36,.62,n)*.16;
    for(int k=0;k<2;k++){ vec4 P=k==0?uP0:uP1,Z=k==0?uZ0:uZ1,H=k==0?uHr0:uHr1; float wl=k==0?uHs0.w:uHs1.w, al=(k==0?uA.x:uA.y); if(wl<-8.||al<.01) continue; vec4 ox=k==0?uOx0:uOx1, oy=k==0?uOy0:uOy1; vec2 q=lp(p,P,Z.w,.03,ox.w,oy.w); float dy=q.y-(H.y+wl); if(dy>0.){ vec2 q2=vec2(q.x+n*(.012+dy*.22),H.y+wl-dy*1.02+n*dy*.3); vec4 S=vec4(0.,k==0?uHs0.y:uHs1.y,0.,wl); vec4 h=k==0?hero(uH0,q2,H,S,2.2):hero(uH1,q2,H,S,2.2); float f=al*.62*exp(-dy*2.6); wc=mix(wc,h.rgb/max(h.a,.01)*.62,h.a*f); } }
    wc+=vec3(.55,.62,.66)*(uRough-1.)*smoothstep(.55,1.1,n)*.5; if(uTide>.002) wc=mix(wc,vec3(.95,.98,1.),min(1.,uTide*30.)*(.75*smoothstep(.02,.0,abs(p.y-edge-.008))+.3*smoothstep(.12,0.,p.y-edge)*smoothstep(.45,.62,n1(p*vec2(38.,60.)+uT))));
    c=mix(c,wc,uWater*smoothstep(edge-.0015,edge+.0015,p.y)); c+=uFog*uWater*exp(-abs(p.y-edge)*42.)*.26; }
  layers(c,p,uM0,uH0,uP0,uZ0,uHr0,uHs0,uOx0,uOy0,uA.x*(1.-step(.999,uA.y)));
  layers(c,p,uM1,uH1,uP1,uZ1,uHr1,uHs1,uOx1,uOy1,uA.y);
  if(uShaft>.01){ vec2 r=p-uSun.xy; float D=length(r), an=atan(r.x,r.y+.0001); float b=n1(vec2(an*7.+3.,uT*.05))*.68+n1(vec2(an*17.,uT*.08+9.))*.32; b=smoothstep(.36,.86,b); c+=uSunC*uShaft*b*smoothstep(.04,.3,D)*exp(-D*1.35)*.62*(.7+.6*fbm(p*3.+vec2(uT*.03,0.)))*smoothstep(.5,.2,p.y); }
  if(uBeam>.01){ vec2 r=p-uMoon.xy; float an=atan(r.x,r.y+.0001), D=length(r), b=smoothstep(.36,.86,n1(vec2(an*8.+3.,uT*.04))*.7+n1(vec2(an*19.,uT*.06+9.))*.3); c+=vec3(.5,.75,1.)*uBeam*b*smoothstep(.04,.3,D)*exp(-D*1.5)*smoothstep(.5,.2,p.y); }
  if(uBolt.z>.01){ float x=uBolt.x+.16*(fbm(vec2(p.y*4.+uBolt.y,uBolt.y))-.5)*2.+.03*(n1(vec2(p.y*34.,uBolt.y*3.))-.5), d=abs(p.x-x); c*=1.+uBolt.z*.9; c+=vec3(.5,.62,.8)*uBolt.z*.16; c+=vec3(.85,.93,1.)*uBolt.z*step(p.y,uHz)*(exp(-d*d*90000.)*1.6+.004/(d+.006)); }
  if(uLamp.w>.01){ vec2 r=p-uLamp.xy; float cs=cos(uLamp.z), sn=sin(uLamp.z), dir=r.x*sign(cs), D=length(r)+1e-4, sp=.022+.05*(1.-abs(cs)); float an=abs(r.y+r.x*.02)/D; float bm=exp(-an*an/(sp*sp))*step(0.,dir)*exp(-D*(1.5+1.2*(1.-abs(cs))))*abs(cs)*smoothstep(0.,.05,D); bm*=.75+.5*fbm(vec2(p.x*5.-uT*.06,p.y*9.)); float fl=pow(max(0.,sn),24.);
    c+=vec3(1.,.86,.6)*uLamp.w*(bm*.75+fl*(.0065/(D+.006)+exp(-abs(r.y)*90.)*exp(-abs(r.x)*5.)*.35)+.0016/(D+.004)); }
  o=vec4(c*.5,1.); }`;
  const RAYS = HEAD + `uniform sampler2D uS; uniform vec3 uL; uniform float uOcc; void main(){ vec2 u=gl_FragCoord.xy/uRes; vec2 l=vec2((uL.x+uShift)*uRes.y/uRes.x+.5,.5-uL.y); vec3 r=vec3(0.); vec2 d=(l-u)/22.*.92; vec2 q=u+d*h1(gl_FragCoord.xy); float w=1.;
  for(int i=0;i<22;i++){ vec3 s=textureLod(uS,q,3.).rgb*2.; float b=max(0.,dot(s,vec3(.4,.4,.2))-uOcc); r+=s*b*w; w*=.95; q+=d; }
  vec3 bl=vec3(0.); for(int k=3;k<7;k++){ float L=float(k), e=exp2(L)*.0007; for(int j=0;j<4;j++){ vec2 f=vec2(j<2?-e:e,(j&1)==0?-e:e); vec3 s=textureLod(uS,u+f*vec2(uRes.y/uRes.x,1.),L).rgb*2.; bl+=max(vec3(0.),s-.72)*.25; } }
  o=vec4((r/22.*uL.z*exp(-length((l-u)*vec2(uRes.x/uRes.y,1.))*1.5)*.85+bl*.2)*.5,1.); }`;
  const POST = HEAD + `uniform sampler2D uS,uR; uniform float uDim; void main(){ vec2 u=gl_FragCoord.xy/uRes; vec3 c=texture(uS,u).rgb*2.+texture(uR,u).rgb*2.;
  c=mix(c,c*c*(3.-2.*min(c,1.)),.22); c=c/(1.+max(vec3(0.),c-.82)*.62); vec2 v=(u-.5)*vec2(1.,.92); c*=1.-dot(v,v)*.95; c*=mix(uDim,1.,smoothstep(.8,1.05,dot(c,vec3(.34)))); c+=(h1(gl_FragCoord.xy+fract(uT*7.))-.5)*.022; o=vec4(c,1.); }`;
  // floating things: 0 pollen, 1 leaves, 2 fireflies, 3 birds, 4 chimney smoke, 5 window glow
  const PVERT = `#version 300 es
precision highp float; layout(location=0) in vec4 a; layout(location=1) in vec4 b; uniform vec2 uRes,uPar; uniform float uT,uShift,uKind,uAl,uW,uF,uSpec; uniform vec4 uP; uniform float uSc; out vec4 v; out float k;
void main(){ vec2 p=vec2(0.); float s=1.; v=a; k=1.; float W=uW*1.25+.1;
  if(uKind<.5){ float big=step(.86,a.w); p=vec2((fract(a.x+uT*.006*(a.z-.4)+sin(uT*.13+a.y*20.)*.02)-.5)*2.*W,(fract(a.y-uT*.008*(.4+a.z))-.5)*1.1); s=big>.5?.03+.07*a.z:.0035+.006*a.z; k=(.5+.5*sin(uT*(.4+a.z)+a.x*50.))*(big>.5?.13:.9); p+=uPar*(.02+.1*a.w); }
  else if(uKind<1.5){ float t=uT*(.035+.03*a.z)+a.y; p=vec2((fract(a.x+uT*.018)-.5)*2.*W+sin(t*9.+a.x*20.)*.06,fract(t)*1.25-.62); s=.011+.02*a.w*a.w+(a.w>.93?.035:0.); k=.95; p+=uPar*(.03+.08*a.w); }
  else if(uKind<2.5){ p=vec2((a.x-.5)*2.*W+sin(uT*.31+a.y*30.)*.05+sin(uT*.17+a.z*9.)*.04,.13+.32*a.y+sin(uT*.43+a.x*30.)*.03); float bl=sin(uT*(.7+a.z)+a.w*40.); s=.03+.02*a.z; k=smoothstep(.1,.9,bl); p+=uPar*.04; }
  else if(uKind<3.5){ float g=floor(a.x*2.), t=fract(uT*.012+g*.47); vec2 c=vec2(mix(-W-.3,W+.3,t),-.2-.09*g+.03*sin(uT*.2+g)); float i=a.y*9.-4.5; p=c+vec2(-abs(i)*.022+sin(uT*.5+a.z*9.)*.006,i*.0095+a.z*.012); s=.017+.004*a.z; k=.8; }
  else if(uKind<4.5){ float t=fract(uT*.05+a.x); p=uP.xy+uSc*vec2(t*t*.16+sin(t*7.+uT*.4+a.y)*.012*t,-t*.3); s=uSc*(.02+.1*t); k=.16*smoothstep(0.,.1,t)*(1.-t); }
  else if(uKind>6.5&&uKind<7.5){ float t=fract(a.y+uT*(1.5+a.z)); p=vec2((a.x-.5)*2.4*W-t*.3+.15,t*1.2-.6); s=.05+.05*a.w; k=.34; }
  else if(uKind>7.5){ float t=fract(a.y+uT*(.035+.05*a.w)); p=vec2((fract(a.x+uT*.012)-.5)*2.2*W+sin(uT*(.4+a.z*.5)+a.x*40.)*.05,t*1.16-.58); s=.006+.02*a.w*a.w+(a.w>.95?.035:0.); k=a.w>.95?.35:.85; p+=uPar*(.02+.1*a.w); }
  else if(uKind>5.5){ float t=clamp((uF-a.y*.36)/.64,0.,1.), g=t*8.5+a.x*6.283, R=.05+.2*a.z; p=vec2(mix(-W-.35,W+.35,t)+cos(g)*R*1.2,.16-.3*sin(t*3.14)+sin(g)*R*.8+(a.w-.5)*.42); s=(.02+.042*a.w*a.w+(a.z>.9?.06:0.))*(uSpec>1.5&&uSpec<2.5?.5:1.); k=smoothstep(0.,.12,t)*smoothstep(1.,.88,t); }
  else { p=uP.xy+uSc*(a.xy-uP.zw); s=uSc*b.x; k=b.y*(.9+.1*sin(uT*2.3+a.z*30.)); }
  gl_Position=vec4((p.x+uShift)*2.*uRes.y/uRes.x,-p.y*2.,0.,1.); gl_PointSize=clamp(s*uRes.y,1.5,600.); k*=uAl; }`;
  const PFRAG = `#version 300 es
precision highp float; in vec4 v; in float k; uniform float uKind,uT,uSpec; uniform vec3 uC; out vec4 o;
void main(){ vec2 q=gl_PointCoord*2.-1.; float r=length(q); vec3 c=uC; float a=0.;
  if(uKind<.5) a=v.w>.86?smoothstep(1.,.86,r)*(.6+.5*r):exp(-r*r*5.);
  else if(uKind<1.5||(uKind>5.5&&uKind<6.5&&uSpec<1.5)){ float t=uT*(1.+v.z)+v.x*30., cs=cos(t),sn=sin(t); q=mat2(cs,-sn,sn,cs)*q; q.x/=.25+.75*abs(sin(uT*(1.3+v.y)+v.w*20.)); float w=.42*sin(3.14*clamp(q.y*.5+.5,0.,1.))*(.75+.25*cos(q.y*16.)); a=smoothstep(w,w-.12,abs(q.x))*step(abs(q.y),1.); c=(uSpec<.5?mix(vec3(.42,.16,.05),vec3(1.,.68,.24),v.z):mix(uC*.55,uC,v.z))*(.75+.35*step(0.,q.x)); if(v.w>.93) a*=.55; }
  else if(uKind<2.5) a=exp(-r*r*70.)*1.2+exp(-r*r*7.)*.32;
  else if(uKind<3.5){ float f=sin(uT*(5.+v.z)+v.y*40.)*.32; float y=q.y+f*(abs(q.x)*1.2-.35)-.18*sin(abs(q.x)*3.1); a=smoothstep(.15*(1.05-abs(q.x)),0.,abs(y))*step(abs(q.x),1.); }
  else if(uKind>6.5&&uKind<7.5){ vec2 l=vec2(q.x*.97+q.y*.24,q.y); a=exp(-l.x*l.x*900.)*smoothstep(1.,.2,abs(l.y)); }
  else if(uKind>7.5||(uKind>5.5&&uSpec>1.5&&uSpec<2.5)) a=smoothstep(1.,.35,r)*.9;
  else if(uKind>5.5){ float tw=.55+.45*sin(uT*(5.+4.*v.z)+v.x*60.); a=(exp(-r*r*26.)+.55*exp(-abs(q.x)*26.)*exp(-abs(q.y)*3.4)+.55*exp(-abs(q.y)*26.)*exp(-abs(q.x)*3.4))*smoothstep(1.,.7,r)*tw*1.5; }
  else if(uKind<4.5) a=exp(-r*r*3.)*smoothstep(1.,.7,r); else a=exp(-r*r*4.5)*smoothstep(1.,.5,r);
  a*=k; o=vec4(c*a*.5,(uKind>.5&&uKind<1.5)||(uKind>2.5&&uKind<4.5)||uKind>7.5||(uKind>5.5&&uKind<6.5&&uSpec<2.5)?min(a,1.):0.); }`;

  // ---- engine ----
  const MOST = 2.1e6;                               // the most pixels to draw, so a 4K screen isn't four times the work
  let cv, gl, W = 0, H = 0, w = .8, shift = 0, X = 1.2, Q = 1, base = 1, z = 1, goal = 1, v = 0, last = 0, clock = 20, raf = 0, ok = false, onMove = null, flight = null, calm = 1, calmTo = 1;
  const prog = {}, tex = { m: [], h: [] }, fb = {}, par = [0, 0], aim = [0, 0];
  // Motion. A choice made with the button wins. Otherwise follow the device: one set to reduce motion holds
  // still between taps, but a tap still plays the change of scene. "off" swaps that for a plain fade.
  const device = matchMedia('(prefers-reduced-motion:reduce)'); let choice = ''; try { choice = localStorage.motion || ''; } catch (e) {}
  const still = { get matches() { return choice ? choice === 'off' : device.matches; } };
  // Background off: the page is plain white and nothing here is painted or animated until it is turned on again.
  let off = false; try { off = localStorage.background === 'off'; } catch (e) {}
  const wake = () => { if (off) return; cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(loop); };
  let noise, pbuf, lbuf, vaoP, vaoL, vaoN, baked = 0, bakeKey = '', made = new Map(), masked = new Map();
  const compile = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); } gl.linkProgram(p);
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = [gl.getUniformLocation(p, a.name), a.type]; } return { p, u }; };
  const set = (P, o) => { for (const k in o) { const u = P.u[k]; if (!u) continue; const x = o[k]; switch (u[1]) { case gl.FLOAT: gl.uniform1f(u[0], x); break; case gl.FLOAT_VEC2: gl.uniform2fv(u[0], x); break; case gl.FLOAT_VEC3: gl.uniform3fv(u[0], x); break; case gl.FLOAT_VEC4: gl.uniform4fv(u[0], x); break; default: gl.uniform1i(u[0], x); } } };
  const bind = (n, t) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); };
  const picture = (src, old, premul) => { const t = old || gl.createTexture(); bind(7, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premul); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, premul ? gl.CLAMP_TO_EDGE : gl.MIRRORED_REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  const target = (k, a, b, mip) => { a = max(2, Math.round(a)); b = max(2, Math.round(b)); let f = fb[k]; if (f && f.w === a && f.h === b) return f; if (f) { gl.deleteTexture(f.t); gl.deleteFramebuffer(f.f); } f = fb[k] = { w: a, h: b, t: gl.createTexture(), f: gl.createFramebuffer() };
    bind(7, f.t); gl.texStorage2D(gl.TEXTURE_2D, mip ? floor(Math.log2(max(a, b))) + 1 : 1, gl.RGBA8, a, b); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, f.t, 0); return f; };
  const heroOf = i => { const [fx, y, s] = Art.S[i].hero, k = min(1, .52 + .62 * w); return [fx * w, y + (1 - k) * s * .34, s * k]; };   // smaller on a narrow phone, still standing on the ground

  function setup() {
    prog.sky = compile(VERT, SKY); prog.main = compile(VERT, MAIN); prog.rays = compile(VERT, RAYS); prog.post = compile(VERT, POST); prog.pt = compile(PVERT, PFRAG);
    const N = 64, d = new Uint8Array(N * N * 4), r = n => { const s = sin(n * 127.1 + 3.7) * 43758.5453; return s - floor(s); }; for (let i = 0; i < d.length; i++) d[i] = r(i) * 255;
    noise = gl.createTexture(); bind(7, noise); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    vaoN = gl.createVertexArray(); vaoP = gl.createVertexArray(); gl.bindVertexArray(vaoP); pbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pbuf); const f = new Float32Array(400 * 4); for (let i = 0; i < f.length; i++) f[i] = r(i * 1.37 + 900); gl.bufferData(gl.ARRAY_BUFFER, f, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    vaoL = gl.createVertexArray(); gl.bindVertexArray(vaoL); lbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, lbuf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
    for (const k of Object.keys(fb)) delete fb[k]; tex.m = []; tex.h = []; bakeKey = busy = ''; baked = 0; made.clear(); masked.clear();
  }
  // Paint the scenes, nearest to where we are first. A worker does it where the browser can, so the page stays
  // free. Scenes near us are painted full size and the rest smaller, which keeps graphics memory down.
  const homes = []; Art.S.forEach((s, i) => (homes[s.place] ||= []).push(i));               // which scenes each place is used for
  let painter = null, jobs = {}, job = 0, busy = '';
  function hire() {
    if (painter !== null) return; painter = false;
    try { if (typeof OffscreenCanvas === 'undefined' || !OffscreenCanvas.prototype.transferToImageBitmap || !new OffscreenCanvas(1, 1).getContext('2d')) return; painter = new Worker(document.querySelector('script[src*="art.js"]').src); } catch (e) { painter = false; return; }
    const quit = () => { painter && painter.terminate(); painter = false; const all = jobs; jobs = {}; for (const k in all) all[k](null); };
    painter.onerror = quit; painter.onmessage = ({ data }) => { if (data.err) return quit(); const f = jobs[data.id]; delete jobs[data.id]; f && f(data.im); };
  }
  const pause = t => new Promise(r => setTimeout(r, t));
  async function paint(kind, ...args) { hire(); const im = painter && await new Promise(r => { jobs[++job] = r; painter.postMessage({ id: job, kind, args }); }); return im || Art[kind](...args); }
  async function bake() {
    if (off) return;
    const key = [w.toFixed(1), X.toFixed(1), Math.round(H / 200), base > 1].join(); if (key !== bakeKey) { bakeKey = key; made.clear(); masked.clear(); } if (busy === key) return; busy = key;
    const half = w, wide = X, res = min(1000, max(560, H * base)), N = min(1200, max(720, Math.round(H * base))), gone = () => bakeKey !== key || !ok;
    const mid = Math.round(N * .6), close = (i, d) => abs(i - goal) <= d || abs(i - z) <= d, sizeFor = i => !painter || close(i, 2) ? N : made.get(i) === N && close(i, 4) ? N : close(i, 12) || made.get(i) === mid && close(i, 18) ? mid : Math.round(N * .42);
    // the far, middle and near silhouettes: sharp where we are, smaller elsewhere
    const fine = min(res, 2600 / (2 * wide)), maskFor = p => { if (!painter) return fine * .75; const all = homes[p], d = i => min(abs(i - goal), abs(i - z)); return all.some(i => d(i) <= 3) || masked.get(p) === fine && all.some(i => d(i) <= 7) ? fine : fine * .5; };
    for (;;) {
      hire(); const deep = goal > CORE, todo = Array.from({ length: LAST + 1 }, (_, i) => i).filter(i => made.get(i) !== sizeFor(i) || masked.get(Art.S[i].place) !== maskFor(Art.S[i].place)); if (!todo.length) break;
      const rank = i => (!made.has(i) || !masked.has(Art.S[i].place) ? 0 : made.get(i) < sizeFor(i) ? 12 : 1000) + (!deep && i > CORE ? 100 : 0) + min(abs(i - goal), flight ? abs(i - z) : 99), i = todo.sort((a, b) => rank(a) - rank(b))[0], p = Art.S[i].place, old = i > CORE, size = sizeFor(i);
      if (!painter && old && !deep) do await pause(60); while (flight && !gone()); if (gone()) return;
      const grain = maskFor(p); if (masked.get(p) !== grain) { const im = await paint('masks', i, half, wide, grain); if (gone()) return; tex.m[p] = picture(im, tex.m[p], false); im.close && im.close(); masked.set(p, grain); await pause(0); } if (made.get(i) === size) continue;
      const im = await paint('subject', i, size, half); if (gone()) return; tex.h[i] = picture(im, tex.h[i], true); im.close && im.close(); made.set(i, size); baked = max(baked, made.size); if (still.matches && !moving()) frame(); await pause(0); if (gone()) return; if (off) { busy = ''; return; }
    }
    busy = ''; if (!off && still.matches && !moving()) frame();
  }
  function size() {
    const r = cv.getBoundingClientRect(); W = r.width; H = r.height; if (!W || !H) return; const side = innerWidth >= 900 ? document.querySelector('#sheet')?.offsetWidth || 0 : 0;
    w = (W - side) / H / 2; shift = -side / 2 / H; X = clamp(w - 2 * shift + .12, .5, 1.75); base = min(devicePixelRatio || 1, W * H > 9e5 ? 1.25 : 1.75, max(.7, Math.sqrt(MOST / (W * H)))); if (ok && !off) { resize(); bake(); draw(); }
  }
  function resize() { cv.width = Math.round(W * base * Q); cv.height = Math.round(H * base * Q); }

  // How one scene gives way to the next. Same place: a slow melt while the light and weather change.
  // A new place: the old one folds down like a pop-up book, a gust blows through, and the new one springs up.
  const back = t => { t = clamp(t); return 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2); }, wind = t => { t = clamp(t); return t * t * (2.4 * t - 1.4); }, span = (f, a, b) => clamp((f - a) / (b - a)), out = t => 1 - Math.pow(1 - t, 3);
  const GUST = [[3, '#ffe9a0', .8], [1, '#a8d84a', 1], [0, '#ffb84a', 1], [0, '#ffb84a', 1], [2, '#f2f7ff', 1], [2, '#f2f7ff', 1], [3, '#ffd9a0', .8], [2, '#cfe4e8', .8], [2, '#e8f4ff', 1], [3, '#ffd28a', .85], [3, '#fff0b8', 1], [1, '#ffb3cc', 1], [1, '#ff9fc6', 1],
    [0, '#d98a4a', 1], [3, '#ffcf7d', .8], [1, '#ffd070', 1], [2, '#f2f7ff', 1], [2, '#f2f7ff', 1], [0, '#ffb84a', 1], [3, '#ffd9a0', .8], [1, '#ff8a7a', 1], [3, '#ffb04a', .9], [0, '#d9762e', 1], [3, '#cfd8ff', .8],
    [1, '#b4e070', 1], [0, '#ff9a4a', 1], [2, '#f2f7ff', 1], [2, '#e8f4ff', 1], [3, '#fff0c0', 1], [2, '#d8ecf4', .9], [3, '#8cffd8', .9], [2, '#ffe4d4', .9], [3, '#ffb84a', .9], [1, '#d8e890', 1], [2, '#e4f4ff', 1], [3, '#a8d8ff', .9], [2, '#ffd8c0', .9], [0, '#e8b84e', 1], [3, '#ffb84a', .9], [2, '#f2f7ff', 1], [0, '#ffb84a', 1], [1, '#ffb3cc', 1], [3, '#cfd8ff', .8], [3, '#cfd8ff', .9], [3, '#fff0a8', 1],
    [3, '#cfe8a0', .8], [0, '#ffb84a', 1], [3, '#ffb04a', .9], [2, '#d8e8ec', 1], [2, '#f2fbff', 1], [3, '#ffd08c', .9], [1, '#b4e070', 1], [0, '#ff9a3a', 1], [3, '#8cf4ff', .9], [2, '#f2f7ff', 1], [3, '#cfd8ff', .9], [0, '#ffd860', 1], [3, '#a0f0ff', .9], [3, '#c8b0ff', .9], [3, '#ffe890', 1], [3, '#ffc88c', .9], [3, '#d8d0ff', .9], [2, '#f4faff', 1], [2, '#ffe0ec', .9], [3, '#8cffd8', .9], [0, '#ffd050', 1], [3, '#ffd8a0', .9], [3, '#ffe07c', .9], [3, '#ff8a3a', 1], [3, '#ffd85a', 1], [3, '#ff7a30', 1], [3, '#8cf0e0', .9], [1, '#ff9ac8', 1], [2, '#f0faff', 1], [2, '#cfe4ec', 1], [0, '#e8a860', 1], [3, '#dce0ff', .9], [3, '#ffe4b0', .8], [0, '#e8c878', 1], [3, '#ffb860', .9], [3, '#cfd0ff', .9], [3, '#ffc878', 1], [3, '#ffd890', .9], [1, '#ff9ac0', 1], [1, '#ffc870', 1], [3, '#a0ffec', 1], [3, '#fff4b0', 1], [3, '#ffe9a8', 1]];
  const SHIP = [5, 14, 15, 29, 32], ISLE = [4, 12, 18, 22];
  const TIDE = [4, 12, 18, 22, 14, 29, 32], SAILS_IN = [14, 29, 32], DRAINS = [12, 18, 22];             // places the tide comes in for, places that begin with a ship sailing in, and shores the sea leaves again
  function camera() {                               // where each scene sits for the current place on the journey
    const i = min(LAST - 1, floor(z)), f = z - i, a = heroOf(i), b = heroOf(i + 1), pa = Art.S[i].place, pb = Art.S[i + 1].place, soft = pa === pb, level = i => SHIP.includes(i) ? .285 : ISLE.includes(i) ? .15 : .4;
    const F = [b[0], b[1] + b[2] * level(pb)], from = [a[0], a[1] + a[2] * level(pa)], o = { i, f, soft, h0: a, h1: b, ox0: [0, 0, 0, 0], oy0: [0, 0, 0, 0], ox1: [0, 0, 0, 0], oy1: [0, 0, 0, 0], z0: [1, 1, 1, 1], z1: [1, 1, 1, 1], tide: 0 };
    if (soft) { const k = sin(PI * f) * .035; o.z0 = o.z1 = [1 + k * .3, 1 + k * .6, 1 + k * 1.4, 1 + k]; return { ...o, P0: [...from, ...from], P1: [...from, ...from], a0: 1, a1: ease(f) }; }
    const fold = [[.2, .62], [.12, .52], [.02, .4], [.05, .42]], rise = [[.14, .6], [.24, .72], [.32, .8], [.42, .97]], grow = [2, 3].includes(i + 1) || pb === 4 || pb === 25;
    o.oy0 = fold.map(([p, q]) => 1.25 * wind(span(f, p, q))); o.oy1 = rise.map(([p, q]) => 1.15 * (1 - back(span(f, p, q)))); const pull = 1 - .22 * ease(f); o.z0 = [mix(1, pull, .3), mix(1, pull, .6), 1, pull];
    if (grow) { o.oy1[3] = 0; o.z1[3] = max(.001, back(span(f, .44, .97))); }                       // saplings, oaks and villages spring out of the ground
    if (pa === 0) { o.oy0 = [0, 0, 1.25 * wind(span(f, .02, .4)), o.oy0[3]]; o.ox0[0] = 99; const far = w + abs(shift) * 2 + .1; o.part = [[.12, .78], [.06, .68], [0, .6]].map(([p, q]) => far * ease(span(f, p, q)) + (f > p ? .0001 : 0)); }   // the forest parts like a curtain
    if (TIDE.includes(pb)) o.tide = .75 * (1 - out(span(f, .12, .62)));                                        // the tide comes in
    if (SAILS_IN.includes(pb)) { o.oy1[3] = 0; o.ox1[3] = -(2 * w + .8) * (1 - out(span(f, .4, 1))); }
    if (pa === 4 || pa === 14) { o.oy0[3] = 0; o.ox0[3] = 2.6 * w * wind(span(f, 0, .55)) + .5 * span(f, .1, .55); o.oy1[3] = 0; o.ox1[3] = -(2 * w + .8) * (1 - out(span(f, .3, 1))); }   // the ship sails in
    if (pb === 15) { o.oy0[0] = o.oy0[1] = o.oy1[0] = o.oy1[1] = 0; const far = 2 * w + abs(shift) * 2 + .2; o.ox0[0] = o.ox0[1] = -far * wind(span(f, .02, .5)); o.ox1[0] = far * (1 - out(span(f, .3, .95))); o.ox1[1] = far * (1 - out(span(f, .4, 1))); }   // out of the bay and into the fjord
    if (pa === 5 || pa === 15 || pa === 29 || pa === 32 || DRAINS.includes(pa)) { const fall = o.oy0[3]; o.oy1 = [[.42, .74], [.48, .84], [.52, .88], [.58, .98]].map(([p, q]) => 1.15 * (1 - back(span(f, p, q)))); o.oy0[3] = 0; o.ox0[3] = (2 * w + .9) * wind(span(f, 0, .52)); o.tide = .75 * ease(span(f, .36, .7)); if (DRAINS.includes(pa)) { o.oy0[3] = fall; o.ox0[3] = 0; } }   // and sails off, and the sea drains away
    return { ...o, P0: [...from, ...from], P1: [...F, ...F], a0: 1, a1: f < .02 ? 0 : f > .985 ? 1 : .998 };
  }
  const motion = i => { const t = clock, p = Art.S[i].place, k = i === 10 ? 1.5 : 1; return SHIP.includes(p) ? [0, k * (p === 5 ? 1 : .8) * (.026 * sin(t * .55) + .012 * sin(t * .93)), 0, .285] : [i === 1 ? [.012, 0, 0] : [0, 0, 0], [.03, 0, 0], [.004, 0, .0042]][p]?.concat(-9) || [0, 0, 0, ISLE.includes(p) ? .15 : -9]; };
  function draw() {
    if (!ok || !W || !baked) return; const C = camera(), n = C.i, ma = tex.m[Art.S[n].place], mb = tex.m[Art.S[n + 1].place], ha = tex.h[n], hb = tex.h[n + 1]; let a0 = C.a0, a1 = C.a1; if (!(ma && ha && mb && hb)) { if (ma && ha && C.f < .5) a1 = 0; else if (mb && hb) a1 = 1; else return; }
    if (a1 > .9985) a1 = 1; if (a1 < .004) a1 = 0; const l = blend(LOOK[n], LOOK[n + 1], sm(C.soft ? 0 : .08, C.soft ? 1 : .86, C.f)), bw = cv.width, bh = cv.height, S = target('s', bw, bh, true), kk = min(1, 400 / bh), sk = target('k', bw * kk, bh * kk), ry = target('r', bw / 4, bh / 4);
    const sun = [l.sun[0] * w + 0, l.sun[1], l.sun[2]], moon = [l.moon[0] * w, l.moon[1], l.moon[2]], par2 = [par[0], par[1]], T = clock % 4000;
    const U = { uT: T, uShift: shift, uN: 0, uTop: l.top, uMid: l.mid, uHor: l.hor, uSunC: l.sunC, uCA: l.cloudA, uCB: l.cloudB, uSun: sun, uMoon: moon, uHz: l.hz, uCloud: l.cloud, uStars: l.stars, uBow: l.bow * sm(.3, 1, l.bow), uAur: l.aur * (.75 + .25 * sin(T * .11)) };
    const pass = (P, t, o) => { gl.useProgram(P.p); gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.f : null); gl.viewport(0, 0, t ? t.w : bw, t ? t.h : bh); set(P, { ...U, ...o, uRes: t ? [t.w, t.h] : [bw, bh] }); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    gl.disable(gl.BLEND); gl.bindVertexArray(vaoN); bind(0, noise); pass(prog.sky, sk, {});
    bind(1, sk.t); bind(2, ma || mb); bind(3, mb || ma); bind(4, ha || hb); bind(5, hb || ha);
    const place = (h, P, Z, ox, oy) => (x, y) => { const q = [h[0] + x * h[2], h[1] + y * h[2]]; return [P[0] + ox[3] + par[0] * .03 + (q[0] - P[2]) * Z[3], P[1] + oy[3] + par[1] * .03 + (q[1] - P[3]) * Z[3]]; };
    const at0 = place(C.h0, C.P0, C.z0, C.ox0, C.oy0), at1 = place(C.h1, C.P1, C.z1, C.ox1, C.oy1), dark = i => i === 6 ? 1 : i === 8 ? 1.25 : 0, lampOn = C.soft ? mix(dark(n), dark(n + 1), C.f) : dark(n) * (C.f < .5) + dark(n + 1) * sm(.8, 1, C.f), lp = Art.S[6].lamp, lamp = lampOn > .01 ? [...(dark(n) || Art.S[n].place === 4 && C.soft ? at0 : at1)(...lp), T * .62, lampOn] : [0, 0, 0, 0];
    const mt = T % 11, meteor = l.stars > .8 && mt < 1.1 ? [(.55 - floor(T / 11) % 5 * .2) * w - mt * .5, -.44 + mt * .245 + floor(T / 11) % 3 * .05, sin(mt / 1.1 * PI) * .9] : [0, 0, 0], hs = (i, h) => { const m = motion(i); return [m[0], m[1], m[2], m[3] < -8 ? -9 : m[3] * h[2]]; };
    const bt = T % 6.5, bs = floor(T / 6.5), bolt = [sin(bs * 12.9) * w * .85, bs * 3.7 % 50, l.flash * (bt < .5 ? max(0, exp(-bt * 9) + .7 * exp(-abs(bt - .2) * 26)) : 0)];
    pass(prog.main, S, { uSky: 1, uM0: 2, uM1: 3, uH0: 4, uH1: 5, uFog: l.fog, uFar: l.far, uMidC: l.midC, uNear: l.near, uHaze: l.haze, uBlur: l.blur, uWater: LOOK[n].water && LOOK[n + 1].water ? 1 : C.tide > .74 ? 0 : max(LOOK[n].water * (C.f < .97), LOOK[n + 1].water * (C.f > .03)), uTide: C.tide, uRough: l.rough, uBeam: l.beam, uBolt: bolt, uOx0: C.ox0, uOy0: C.oy0, uOx1: C.ox1, uOy1: C.oy1, uPart: C.part || [0, 0, 0], uRim: l.rim, uMist: l.mist, uX: X, uP0: C.P0, uP1: C.P1, uZ0: C.z0, uZ1: C.z1, uA: [a0, a1], uPar: par2, uHr0: [...C.h0, 0], uHr1: [...C.h1, 0], uHs0: hs(n, C.h0), uHs1: hs(n + 1, C.h1), uLamp: lamp, uMeteor: meteor, uSway: [.05, 0], uShaft: l.shaft });
    // floating things, over the scene
    const P = prog.pt; gl.useProgram(P.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const near = i => n === i ? 1 - sm(0, .6, C.f) : n + 1 === i ? sm(.4, 1, C.f) : 0, pts = (kind, al, c, k, o = {}) => { if (al < .01) return; set(P, { uRes: [S.w, S.h], uT: T, uShift: shift, uPar: par2, uW: w, uKind: kind, uAl: al, uC: c, uP: [0, 0, 0, 0], uSc: 1, ...o }); gl.drawArrays(gl.POINTS, 0, k); };
    gl.bindVertexArray(vaoP); const few = w < .4 ? .55 : 1;
    const some = (...a) => max(0, ...a.map(near)), sm3 = n === 4 || n === 5 ? at0 : at1, hs3 = n === 4 || n === 5 ? [C.h0, C.z0] : [C.h1, C.z1], G = GUST[n];
    pts(3, some(3, 7, 11, 12, 14, 16, 19, 21, 25, 28, 30, 34, 35, 38, 41, 42, 45, 46, 50, 60, 63, 66, 73, 74, 78, 79, 84, 87), l.near, 20); pts(4, C.soft && n === 4 ? 1 : some(4, 5), [.62, .5, .64], 40, { uP: [...sm3(...Art.S[4].smoke), 0, 0], uSc: hs3[0][2] * hs3[1][3] });
    pts(0, max(some(1), some(2) * .8, some(11, 12, 7, 16, 18, 19, 21, 25, 34, 37, 38, 41, 45, 52, 57, 60, 66, 73, 78, 84, 87) * .4), l.sunC, 230 * few); pts(2, max(some(0), some(4), some(13) * .8, some(1) * .2, some(15, 22, 33, 36, 39, 43, 44, 48, 54, 58, 59, 62, 69, 70, 71, 72, 77, 81, 83, 86) * .8), [1, .86, .36], 70 * few); pts(1, some(23, 53), hex('#e08a3c'), 60 * few, { uSpec: 0 });
    pts(1, max(some(3), some(2) * .12, some(11) * .25), l.sunC, (some(3) > .3 ? 90 : 26) * few, { uSpec: 0 }); pts(1, some(12, 84), hex('#ffc2d8'), 90 * few, { uSpec: 1 });
    pts(8, some(5, 17, 27, 40, 55, 63, 65), [.95, .97, 1], 330 * few); pts(7, some(8, 49, 75), [.7, .8, .85], 300 * few); if (C.f > .001 && C.f < .999) pts(6, G[2], hex(G[1]), (C.soft ? 280 : 400) * few, { uSpec: G[0], uF: C.f });
    gl.bindVertexArray(vaoL); for (const [i, h, Z, al, fn] of [[n, C.h0, C.z0, C.soft ? 1 - a1 : a1 < .999 ? clamp(1 - C.oy0[3] * 9) : 0, at0], [n + 1, C.h1, C.z1, C.soft ? a1 : a1 && clamp(1 - abs(C.oy1[3]) * 9) * clamp(C.z1[3] * 2 - 1), at1]]) { const G = Art.S[i].lights; if (!G || al < .02) continue; gl.bindBuffer(gl.ARRAY_BUFFER, lbuf); const m = motion(i)[1], q = G.flatMap(([x, y, s], j) => { const dy = y - .285; return [x * cos(m) - dy * sin(m), x * sin(m) + dy * cos(m) + .285, j * .37, 0, s * (i > 10 ? .3 : .42), i === 11 ? .16 : .34, 0, 0]; }); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(q), gl.DYNAMIC_DRAW); pts(5, al, [1, .66, .28], G.length, { uP: [...fn(0, 0), 0, 0], uSc: h[2] * Z[3] }); }
    gl.disable(gl.BLEND); gl.bindVertexArray(vaoN); bind(1, S.t); gl.generateMipmap(gl.TEXTURE_2D); const sunny = sun[2] > .28, src = sunny ? sun : moon;
    pass(prog.rays, ry, { uS: 1, uL: [src[0], src[1], l.rays * (sunny ? 1 : .5)], uOcc: sunny ? .42 : .3 }); bind(2, ry.t); pass(prog.post, null, { uS: 1, uR: 2, uDim: mix(1, l.dim, calm) });
  }

  // ---- movement: eases off gently, and keeps its pace when tapped again mid-way ----
  const EASE = 1; let near = -1, swap = 0, seen = 0, avg = 16, lazy = false;                  // lazy: too slow to keep moving, so hold still between changes
  function advance(dt) {
    if (flight) { flight.t = min(1, flight.t + dt / flight.s); const k = flight.t, e = (1 - cos(PI * Math.pow(k, .9))) / 2; z = mix(flight.a, goal, e); if (k >= 1) { const d = flight.done; flight = null; v = 0; z = goal; d && d(); } }
    else if (z !== goal) { const o = 2 / EASE, x = o * dt, e = 1 / (1 + x + .48 * x * x + .235 * x * x * x), far = abs(z - goal), top = (far > 3 ? 1.15 * far - 2.07 : .46 * max(1, far)) * EASE, d = clamp(z - goal, -top, top), t = z - d, h = (v + o * d) * dt; v = (v - o * h) * e; z = t + (d + h) * e; if (abs(z - goal) < .0006 && abs(v) < .003) { z = goal; v = 0; } }
    for (const i of [0, 1]) par[i] += (aim[i] - par[i]) * (1 - exp(-dt * 2.6)); clock += dt; calm += (calmTo - calm) * (1 - exp(-dt * 1.6));
  }
  const moving = () => flight || z !== goal;
  function loop(now) {
    raf = requestAnimationFrame(loop); if (!ok) return; const go = moving() || calm < .99; if (still.matches && !go) { cancelAnimationFrame(raf); return frame(); }
    // 60 frames a second while the scene changes, 30 at rest or while the tree is dragged, 15 in a window nobody is using
    const gap = now - last; if (!go && lazy) { last = now; return; } if (gap < (go ? 12 : document.hasFocus() ? 30 : 62)) return; last = now; const dt = min(flight ? .3 : .12, gap / 1000);
    if (gap < 1000 && (go || document.hasFocus())) { avg += (min(gap, 250) - avg) * .08; const want = go ? 24 : 40; if (++seen > 24) { const slow = avg > want * 1.2; if (slow && Q > .5) { Q = max(.5, Q * clamp(Math.sqrt(want / avg), .6, .88)); try { sessionStorage.worldQ = Q; } catch (e) {} resize(); } else if (slow && avg > 90) lazy = true; seen = slow ? 0 : 12; if (slow) avg = want; } }  // eases resolution down on slower devices
    advance(dt); if (painter && Math.round(z) !== near) { near = Math.round(z); bake(); } draw(); if (onMove) onMove(z, moving());
  }
  function frame() { draw(); if (onMove) onMove(z, false); }
  function to(g) {
    const n = rest(g); if (n === goal) return; goal = n; if (off) { z = goal; v = 0; if (onMove) onMove(z, false); return; } if (ok && W) bake(); if (flight) { flight.a = z; flight.t = 0; return; } if (!ok) { z = goal; if (onMove) onMove(z, false); return; }
    if (choice === 'off') { clearTimeout(swap); cv.style.transition = 'opacity .7s'; cv.style.opacity = 0; swap = setTimeout(() => { z = goal; v = 0; frame(); cv.style.opacity = 1; }, 700); } else if (still.matches) wake();
  }
  // the opening: fall forward through every generation, from the old country to the acorn
  const fly = (from, s, done) => { if (!ok || off) return done(); if (still.matches) wake(); z = from; calm = calmTo = 0; flight = { a: from, t: 0, s, done: () => { calmTo = 1; done(); } }; bake(); };
  function start(el, g, opt = {}) {
    cv = el; z = goal = rest(g); onMove = opt.onMove; const ready = opt.ready || (() => { }); let f0 = false; const go = () => { if (!f0) { f0 = true; ready(ok); } };
    try { gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (gl) { setup(); ok = true; } } catch (e) { console.warn('Backdrop:', e); ok = false; }
    if (!ok) { document.documentElement.classList.add('noworld'); go(); return; }
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); ok = false; }); cv.addEventListener('webglcontextrestored', () => { setup(); ok = true; size(); });
    try { Q = clamp(+sessionStorage.worldQ || 1, .5, 1); } catch (e) {} size(); new ResizeObserver(size).observe(cv);
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { drift.m = [-(e.clientX / innerWidth - .5) * 1.5, -(e.clientY / innerHeight - .5) * .8]; nudge(); } }, { passive: true });
    document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden && !still.matches && !off) { last = performance.now(); raf = requestAnimationFrame(loop); } });
    if (!still.matches && !off) { last = performance.now(); if (!opt.hold) raf = requestAnimationFrame(loop); }
    const wait = () => off || baked > CORE ? go() : setTimeout(wait, 40); wait();
  }
  const drift = { m: [0, 0], p: [0, 0] }, nudge = () => { if (off || still.matches) return; aim[0] = drift.m[0] + drift.p[0]; aim[1] = drift.m[1] + drift.p[1]; };
  const pan = (x, y) => { drift.p = [Math.tanh(x / 900) * 1.6, Math.tanh(y / 900) * .8]; nudge(); };      // the view shifts a little as you drag the tree
  // switched on again, the scene that belongs to this generation is simply there
  function show(on) {
    off = !on; try { localStorage.background = on ? 'on' : 'off'; } catch (e) {}
    cancelAnimationFrame(raf); clearTimeout(swap); if (!cv) return; cv.style.opacity = 1; if (flight) { const d = flight.done; flight = null; d(); } z = goal; v = 0; calm = calmTo = 1;
    if (off) { if (onMove) onMove(z, false); } else { size(); if (!still.matches) wake(); }
  }
  return { start, to, show, hidden: () => off, quiet: () => still.matches, motion: on => { choice = on ? 'on' : 'off'; try { localStorage.motion = choice; } catch (e) {} if (on) wake(); }, fly, pan, skip: () => { if (flight) flight = { ...flight, a: z, t: 0, s: 1.4 }; }, z: () => z, name: () => Art.S[Math.round(z)].name, nameAt: g => Art.S[rest(g)].name, rest: g => rest(g),
    at: (n, t) => { cancelAnimationFrame(raf); flight = null; v = 0; z = goal = n; if (t != null) clock = t; draw(); }, calm: c => { calm = calmTo = c; }, state: () => ({ Q, avg, baked, ok, base, painter: !!painter, sizes: [...made] }) };
})();
