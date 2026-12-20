import vm from 'node:vm';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const source = fs.readFileSync('ads.js', 'utf8');
function adapter(supported = true) {
  let callbacks = {}, destroyed = 0, loads = 0;
  const window = { tap: supported ? { createRewardedVideoAd(options) {
    assert.equal(options.orientation, 'portrait');
    assert.equal(options.adUnitId, '1065042');
    return { onClose(fn) { callbacks.close = fn; }, onError(fn) { callbacks.error = fn; },
      load() { loads++; return Promise.resolve(); }, show() { return Promise.resolve(); }, destroy() { destroyed++; } };
  } } : undefined };
  vm.runInNewContext(source, { window, setTimeout, clearTimeout });
  return { ads: window.NeonFlightAds, close: value => callbacks.close(value), error: value => callbacks.error(value), get destroyed() { return destroyed; }, get loads() { return loads; } };
}
const a = adapter();
const completed = a.ads.showRewarded('revive');
assert.equal(await a.ads.showRewarded('revive'), false, 'reject concurrent request');
a.close({ isEnded: true }); assert.equal(await completed, true);
a.close({ isEnded: true }); assert.equal(a.destroyed, 1, 'duplicate close is ignored');
const incomplete = a.ads.showRewarded('revive'); a.close({ isEnded: false }); assert.equal(await incomplete, false);
const unknown = a.ads.showRewarded('revive'); a.close(undefined); assert.equal(await unknown, false);
const noFill = a.ads.showRewarded('revive'); a.error({ errCode: '1004' }); assert.equal(await noFill, false);
assert.match(a.ads.lastError, /没有可用广告/);
assert.equal(await adapter(false).ads.showRewarded('revive'), false);

const html = fs.readFileSync('index.html', 'utf8');
const request = html.slice(html.indexOf('async function requestRewardedRevive()'), html.indexOf('function shieldBreak('));
const context = vm.createContext({ window: {}, Math });
vm.runInContext(`
let gameMode='solo', reviveCount=0, revivePending=false, state='gameover', runId=1;
const MAX_REVIVES=3;
const ui={revive:{},adStatus:{},gameOver:{classList:{remove(){}}}};
let enemies=[], bullets=[], shockwaves=[];
const player={x:0,y:0,shield:0}; const C={orange:'#fff'};
function emit(){} function tone(){}
${request}
globalThis.api={request:requestRewardedRevive, setAd(fn){window.NeonFlightAds={showRewarded:fn}},
setMode(value){gameMode=value}, die(){state='gameover'}, abandon(){runId++},
get count(){return reviveCount}, get state(){return state}};
`, context);
const api = context.api;
api.setAd(async () => false); await api.request(); assert.equal(api.count, 0);
api.setAd(async () => true);
for (let i = 1; i <= 3; i++) { api.die(); await api.request(); assert.equal(api.count, i); assert.equal(api.state, 'playing'); }
api.die(); await api.request(); assert.equal(api.count, 3); assert.equal(api.state, 'gameover');
// A new run cannot be revived by an old reward callback.
vm.runInContext(`let done; globalThis.waitForAd=new Promise(r=>done=r); globalThis.complete=()=>done(true);`, context);
// Reset the test run, keeping the same tested function implementation.
vm.runInContext('reviveCount=0; revivePending=false;', context);
api.setAd(() => context.waitForAd); const stale = api.request(); api.abandon(); context.complete(); await stale;
assert.equal(api.count, 0);
api.setMode('multiplayer'); api.setAd(async () => { throw Error('must not request an ad'); }); await api.request();
assert.equal(api.count, 0);
console.log('PASS: completed/early/duplicate/error/unsupported ads; 3 revives, fourth denied, failed ad does not count, stale callback and multiplayer guards.');
