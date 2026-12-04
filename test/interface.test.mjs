// DOM harness tests event wiring/state races. It does not replace visual browser QA.
import test from 'node:test';
import assert from 'node:assert/strict';
class Element {
  constructor(){this.children=[];this.attrs={};this.style={setProperty(){}};this.dataset={};this.hidden=false;this.disabled=false;this.className='';this.textContent='';this.classList={toggle(){}};}
  set innerHTML(v){this.html=v;}
  setAttribute(k,v){this.attrs[k]=v;}
  replaceChildren(...v){this.children=v;}
  append(...v){this.children.push(...v);}
  focus(){}
  getBoundingClientRect(){return {height:44};}
  animate(){return {finished:new Promise(r=>setTimeout(r,5)),cancel(){}};}
  querySelector(selector){return selector === '.pancake-number' ? (this.number ??= new Element()) : this.children.find(x=>x.onclick);}
  showModal(){this.open=true;}
  close(){this.open=false;}
}
test('Интерфейс: скрытый минимум, выбор без хода, гонки, отметки, переходы и сброс',async()=>{
  const ids=new Map(), get=id=>{if(!ids.has(id))ids.set(id,new Element());return ids.get(id);};
  globalThis.document={getElementById:get,createElement:()=>new Element(),querySelectorAll:()=>[...get('levels').children,...get('stack').children]};
  const storage=new Map();globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
  globalThis.matchMedia=()=>({matches:false});
  await import('../src/app.js');
  assert.equal(get('minimum').hidden,true);assert.equal(get('minimum').textContent,'');
  assert.equal(get('size-label').textContent,'3 блина');
  get('stack').children[1].onclick();assert.equal(get('moves').textContent,0);
  assert.equal(get('selection').textContent,'Перевернуть верхние 2 блина');
  assert.match(get('stack').children[1].attrs['aria-label'],/верхние 2 блина$/);
  const pending=get('flip').onclick();
  const turning=get('stack').children[0];
  assert.equal(turning.className,'flip-group');
  assert.deepEqual(turning.children.map(x=>x.dataset.size),[3,2]);
  assert.equal(get('stack').children[1].dataset.size,1);
  // Calls directly model queued/rapid events despite disabled UI controls.
  get('flip').onclick();get('restart').onclick();get('teacher').onclick();
  assert.equal(get('levels').children[0].disabled,true);
  await pending;assert.equal(get('moves').textContent,1);assert.equal(get('flip').disabled,true);
  assert.equal(get('history').children[0].textContent,'Перевернуть верхние 2 блина');
  assert.equal(get('minimum').textContent,'');
  get('undo').onclick();assert.equal(get('moves').textContent,0);
  assert.deepEqual(get('stack').children.map(x=>x.dataset.size),[3,2,1]);
  // Nonoptimal first solution: two cancelling flips followed by the full flip.
  for(const k of [2,2,3]){get('stack').children[k-1].onclick();await get('flip').onclick();}
  assert.equal(get('minimum').hidden,false);assert.equal(get('best').textContent,3);
  assert.equal(get('minimum').textContent,'Кратчайший путь: 1 переворот');
  assert.match(get('result').children[1].textContent,/за 3 переворота/);
  assert.equal(get('levels').children[1].disabled,false);
  get('result').children[2].onclick();assert.equal(get('moves').textContent,0);assert.equal(get('best').textContent,3);
  get('stack').children[2].onclick();await get('flip').onclick();
  assert.equal(get('best').textContent,1);assert.match(get('levels').children[0].attrs['aria-label'],/Кратчайший путь найден/);
  assert.equal(get('result').children[1].textContent,'1 переворот — кратчайший путь найден!');
  get('result').children[3].onclick();assert.equal(get('minimum').hidden,true);assert.equal(get('minimum').textContent,'');
  get('teacher').onclick();assert.equal(get('levels').children[14].disabled,false);
  get('levels').children[14].onclick();assert.equal(get('minimum').textContent,'');
  get('teacher').onclick();assert.equal(get('levels').children[14].disabled,true);
  get('settings').onclick();get('reset').onclick();assert.equal(get('confirm-dialog').open,true);
  get('cancel-reset').onclick();assert.equal(get('best').textContent,1);
  get('reset').onclick();get('confirm-reset').onclick();assert.equal(get('best').textContent,'—');assert.equal(get('minimum').textContent,'');
});
