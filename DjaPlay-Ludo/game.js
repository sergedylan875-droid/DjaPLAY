(function () {
  'use strict';
  const E = window.LudoEngine;
  const NS = 'http://www.w3.org/2000/svg';
  const SIZE = 40;
  const board = document.getElementById('board');
  const state = { current: E.newGame(), moving: false };
  const cells = new Map(E.TRACK.map((cell, index) => [`${cell[0]},${cell[1]}`, index]));
  const safe = new Set(E.RULES.protectedPathIndices);
  const colors = Object.fromEntries(E.COLORS.map(color => [color.id, color.hex]));
  const names = Object.fromEntries(E.COLORS.map(color => [color.id, color.name]));
  const stars = [8,21,34,47];
  const homeCenter = { red:[300,300], blue:[300,300], yellow:[300,300], green:[300,300] };

  function el(tag, attrs={}, text) {
    const node = document.createElementNS(NS, tag);
    for (const [key,value] of Object.entries(attrs)) node.setAttribute(key, String(value));
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function rect(row,col,fill,cls='cell') {
    board.appendChild(el('rect',{x:col*SIZE,y:row*SIZE,width:SIZE,height:SIZE,fill,class:cls}));
  }
  function lineCell(row,col,fill,cls='cell') { rect(row,col,fill,cls); }

  function drawBoard() {
    board.replaceChildren();
    const defs=el('defs');
    for(const p of E.COLORS){
      const grad=el('linearGradient',{id:`shine-${p.id}`,x1:'0',y1:'0',x2:'0',y2:'1'});
      grad.append(el('stop',{offset:'0%','stop-color':'#ffffff','stop-opacity':'.38'}),el('stop',{offset:'100%','stop-color':'#000000','stop-opacity':'.12'}));
      defs.appendChild(grad);
    }
    board.appendChild(defs);
    const bases=[{id:'red',r:0,c:0},{id:'blue',r:0,c:9},{id:'yellow',r:9,c:9},{id:'green',r:9,c:0}];
    for(const base of bases){
      board.appendChild(el('rect',{x:base.c*SIZE,y:base.r*SIZE,width:6*SIZE,height:6*SIZE,fill:colors[base.id],class:'base-bg'}));
      board.appendChild(el('rect',{x:base.c*SIZE+28,y:base.r*SIZE+28,width:184,height:184,rx:4,class:'yard'}));
    }
    const drawn=new Set();
    const paint=(r,c,fill,cls='cell')=>{const key=`${r},${c}`;if(!drawn.has(key)){drawn.add(key);lineCell(r,c,fill,cls);}};
    E.TRACK.forEach((cell,index)=>{
      const [r,c]=cell;
      let fill=safe.has(index)?'#f3ead8':'#fffdf8';
      const start=E.COLORS.find(p=>p.start===index);
      if(start)fill=colors[start.id];
      paint(r,c,fill,'cell track-cell');
      if(stars.includes(index)&&!start)board.appendChild(el('text',{x:(c+.5)*SIZE,y:(r+.51)*SIZE,class:'star'},'★'));
      if(start)board.appendChild(el('text',{x:(c+.5)*SIZE,y:(r+.51)*SIZE,class:'star',fill:'#fff'},'★'));
    });
    for(const p of E.COLORS) for(const [r,c] of p.lane) paint(r,c,`url(#shine-${p.id})`,'cell '+`lane-${p.id}`);
    // The five home-lane squares are tinted solid so the finish path stays readable.
    for(const p of E.COLORS) for(const [r,c] of p.lane){
      const cell=board.querySelector(`rect[x="${c*SIZE}"][y="${r*SIZE}"]`);
      if(cell)cell.setAttribute('fill',({red:'#edb5b0',blue:'#b7d3e7',yellow:'#f4df9a',green:'#b7d8be'})[p.id]);
    }
    // Keep a fine physical-board grid on each playable square.
    for(const key of drawn){const [r,c]=key.split(',').map(Number);paint(r,c,'transparent','cell');}
    const gridSet=new Set([...drawn]);
    for(const key of gridSet){const [r,c]=key.split(',').map(Number);board.appendChild(el('rect',{x:c*SIZE,y:r*SIZE,width:SIZE,height:SIZE,fill:'none',class:'cell'}));}
    // Center arrival: four colored wedges meet in the middle of the board.
    const wedges=[
      {id:'red',points:'240,240 360,240 300,300'},
      {id:'blue',points:'360,240 360,360 300,300'},
      {id:'yellow',points:'360,360 240,360 300,300'},
      {id:'green',points:'240,360 240,240 300,300'}
    ];
    for(const w of wedges)board.appendChild(el('polygon',{points:w.points,fill:colors[w.id],stroke:'#766f62','stroke-width':1.3}));
    board.appendChild(el('circle',{cx:300,cy:300,r:7,fill:'#fffdf8',stroke:'#766f62','stroke-width':1}));
    for(const p of E.COLORS){
      for(const [r,c] of p.yardSlots){
        const cx=(c+.5)*SIZE,cy=(r+.5)*SIZE;
        board.appendChild(el('circle',{cx,cy,r:13,fill:'#fffdf8',class:'yard-slot',stroke:colors[p.id]}));
      }
    }
    drawPieces();
  }

  function positionFor(player,pawn){
    if(pawn.progress===-1){
      const slot=E.COLOR_BY_ID[player.id].yardSlots[Number(pawn.id.split('-')[1])-1];
      return [(slot[1]+.5)*SIZE,(slot[0]+.5)*SIZE,'base'];
    }
    if(pawn.progress===E.RULES.finishProgress){
      const finished=player.pawns.filter(item=>item.progress===E.RULES.finishProgress).findIndex(item=>item.id===pawn.id);
      const slots={red:[[-13,0],[-4,0],[5,0],[14,0]],blue:[[0,-13],[0,-4],[0,5],[0,14]],yellow:[[13,0],[4,0],[-5,0],[-14,0]],green:[[0,13],[0,4],[0,-5],[0,-14]]}[player.id];
      return [homeCenter[player.id][0]+slots[Math.max(0,finished)][0],homeCenter[player.id][1]+slots[Math.max(0,finished)][1],'finish'];
    }
    if(pawn.progress<=50){
      const [r,c]=E.TRACK[E.routeIndex(player.id,pawn.progress)];
      return [(c+.5)*SIZE,(r+.5)*SIZE,'track'];
    }
    const lane=E.COLOR_BY_ID[player.id].lane[pawn.progress-51];
    return [(lane[1]+.5)*SIZE,(lane[0]+.5)*SIZE,'lane'];
  }

  function drawPieces(){
    board.querySelectorAll('.piece').forEach(node=>node.remove());
    const current=state.current;
    const legal=new Set(E.legalMoves(current));
    const groups=new Map();
    for(const player of current.players)for(const pawn of player.pawns){
      const [x,y,zone]=positionFor(player,pawn);const key=`${x},${y}`;
      if(!groups.has(key))groups.set(key,[]);groups.get(key).push({player,pawn,x,y,zone});
    }
    for(const group of groups.values())group.forEach(({player,pawn,x,y,zone},index)=>{
      const shift=group.length>1?((index-(group.length-1)/2)*7):0;
      const g=el('g',{class:`piece${legal.has(pawn.id)?' movable':''}`,tabindex:legal.has(pawn.id)?'0':null,role:legal.has(pawn.id)?'button':null,'aria-label':`${names[player.id]}, pion ${pawn.id.split('-')[1]}${legal.has(pawn.id)?', déplacer':''}`,'data-pawn':pawn.id,transform:`translate(${x+shift} ${y})`});
      const r=zone==='base'?11:12;
      g.appendChild(el('circle',{cx:0,cy:0,r,fill:colors[player.id]}));
      g.appendChild(el('circle',{cx:0,cy:0,r,fill:`url(#shine-${player.id})`}));
      g.appendChild(el('ellipse',{cx:-3,cy:-4,rx:3.4,ry:2.1,class:'piece-shine'}));
      if(group.length>1)g.appendChild(el('text',{x:0,y:4,'text-anchor':'middle','font-size':'10','font-weight':'800',fill:'#fff'},String(index+1)));
      g.addEventListener('click',()=>choosePawn(pawn.id));
      g.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();choosePawn(pawn.id);}});
      board.appendChild(g);
    });
  }

  function renderPlayers(){
    const container=document.getElementById('players');container.replaceChildren();
    state.current.players.forEach(player=>{
      const row=document.createElement('div');row.className='player-row'+(player.id===E.activePlayer(state.current).id?' active':'');row.style.setProperty('--player-color',colors[player.id]);
      const swatch=document.createElement('span');swatch.className='player-swatch';swatch.style.background=colors[player.id];
      const label=document.createElement('strong');label.textContent=player.name+(player.won?' · Gagnant':'');
      const pips=document.createElement('span');pips.className='pips';
      for(const pawn of player.pawns){const pip=document.createElement('i');pip.className='pip'+(pawn.progress===56?' home':'');pip.setAttribute('aria-label',pawn.progress===56?'Au centre':'En jeu');pips.appendChild(pip);}
      const score=document.createElement('span');score.className='score';score.textContent=`${player.pawns.filter(p=>p.progress===56).length}/4`;
      row.append(swatch,label,pips,score);container.appendChild(row);
    });
  }

  function render(){
    const current=state.current,player=E.activePlayer(current),face=document.getElementById('die-face');
    face.textContent=current.die==null?'–':['','⚀','⚁','⚂','⚃','⚄','⚅'][current.die];
    document.getElementById('active-name').textContent=player.name;
    document.getElementById('active-token').style.background=colors[player.id];
    document.getElementById('turn-number').textContent=`TOUR ${current.round}`;
    document.getElementById('turn-hint').textContent=current.status==='finished'?'Partie terminée.':current.die==null?'Lance le dé pour jouer.':'Choisis un pion disponible.';
    document.getElementById('message').textContent=current.message;
    const canRoll=current.status!=='finished'&&current.die===null&&!state.moving;
    document.getElementById('roll').disabled=!canRoll;
    document.getElementById('die').disabled=!canRoll;
    document.getElementById('players').dataset.current=player.id;
    drawBoard();renderPlayers();
  }

  function rollDie(){
    if(state.moving||state.current.status==='finished'||state.current.die!==null)return;
    const result=1+Math.floor(Math.random()*6);
    state.current=E.roll(state.current,result);
    render();
  }
  function choosePawn(id){
    if(state.moving||!E.legalMoves(state.current).includes(id))return;
    state.current=E.move(state.current,id);state.moving=true;render();
    setTimeout(()=>{state.moving=false;render();},360);
  }
  document.getElementById('roll').addEventListener('click',rollDie);
  document.getElementById('die').addEventListener('click',rollDie);
  document.getElementById('new-game').addEventListener('click',()=>{state.current=E.newGame();state.moving=false;render();});
  document.getElementById('rules-toggle').addEventListener('click',event=>{
    const extra=document.getElementById('rules-extra');extra.hidden=!extra.hidden;
    event.currentTarget.textContent=extra.hidden?'Afficher toutes les règles':'Masquer les règles';
  });
  render();
})();