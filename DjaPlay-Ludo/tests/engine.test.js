const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../engine.js');

test('le parcours commun compte 52 cases distinctes', () => {
  assert.equal(E.TRACK.length, 52);
  assert.equal(new Set(E.TRACK.map(cell => cell.join(','))).size, 52);
});

test('un pion ne sort de sa base qu’avec un six', () => {
  const initial = E.newGame();
  const rolled = E.roll(initial, 5);
  assert.deepEqual(E.legalMoves(rolled), []);
  const six = E.roll(E.newGame(), 6);
  assert.deepEqual(E.legalMoves(six), ['red-1','red-2','red-3','red-4']);
  const moved = E.move(six,'red-1');
  assert.equal(moved.players[0].pawns[0].progress, 0);
  assert.equal(moved.turn, 0);
  assert.equal(moved.die, null);
});

test('un lancer sans coup passe au joueur suivant, sauf un six qui relance', () => {
  let state = E.newGame();
  state = E.roll(state, 3);
  assert.equal(state.turn, 1);
  assert.equal(state.die, null);
  state = E.roll(E.newGame(), 6);
  state = E.move(state,'red-1');
  assert.equal(state.turn, 0);
  assert.equal(state.die, null);
});

test('trois six consécutifs annulent le tour', () => {
  let state = E.newGame();
  state = E.roll(state, 6);
  state = E.move(state,'red-1');
  state = E.roll(state, 6);
  state = E.move(state,'red-1');
  state = E.roll(state, 6);
  assert.equal(state.turn, 1);
  assert.equal(state.players[0].pawns[0].progress, 6);
  assert.match(state.message, /Trois 6/);
});

test('une capture renvoie le pion adverse à la base et donne un lancer', () => {
  let state=E.newGame();
  state.players[0].pawns[0].progress=4;
  state.players[1].pawns[0].progress=44;
  // Red advances to track index 5, where blue is placed.
  state.die=1;
  state=E.move(state,'red-1');
  assert.equal(state.players[1].pawns[0].progress,-1);
  assert.equal(state.turn,0);
  assert.equal(state.die,null);
  assert.match(state.message,/renvoyé/);
});

test('les cases protégées empêchent les captures', () => {
  let state=E.newGame();
  state.players[0].pawns[0].progress=7;
  state.players[1].pawns[0].progress=47;
  state.die=1;
  state=E.move(state,'red-1');
  assert.equal(state.players[1].pawns[0].progress,47);
  assert.equal(state.turn,1);
});

test('un résultat trop grand ne peut pas finir le parcours', () => {
  let state=E.newGame();
  state.players[0].pawns[0].progress=55;
  state.die=2;
  assert.deepEqual(E.legalMoves(state),[]);
});

test('un pion atteint le centre sur le compte exact', () => {
  let state=E.newGame();
  state.players[0].pawns[0].progress=54;
  state.die=2;
  state=E.move(state,'red-1');
  assert.equal(state.players[0].pawns[0].progress,56);
  assert.equal(state.players[0].won,false);
});

test('la partie se termine quand les quatre pions sont au centre', () => {
  let state=E.newGame();
  state.players[0].pawns.forEach(pawn=>pawn.progress=56);
  state.players[0].pawns[0].progress=55;
  state.die=1;
  state=E.move(state,'red-1');
  assert.equal(state.players[0].won,true);
  assert.equal(state.status,'finished');
});