import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { tasks } from '../src/tasks.js';
import { flip, sorted, replay, fresh, restore, record, restart, undo, unlocked } from '../src/core.js';
import { bfs, greedy } from '../scripts/generate.mjs';
const controls = JSON.parse(await readFile(new URL('../tasks.json',import.meta.url)));
test('Полный BFS: точные минимумы, все состояния, контрольные пути и разнообразие', () => {
  const maps = new Map();
  for (let n=3;n<=8;n++) {
    const map = bfs(n); maps.set(n,map);
    assert.equal(map.size, Array.from({length:n},(_,i)=>i+1).reduce((a,b)=>a*b,1));
    for (const {stack} of map.values()) for(let k=2;k<=n;k++) {
      const b = flip(stack,k);
      assert.deepEqual(b.slice(k),stack.slice(k));
      assert.deepEqual(b.slice(0,k),stack.slice(0,k).reverse());
      assert.deepEqual(flip(b,k),stack);
    }
  }
  assert.equal(new Set(tasks.map(t=>t.initial.join(''))).size,15);
  assert.deepEqual(tasks.map(t=>t.minimum),[1,2,3,3,4,4,5,5,6,6,7,7,8,8,9]);
  for (const t of controls) {
    assert.equal(maps.get(t.initial.length).get(t.initial.join('')).distance,t.minimum);
    assert.equal(t.solution.length,t.minimum);
    assert.ok(sorted(replay(t.initial,t.solution)));
    assert.deepEqual(tasks[t.id-1], {id:t.id,initial:t.initial,minimum:t.minimum});
  }
  assert.ok(tasks.filter(t=>greedy(t.initial)>t.minimum).length>=2);
  assert.ok(tasks.filter(t=>t.initial.at(-1)===t.initial.length).length<8);
});
test('Неразрешённые перевороты отклоняются', () => {
  for(const k of [0,1,4,2.5,null,'2']) assert.throws(()=>flip([3,2,1],k));
});
test('Первое оптимальное решение сразу даёт обе отметки и открывает следующее',()=>{
  const s=fresh(tasks), l=s.levels[0];
  assert.equal(l.revealed,false); assert.equal(unlocked(s,1),false);
  l.history=[3]; l.stack=replay(tasks[0].initial,l.history); record(l,tasks[0]);
  assert.equal(l.solved,true); assert.equal(l.optimal,true); assert.equal(l.revealed,true); assert.equal(unlocked(s,1),true);
});
test('Неоптимальный путь разрешает продвижение; перезапуск сохраняет рекорд и минимум',()=>{
  const s=fresh(tasks),l=s.levels[0]; l.history=[2,2,3]; l.stack=replay(tasks[0].initial,l.history); record(l,tasks[0]);
  assert.equal(l.best,3); assert.equal(l.optimal,false); assert.equal(unlocked(s,1),true);
  restart(l,tasks[0]); assert.deepEqual(l.stack,tasks[0].initial); assert.deepEqual(l.history,[]);
  assert.equal(l.best,3); assert.equal(l.solved,true); assert.equal(l.revealed,true);
  l.history=[3];l.stack=replay(tasks[0].initial,l.history);record(l,tasks[0]);assert.equal(l.best,1);assert.equal(l.optimal,true);
});
test('Отмена без штрафа; законченная попытка не меняется',()=>{
  const l=fresh(tasks).levels[1];l.stack=flip(l.stack,3);l.history=[3];
  assert.equal(undo(l),true);assert.deepEqual(l.stack,tasks[1].initial);assert.equal(l.history.length,0);
  l.history=controls[1].solution;l.stack=replay(tasks[1].initial,l.history);assert.equal(undo(l),false);
});
test('Сохранение, смена задания, восстановление и повреждённые записи',()=>{
  const s=fresh(tasks);s.levels[0].history=[2];s.levels[0].stack=flip(s.levels[0].stack,2);s.last=0;
  assert.deepEqual(restore(JSON.stringify(s),tasks),s);
  for(const raw of [null,'','{bad','null','{"version":99}','{}']) assert.deepEqual(restore(raw,tasks),fresh(tasks));
  s.levels[0].history=[99];s.levels[0].stack=[1,2,3];s.levels[0].best=-3;
  assert.deepEqual(restore(JSON.stringify(s),tasks),fresh(tasks));
  assert.equal(unlocked(fresh(tasks),14,true),true);assert.equal(fresh(tasks).levels[14].revealed,false);
});
test('Игровая сборка содержит только относительные пути и не содержит контрольных решений',async()=>{
  const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(!/(?:src|href)=["']\//.test(html));
  for (const resource of ['./style.css','./src/app.js','./src/tasks.js','./src/core.js']) {
    assert.ok(new URL(resource,'https://example.github.io/REPOSITORY/').pathname.startsWith('/REPOSITORY/'));
  }
  const gameData=await readFile(new URL('../src/tasks.js',import.meta.url),'utf8');
  assert.ok(!gameData.includes('"solution"'));
});
