(function (root) {
  'use strict';

  const COLORS = [
    { id: 'red', name: 'Rouge', hex: '#cf3940', start: 0, lane: [[7,1],[7,2],[7,3],[7,4],[7,5]], yardSlots: [[2,2],[2,4],[4,2],[4,4]] },
    { id: 'blue', name: 'Bleu', hex: '#2878b9', start: 13, lane: [[1,7],[2,7],[3,7],[4,7],[5,7]], yardSlots: [[2,10],[2,12],[4,10],[4,12]] },
    { id: 'yellow', name: 'Jaune', hex: '#edc340', start: 26, lane: [[7,13],[7,12],[7,11],[7,10],[7,9]], yardSlots: [[10,10],[10,12],[12,10],[12,12]] },
    { id: 'green', name: 'Vert', hex: '#2e9357', start: 39, lane: [[13,7],[12,7],[11,7],[10,7],[9,7]], yardSlots: [[10,2],[10,4],[12,2],[12,4]] }
  ];

  const RULES = Object.freeze({ players: 4, pawnsPerPlayer: 4, sixToLeaveBase: true, sixBonusRoll: true, captureBonusRoll: true, consecutiveSixesLimit: 3, exactRollToFinish: true, protectedPathIndices: [0, 8, 13, 21, 26, 34, 39, 47], finishProgress: 56 });

  function makeTrack() {
    const cells = [];
    for (let c = 1; c <= 5; c++) cells.push([6,c]);
    for (let r = 5; r >= 0; r--) cells.push([r,6]);
    cells.push([0,7],[0,8]);
    for (let r = 1; r <= 5; r++) cells.push([r,8]);
    for (let c = 9; c <= 14; c++) cells.push([6,c]);
    cells.push([7,14],[8,14]);
    for (let c = 13; c >= 9; c--) cells.push([8,c]);
    for (let r = 9; r <= 14; r++) cells.push([r,8]);
    cells.push([14,7],[14,6]);
    for (let r = 13; r >= 9; r--) cells.push([r,6]);
    for (let c = 5; c >= 0; c--) cells.push([8,c]);
    cells.push([7,0],[6,0]);
    if (cells.length !== 52) throw new Error('Le parcours doit comporter 52 cases.');
    return cells;
  }

  const TRACK = makeTrack();
  const COLOR_BY_ID = Object.fromEntries(COLORS.map(color => [color.id, color]));

  function newGame() {
    return {
      players: COLORS.map(color => ({ id: color.id, name: color.name, pawns: Array.from({length: 4}, (_, index) => ({ id: `${color.id}-${index + 1}`, progress: -1 })), won: false })),
      turn: 0, round: 1, die: null, consecutiveSixes: 0, status: 'ready', message: 'La partie peut commencer.'
    };
  }

  function copy(state) { return JSON.parse(JSON.stringify(state)); }
  function activePlayer(state) { return state.players[state.turn]; }
  function routeIndex(playerId, progress) { return (COLOR_BY_ID[playerId].start + progress) % TRACK.length; }

  function legalMoves(state) {
    const player = activePlayer(state);
    if (!player || state.die == null || player.won) return [];
    return player.pawns.filter(pawn => {
      if (pawn.progress === -1) return state.die === 6;
      return pawn.progress < RULES.finishProgress && pawn.progress + state.die <= RULES.finishProgress;
    }).map(pawn => pawn.id);
  }

  function advanceTurn(state) {
    const current = state.turn;
    for (let offset = 1; offset <= state.players.length; offset++) {
      const next = (current + offset) % state.players.length;
      if (!state.players[next].won) {
        if (next <= current) state.round += 1;
        state.turn = next;
        state.consecutiveSixes = 0;
        return;
      }
    }
  }

  function roll(state, value) {
    if (!Number.isInteger(value) || value < 1 || value > 6) throw new Error('Le dé doit indiquer un nombre de 1 à 6.');
    if (state.status === 'finished') throw new Error('La partie est terminée.');
    if (state.die !== null) throw new Error('Déplace un pion avant de relancer.');
    const next = copy(state);
    next.status = 'playing';
    if (value === 6 && next.consecutiveSixes === 2) {
      next.consecutiveSixes = 0;
      next.die = null;
      next.message = `Trois 6 de suite pour ${activePlayer(next).name} : le tour est annulé.`;
      advanceTurn(next);
      return next;
    }
    next.consecutiveSixes = value === 6 ? next.consecutiveSixes + 1 : 0;
    next.die = value;
    const moves = legalMoves(next);
    if (!moves.length) {
      const name = activePlayer(next).name;
      next.die = null;
      if (value !== 6) {
        next.message = `${name} ne peut pas jouer avec ${value}.`;
        advanceTurn(next);
      } else {
        next.message = `${name} n’a pas de déplacement possible. Le 6 lui donne un nouveau lancer.`;
      }
    } else {
      next.message = moves.length === 1 ? `${activePlayer(next).name}, déplace le pion qui clignote.` : `${activePlayer(next).name}, choisis un pion à déplacer.`;
    }
    return next;
  }

  function move(state, pawnId) {
    const allowed = legalMoves(state);
    if (!allowed.includes(pawnId)) throw new Error('Ce pion ne peut pas avancer avec le résultat du dé.');
    const next = copy(state);
    const player = activePlayer(next);
    const pawn = player.pawns.find(item => item.id === pawnId);
    pawn.progress = pawn.progress === -1 ? 0 : pawn.progress + next.die;
    const finished = pawn.progress === RULES.finishProgress;
    let captured = 0;
    if (pawn.progress <= 50) {
      const landingIndex = routeIndex(player.id, pawn.progress);
      if (!RULES.protectedPathIndices.includes(landingIndex)) {
        for (const opponent of next.players) {
          if (opponent.id === player.id || opponent.won) continue;
          for (const otherPawn of opponent.pawns) {
            if (otherPawn.progress >= 0 && otherPawn.progress <= 50 && routeIndex(opponent.id, otherPawn.progress) === landingIndex) {
              otherPawn.progress = -1;
              captured++;
            }
          }
        }
      }
    }
    const rolledSix = next.die === 6;
    next.die = null;
    if (player.pawns.every(item => item.progress === RULES.finishProgress)) {
      player.won = true;
      next.status = 'finished';
      next.message = `Bravo ${player.name} ! Ses quatre pions sont au centre. Partie terminée.`;
      return next;
    }
    const reasons = [];
    if (captured) reasons.push(`${captured} pion${captured > 1 ? 's' : ''} renvoyé${captured > 1 ? 's' : ''} à la base`);
    if (finished) reasons.push('un pion rejoint le centre');
    if (rolledSix) reasons.push('le 6 donne un lancer supplémentaire');
    if (captured || rolledSix) {
      next.message = `${player.name} : ${reasons.join(' ; ')}.`;
    } else {
      next.message = reasons.length ? `${player.name} : ${reasons.join(' ; ')}.` : `${player.name} a avancé. À ${next.players[(next.turn + 1) % 4].name} de jouer.`;
      advanceTurn(next);
    }
    return next;
  }

  const api = { COLORS, COLOR_BY_ID, RULES, TRACK, newGame, activePlayer, legalMoves, routeIndex, roll, move };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.LudoEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);