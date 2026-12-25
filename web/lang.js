// Every word of the game. English unless French was chosen, on this page or on
// any other page of the site: they all share the same setting.
const WORDS={
 en:{
  intro:'The teddy bears look friendly. Don’t let them get close.',credit:'Credit: ',loading:'Loading…',play:'Play',resume:'Resume',again:'Play again',
  help:'Controls',close:'Close the controls',mute:'Mute',unmute:'Turn the sound on',full:'Full screen',fire2:'Fire with the left hand',
  k0:'WASD / ZQSD',k1:'Left click',k2:'Right click',k3:'Shift',k4:'Space',k6:'Esc',move:'Move',fire:'Fire',aim:'Aim',run:'Run',jump:'Jump',reload:'Reload',pause:'Pause',speed:'Sensitivity',
  thumbs:['Left thumb','Target','Circle','Stick pushed all the way','Arrow','Loop','Right thumb'],slide:'Fire, slide to turn',look:'Look around',
  paused:'PAUSED',wave:'Wave',WAVE:'WAVE ',left:'Bears left',health:'Health',beaten:'Bears beaten',time:'Time',hits:'% accuracy',top:'Best wave',
  better:'New record.',best:(w,n)=>'Record: wave '+w+', '+n+(n>1?' bears.':' bear.'),
  LEFT:n=>n+(n>1?' BEARS LEFT':' BEAR LEFT'),RELOADING:'RELOADING',R:'R   RELOAD',GIANT:'RIOT POLICE BEAR',JOIN:'THEY’RE TEAMING UP',IN:' IN '
 },
 fr:{
  intro:'Les nounours ont l’air gentils. Ne les laissez pas s’approcher.',credit:'Crédit : ',loading:'Chargement…',play:'Jouer',resume:'Reprendre',again:'Rejouer',
  help:'Commandes',close:'Fermer les commandes',mute:'Couper le son',unmute:'Activer le son',full:'Plein écran',fire2:'Tirer de la main gauche',
  k0:'ZQSD / WASD',k1:'Clic gauche',k2:'Clic droit',k3:'Maj',k4:'Espace',k6:'Échap',move:'Se déplacer',fire:'Tirer',aim:'Viser',run:'Courir',jump:'Sauter',reload:'Recharger',pause:'Pause',speed:'Sensibilité',
  thumbs:['Pouce gauche','Cible','Rond','Stick à fond','Flèche','Boucle','Pouce droit'],slide:'Tirer, glisser pour tourner',look:'Regarder',
  paused:'PAUSE',wave:'Manche',WAVE:'MANCHE ',left:'Nounours restants',health:'Santé',beaten:'Nounours vaincus',time:'Durée',hits:'% de précision',top:'Record, manche',
  better:'Nouveau record.',best:(w,n)=>'Record : manche '+w+', '+n+' nounours.',
  LEFT:n=>n+(n>1?' NOUNOURS RESTANTS':' NOUNOURS RESTANT'),RELOADING:'RECHARGEMENT',R:'R   RECHARGER',GIANT:'NOUNOURS CRS',JOIN:'ILS SE REGROUPENT',IN:' DANS '
 }
}
let tongue='en',W
function speak(l){
 tongue=l==='fr'?l:'en';W=WORDS[tongue];document.documentElement.lang=tongue
 document.querySelectorAll('[data-w]').forEach(b=>b.textContent=W[b.dataset.w])
 document.querySelectorAll('[data-l]').forEach(b=>b.ariaLabel=b.title=W[b.dataset.l])
 document.querySelectorAll('[data-lang]').forEach(b=>b.ariaPressed=b.dataset.lang===tongue)
}
{let l;try{l=localStorage.getItem('lang')}catch{}speak(l)}
