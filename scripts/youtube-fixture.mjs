// Deterministic API lifecycle fixture, not proof of live YouTube playback.
export function installYouTubeFixture(){
  window.__music={created:0,loads:0,volume:0};
  window.YT={Player:class {
    constructor(target,options){this.events=options.events;this.frame=document.createElement('iframe');target.replaceWith(this.frame);window.__music.created++;window.__music.instance=this;setTimeout(()=>this.events.onReady({target:this}),0);}
    getIframe(){return this.frame;}
    loadPlaylist(ids){this.ids=ids;this.index=0;window.__music.loads++;this.playVideo();}
    setLoop(value){window.__music.loop=value;} setVolume(value){window.__music.volume=value;}
    getVideoData(){return {video_id:this.ids?.[this.index]};} getPlaylistIndex(){return this.index;}
    playVideo(){this.events.onStateChange({target:this,data:1});} pauseVideo(){this.events.onStateChange({target:this,data:2});}
    stopVideo(){window.__music.stopped=true;this.events.onStateChange({target:this,data:0});}
    nextVideo(){this.playVideoAt((this.index+1)%this.ids.length);} previousVideo(){this.playVideoAt((this.index+this.ids.length-1)%this.ids.length);}
    playVideoAt(index){this.index=index;this.playVideo();} destroy(){this.frame.remove();}
  }};
}
