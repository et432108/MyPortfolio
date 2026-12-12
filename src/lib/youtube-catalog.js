// Official listening uploads researched in provenance/youtube-music-sources.json.
// A starter selection, not a claim of complete OST coverage. No YouTube API key needed.
export const youtubeTracks = [
  {id:'276TMhTdbjo',group:'persona',title:'Take Over',artist:'Lyn'},
  {id:'U0TXIXTzJEY',group:'jojo',title:"il vento d’oro",artist:'Yugo Kanno'},
  {id:'uEX-XTLc9uA',group:'hunter',title:'Departure for Strings',artist:'Yoshihisa Hirano'},
  {id:'sVE2bvCTFHs',group:'fma',title:'Main Theme — The Fullmetal Alchemist',artist:'Akira Senju'},
  {id:'_kr7pv2fin8',group:'naruto',title:'Sadness and Sorrow',artist:'MUSASHI PROJECT'},
  {id:'5wtbV8mbymY',group:'naruto',title:'Shippuden',artist:'Yasuharu Takanashi'},
  {id:'QELDvJmCtds',group:'titan',title:'Ashes on the Fire (PTV)',artist:'KOHTA YAMAMOTO'},
  {id:'2aZnvnfKpm8',group:'league',title:"Summoner’s Call",artist:'League of Legends'},
  {id:'cXt3j4knYvo',group:'elden',title:'Elden Ring Original Sound Track 1',artist:'Bandai Namco Game Music'},
  {id:'wd5cmTyqYZ0',group:'elden',title:'Shadow of the Erdtree Original Sound Track',artist:'Bandai Namco Game Music'},
  {id:'88-sq5MFx4o',group:'rdr2',title:'Unshaken',artist:"D’Angelo"},
  {id:'4jQ_NbelyZE',group:'destiny',title:'Inner Light',artist:'Bungie'},
];
export function tracksFor(group){return youtubeTracks.filter(track=>group==='all'||track.group===group);}
export const youtubeURL=id=>`https://www.youtube.com/watch?v=${id}`;
