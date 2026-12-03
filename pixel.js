// Original 16-by-16 arcade mascots, drawn on a pixel grid with crisp SVG edges.
const art={
  duck:{colors:{K:'#30334b',C:'#fff3bc',Y:'#f2cf64',L:'#fff9dc',O:'#ef924c',T:'#b45a3e',B:'#70c5be',D:'#3d8c95',P:'#f6a8a2'},rows:[
    '................','......KKKK......','.....KCCCCK.....','....KCCCCCCK....','...KCLLCCCCCK...','...KCLLCKCCCK...','...KCCCCKCCOKKK.','...KCPCCCCOOOTK.','....KCCCCKOOOK..','.....KKKKKKKK...','....KYYYYYBK....','...KYYYYYBDDK...','...KYYYYYYYYK...','....KYYYYYYK....','.....KKKKKK.....','.....O...O......']},
  star:{colors:{K:'#43374d',Y:'#ffd86a',L:'#fff6bf',D:'#e6a34e',P:'#f39aa7',M:'#733c54'},rows:[
    '.......K........','......KYK.......','......KYK.......','.....KYYYK......','KKKKKYYYYYKKKKK.','KYYYLLYYYYYYYYK.','.KYYYYYYYYYYYK..','..KYYKYYYKYYK...','...KYYYYYYYK....','....KYPMPYK.....','....KYYYYYK.....','...KY YKY YK...'.replace(/ /g,'Y'),'...KYK...KYK....','..KDK.....KDK...','..KKK.....KKK...','................']},
  fox:{colors:{K:'#3b3046',O:'#f1985e',D:'#c66c49',L:'#ffedd5',I:'#f4b3a8',T:'#6ac5ba',B:'#4194a2',P:'#f5a2a9'},rows:[
    '..KK.......KK...','..KOK.....KOK...','..KIOK...KOIK...','..KOOOKKKOOOK...','..KOOOOOOOOOK...','.KLOOOOOOOOOLK..','.KLOOLOL LOOOLK..'.replace(/ /g,'O'),'.KLOKLOKOO KOLK..'.replace(/ /g,'O'),'.KLLLLLLLLLLLK..','..KPLLK KLLPK...'.replace(/ /g,'L'),'...KLLLLLLLK....','....KKKKKKK.....','.....KTTTK......','....KTTBTTK.....','....KKKKKKK.....','................']},
  robot:{colors:{K:'#2c3858',B:'#6d9ee3',C:'#a9d1ff',D:'#354861',W:'#b7f3e8',G:'#79d0af',P:'#f49db1',L:'#e7f5ff'},rows:[
    '.......K........','......KPK.......','.......K........','....KKKKKKK.....','...KBBBBBBBK....','..KBCCCCCCCBK...','..KBCDDDDDCBK...','..KBCDW DWCBK...'.replace(/ /g,'D'),'..KBCDDDDDCBK...','..KBCCCCCCCBK...','...KKKKKKKKK....','.....KBBBK......','....KBGPLBK.....','....KBBBBBK.....','....KKKKKKK.....','................']},
  sprout:{colors:{K:'#35494f',G:'#74c177',L:'#b5e58d',D:'#4e9c68',P:'#eeabc8',H:'#ffe2e8',J:'#d96c9f',W:'#fff8f0'},rows:[
    '..KKK.......KK..','.KLLLKK...KKLLK.','.KLGLLK..KLLGLK.','..KLLGKKKLGLK..','...KKLLLKKKK....','.....KLGK.......','......KGK.......','......KGK.......','...KKKKKKKKK....','...KHHHPPPPK....','...KPPPPPPPK....','...KPKPPPKPK....','....KPHJHPK.....','....KPPPPPK.....','.....KKKKK......','................']},
  flame:{colors:{K:'#563442',O:'#ef754b',Y:'#ffc45b',L:'#fff0ac',D:'#d84d48',P:'#f2a5a8'},rows:[
    '........K.......','.......KOK......','......KOOOK.....','..K...KOOOK.....','.KOK.KOOOOK.....','.KOOKOOOYOK.....','.KOOOOOYYOOK....','..KOOOYYYYOOK...','..KOOYYYYYYOK...','..KOYLKYYKLOK...','..KOYYYYYYYOK...','...KYPYKYPOK....','...KYYYYYYYK....','....KYYYYYK.....','.....KKKKK......','................']},
  trophy:{colors:{K:'#49404c',Y:'#facb5e',L:'#fff1a2',O:'#dd943f',W:'#fef6d0',P:'#f2a5ba'},rows:[
    '................','..KKKKKKKKKKKK..','..KYKLLLLLLKYK..','..KYKLYYYYYKYK..','..KOKLYYYYYKOK..','...KKLYYYYYKK...','....KLYYYYYK....','....KYYYYYYK....','.....KYYYYK.....','......KKKK......','......KYYK......','......KYYK......','....KKYYYYKK....','....KOOOOOOK....','....KKKKKKKK....','................']}
};
export const categorySprites=['duck','star','fox','robot','sprout','flame'];
export function sprite(name,cls='pixel-sprite'){
  const a=art[name]||art.star;
  const paths=Object.entries(a.colors).map(([code,color])=>{let d='';a.rows.forEach((row,y)=>{for(let x=0;x<row.length;){if(row[x]!==code){x++;continue;}const start=x;while(row[x]===code)x++;d+=`M${start} ${y}h${x-start}v1H${start}z`;}});return d?`<path fill="${color}" d="${d}"/>`:'';}).join('');
  return `<svg class="${cls}" aria-hidden="true" focusable="false" viewBox="0 0 16 16" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg">${paths}</svg>`;
}
