// Rankings and League achievement supplied by Ethan. Descriptions are factual summaries.
export const anime = [
  {id:'jojo',title:"JoJo's Bizarre Adventure",description:'Generations of Joestars face supernatural rivals, from vampire battles to Stand duels and a race across America.',scope:'Phantom Blood · Battle Tendency · Stardust Crusaders · Diamond Is Unbreakable · Golden Wind · Stone Ocean · Steel Ball Run (released stages)',source:'https://jojo-portal-anime.com/sbr/'},
  {id:'hunter',title:'Hunter × Hunter (2011)',description:'Gon sets out to become a Hunter and find his father, forming friendships as the world of Nen opens around him.',scope:'2011 television series',source:'https://www.viz.com/hunter-x-hunter'},
  {id:'fma',title:'Fullmetal Alchemist: Brotherhood',description:'Edward and Alphonse Elric search for a way to restore their bodies and uncover a conspiracy built on alchemy.',scope:'Brotherhood television series',source:'https://fullmetalalchemistusa.com/'},
  {id:'naruto',title:'Naruto',description:'Naruto Uzumaki pursues his dream of becoming Hokage through rivalries, training, and the bonds of his village.',scope:'Naruto · Naruto: Shippuden',source:'https://naruto-official.com/en/anime'},
  {id:'titan',title:'Attack on Titan',description:'Humanity fights beyond its walls as the mystery of the Titans reshapes a struggle for survival and freedom.',scope:'Seasons 1–3 · The Final Season · The Final Chapters specials and episodic editions',source:'https://shingeki.tv/final/'},
];
export const games = [
  {id:'league',title:'League of Legends',genre:'MOBA',developer:'Riot Games',description:'Team-based strategy on Summoner’s Rift.',achievement:'Grandmaster · Jungle',source:'https://www.leagueoflegends.com/en-us/'},
  {id:'deadlock',title:'Deadlock',genre:'Third-person action · MOBA',developer:'Valve',description:'A team-based multiplayer game combining hero combat and lane strategy.',source:'https://store.steampowered.com/app/1422450/Deadlock/'},
  {id:'elden',title:'Elden Ring',genre:'Action RPG · Open world',developer:'FromSoftware',description:'Explore the Lands Between as a Tarnished, including the journey into the Realm of Shadow.',source:'https://store.steampowered.com/app/1245620/ELDEN_RING/'},
  {id:'rdr2',title:'Red Dead Redemption 2',genre:'Action adventure · Open world',developer:'Rockstar Games',description:'Arthur Morgan and the Van der Linde gang face the end of the outlaw era.',source:'https://store.steampowered.com/app/1174180/Red_Dead_Redemption_2/'},
  {id:'persona',title:'Persona5 Royal',genre:'JRPG · Social simulation',developer:'ATLUS',description:'The Phantom Thieves balance everyday Tokyo life with journeys into the Metaverse.',source:'https://store.steampowered.com/app/1687950/Persona_5_Royal/'},
];
export const categories = ['ALL TRACKS','ANIME','GAMING','PERSONA'];
export const playlistGroups = [
  {id:'all',title:'Phantom Frequencies',category:'ALL TRACKS',description:'The complete collection.'},
  ...anime.map(item=>({...item,category:'ANIME'})),
  ...games.map(item=>({...item,category:item.id==='persona'?'PERSONA':'GAMING'})),
  {id:'destiny',title:'Destiny 2',category:'GAMING',description:'Original soundtrack and expansion scores.'},
];
