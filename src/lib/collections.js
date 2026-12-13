// Rankings and League achievement supplied by Ethan. Descriptions are factual summaries.
export const anime = [
  {id:'jojo',picks:[["Favorite part","Part 5 · Golden Wind"],["Best Joestar","Johnny Joestar"]],title:"JoJo's Bizarre Adventure",scope:'Phantom Blood · Battle Tendency · Stardust Crusaders · Diamond Is Unbreakable · Golden Wind · Stone Ocean · Steel Ball Run (released stages)',source:'https://jojo-portal-anime.com/sbr/'},
  {id:'hunter',picks:[["Favorite arc","Chimera Ant"]],title:'Hunter × Hunter (2011)',scope:'2011 television series',source:'https://www.viz.com/hunter-x-hunter'},
  {id:'fma',picks:[["Favorite character","Greed"]],title:'Fullmetal Alchemist: Brotherhood',scope:'Brotherhood television series',source:'https://fullmetalalchemistusa.com/'},
  {id:'naruto',picks:[["Favorite character","Killer Bee"]],title:'Naruto',scope:'Naruto · Naruto: Shippuden',source:'https://naruto-official.com/en/anime'},
  {id:'titan',picks:[["Favorite character","Levi"]],title:'Attack on Titan',scope:'Seasons 1–3 · The Final Season · The Final Chapters specials and episodic editions',source:'https://shingeki.tv/final/'},
];
export const games = [
  {id:'league',picks:[["Favorite champions","Viego and Sylas"]],title:'League of Legends',genre:'MOBA',developer:'Riot Games',promotion:'assets/collections/grandmaster.png',achievement:'Grandmaster · Jungle',source:'https://www.leagueoflegends.com/en-us/'},
  {id:'deadlock',picks:[["Favorite heroes","Deadman Danny and Drifter"]],title:'Deadlock',genre:'Third-person action · MOBA',developer:'Valve',source:'https://store.steampowered.com/app/1422450/Deadlock/'},
  {id:'elden',picks:[["Build","Melee"]],title:'Elden Ring',genre:'Action RPG · Open world',developer:'FromSoftware',source:'https://store.steampowered.com/app/1245620/ELDEN_RING/'},
  {id:'rdr2',picks:[["Favorite character","Arthur Morgan"]],title:'Red Dead Redemption 2',genre:'Action adventure · Open world',developer:'Rockstar Games',source:'https://store.steampowered.com/app/1174180/Red_Dead_Redemption_2/'},
  {id:'persona',picks:[["Favorite character","Joker"]],title:'Persona 5 Royal',genre:'JRPG · Social simulation',developer:'ATLUS',source:'https://store.steampowered.com/app/1687950/Persona_5_Royal/'},
];
export const categories = ['ALL TRACKS','ANIME','GAMING','PERSONA'];
export const playlistGroups = [
  {id:'all',title:'All',category:'ALL TRACKS',description:'The complete collection.'},
  ...anime.map(item=>({...item,category:'ANIME'})),
  ...games.map(item=>({...item,category:item.id==='persona'?'PERSONA':'GAMING'})),
  {id:'destiny',title:'Destiny 2',category:'GAMING',description:'Original soundtrack and expansion scores.'},
];
