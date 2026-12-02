import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../assets/js/matches.js', import.meta.url), 'utf8');
const block = source.slice(source.indexOf('function setupSecurePlayerLinks('), source.indexOf('function activateApiMapNode('));

test('a stale Fraja card opens on click when its selected match enters the preparation window', () => {
  let ready = false, onClick, closed = 0;
  const opened = [], messages = [];
  const link = { dataset: { disabledReason: 'status_pending' }, closest: () => ({ dataset: { matchId: 'selected' } }) };
  const context = vm.createContext({ waitingMatchId: '', displayedMatches: { today: [{ matchId: 'selected' }], tomorrow: [] },
    matchIdentity: match => match.matchId,
    createMatchElement: () => ({ querySelector: () => ({
      getAttribute: () => ready ? 'https://medic.cymru/739184.html?match=123' : '#wait-modal',
      dataset: { disabledReason: 'upcoming' } }) }),
    document: { addEventListener: (_name, callback) => { onClick = callback; } },
    window: { closeWaitModal: () => { closed++; }, open: (...args) => opened.push(args),
      openWaitModal: message => messages.push(message) } });
  vm.runInContext(`${block};setupSecurePlayerLinks()`, context);
  const click = () => onClick({ preventDefault() {}, target: { closest: () => link } });
  click(); assert.equal(opened.length, 0); assert.match(messages[0], /بثلاثين دقيقة/);
  ready = true; click(); assert.equal(closed, 1);
  assert.deepEqual(opened[0], ['https://medic.cymru/739184.html?match=123', '_blank', 'noopener,noreferrer']);
});

test('Fraja closes the stale waiting dialog without removing the match details dialog', () => {
  let ready = false, closed = 0;
  const context = vm.createContext({ waitingMatchId: 'selected', displayedMatches: { today: [{ matchId: 'selected' }], tomorrow: [] },
    matchIdentity: match => match.matchId,
    createMatchElement: () => ({ querySelector: () => ready ? {} : null }),
    window: { closeWaitModal: () => { closed++; } } });
  vm.runInContext(block, context);
  context.refreshWaitingMatch(); assert.equal(closed, 0);
  ready = true; context.refreshWaitingMatch(); assert.equal(closed, 1);
  const render = source.slice(source.indexOf('function renderMatchCollections('), source.indexOf('let renderRequest ='));
  assert.match(render, /refreshWaitingMatch\(\)/);
  assert.match(render, /refreshMatchDialog\(\)/);
});
