import { tasks } from './tasks.js';
import { KEY, fresh, restore, flip, sorted, unlocked, record, restart, undo } from './core.js';
import { pancakes, turns } from './ru.js';
const $ = id => document.getElementById(id);
let state;
try { state = restore(localStorage.getItem(KEY), tasks); } catch { state = fresh(tasks); }
let teacher = false, busy = false, selected = null, hovered = null;
// Reopening an order selected in teacher mode must not make it permanently open.
if (!unlocked(state, state.last)) state.last = state.levels.findIndex((l,i) => unlocked(state,i) && !l.solved);
if (state.last < 0) state.last = 0;
const current = () => state.levels[state.last];
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); $('save-note').textContent = 'Прогресс сохраняется в этом браузере автоматически.'; }
  catch { $('save-note').textContent = 'Браузер не разрешил сохранение. Игра работает, но после закрытия прогресс может потеряться.'; }
}
function preview() {
  const k = selected ?? hovered;
  [...$('stack').children].forEach((el,i) => { el.classList.toggle('preview', k !== null && i < k); el.classList.toggle('selected', selected === i+1); });
}
function render() {
  const t = tasks[state.last], l = current(), done = sorted(l.stack);
  $('teacher').setAttribute('aria-pressed', String(teacher));
  $('levels').replaceChildren(...tasks.map((task,i) => {
    const level = state.levels[i], b = document.createElement('button');
    b.className = 'level' + (i === state.last ? ' active' : '');
    b.disabled = busy || !unlocked(state, i, teacher);
    b.setAttribute('aria-label', `Задание ${i+1}. ${level.solved ? 'Стопка собрана' : 'Ещё не собрано'}. ${level.optimal ? 'Кратчайший путь найден' : 'Кратчайший путь не найден'}${!unlocked(state,i,teacher) ? '. Закрыто' : ''}`);
    if (i === state.last) b.setAttribute('aria-current', 'step');
    b.innerHTML = `<span>${i+1}</span><span class="marks" aria-hidden="true"><span class="${level.solved?'':'missing'}">✓</span><span class="${level.optimal?'':'missing'}">★</span></span>`;
    b.onclick = () => { if (busy || !unlocked(state,i,teacher)) return; state.last = i; selected = hovered = null; save(); render(); $('level-title').focus(); };
    return b;
  }));
  $('level-label').textContent = `ЗАКАЗ ${String(t.id).padStart(2,'0')} / 15`;
  $('level-title').textContent = done ? 'Стопка готова!' : 'Собери стопку';
  $('level-title').tabIndex = -1;
  $('size-label').textContent = pancakes(t.initial.length);
  $('stack').replaceChildren(...l.stack.map((v,i) => {
    const b = document.createElement('button'); b.className = 'pancake-row'; b.dataset.size = v;
    b.style.setProperty('--width', `${25+v/t.initial.length*67}%`);
    b.innerHTML = `<span class="pancake"><span class="pancake-number">${v}</span></span>
      <svg class="spatula" viewBox="0 0 196 64" aria-hidden="true" focusable="false">
        <path d="M69 27h47v10H69z" fill="#9baeb4" stroke="#5d737c" stroke-width="2"/>
        <path d="M16 13h49c8 0 15 6 18 14l3 5-3 5c-3 8-10 14-18 14H16c-7 0-11-5-11-12V25c0-7 4-12 11-12z" fill="#d5e1e5" stroke="#5d737c" stroke-width="2.5"/>
        <path d="M17 17h45" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
        <g stroke="#81969e" stroke-width="4" stroke-linecap="round"><path d="M24 24v16"/><path d="M38 24v16"/><path d="M52 24v16"/><path d="M66 26v12"/></g>
        <rect x="110" y="23" width="79" height="18" rx="8" fill="#a86537" stroke="#653a24" stroke-width="2.5"/>
        <path d="M119 27h49" stroke="#d9985c" stroke-width="2" stroke-linecap="round"/>
        <circle cx="178" cy="32" r="3" fill="#fff8e9" stroke="#653a24" stroke-width="1.5"/>
      </svg>`;
    b.disabled = busy || done || i === 0;
    b.setAttribute('aria-label', i === 0 ? `Блин размера ${v}, самый верхний` : `Блин размера ${v}. Выбрать верхние ${pancakes(i+1)}`);
    b.setAttribute('aria-pressed', String(selected === i+1));
    b.onclick = () => { if (busy || done || i === 0) return; selected = i+1; preview(); [...$('stack').children].forEach((el,j) => el.setAttribute('aria-pressed',String(j+1===selected))); updateControls(); };
    b.onpointerenter = e => { if (e.pointerType === 'mouse' && !busy && !done && i>0) { hovered = i+1; preview(); } };
    b.onpointerleave = () => { hovered = null; preview(); };
    return b;
  }));
  $('moves').textContent = l.history.length; $('best').textContent = l.best ?? '—';
  $('minimum').hidden = !l.revealed;
  $('minimum').textContent = l.revealed ? `Кратчайший путь: ${turns(t.minimum)}` : '';
  $('history').replaceChildren(...l.history.map(k => { const li = document.createElement('li'); li.textContent = `Перевернуть верхние ${pancakes(k)}`; return li; }));
  $('empty-history').hidden = l.history.length > 0;
  $('history').scrollTop = $('history').scrollHeight;
  $('tip').hidden = state.last !== 0 || done;
  const result = $('result'); result.replaceChildren(); result.hidden = !done;
  if (done) {
    const optimal = l.history.length === t.minimum;
    result.className = 'result' + (optimal ? ' optimal' : '');
    const title = document.createElement('strong'); title.textContent = optimal ? '★ Кратчайший путь найден!' : '✓ Стопка собрана!'; result.append(title);
    const p = document.createElement('p'); p.textContent = optimal ? `${turns(l.history.length)} — кратчайший путь найден!` : `Готово! Ты справился за ${turns(l.history.length)}. Эту стопку можно собрать за ${turns(t.minimum)}. Попробуешь найти кратчайший путь?`; result.append(p);
    const retry = document.createElement('button'); retry.textContent = optimal ? 'Ещё раз' : 'Попробовать короче'; retry.onclick = startAgain; result.append(retry);
    if (state.last < tasks.length-1) { const next = document.createElement('button'); next.className = 'primary'; next.textContent = 'Следующее задание'; next.onclick = () => { if(busy) return; state.last++; selected = hovered = null; save(); render(); $('level-title').focus(); }; result.append(next); }
    else { const p = document.createElement('p'); p.textContent = 'Последний заказ готов. Возвращайся к другим стопкам за звёздами!'; result.append(p); }
  }
  $('total').textContent = `Собрано ${state.levels.filter(x=>x.solved).length}/15 · ★ ${state.levels.filter(x=>x.optimal).length}/15`;
  updateControls(); preview();
}
function updateControls() {
  const done = sorted(current().stack);
  $('flip').disabled = busy || done || selected === null;
  $('undo').disabled = busy || done || current().history.length === 0;
  $('restart').disabled = busy;
  $('teacher').disabled = busy; $('settings').disabled = busy;
  $('selection').textContent = busy ? 'Переворачиваем…' : done ? 'Заказ выполнен. Можно попробовать ещё раз!' : selected ? `Перевернуть верхние ${pancakes(selected)}` : 'Выбери блин, под который поставить лопаточку';
}
async function performFlip() {
  if (busy || selected === null || sorted(current().stack)) return;
  const k = selected, l = current(); busy = true; hovered = null;
  updateControls();
  document.querySelectorAll('.level,.pancake-row').forEach(el => el.disabled = true);
  const rows = [...$('stack').children], reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const height = rows[0].getBoundingClientRect().height;
  // One rigid group rotates about its centre. Its layout height stays unchanged,
  // so every row below the spatula remains exactly where it was.
  const group = document.createElement('div');
  group.className = 'flip-group';
  group.style.height = `${k * height}px`;
  group.append(...rows.slice(0,k));
  $('stack').replaceChildren(group, ...rows.slice(k));
  const timing = {duration:reduced ? 60 : 660,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'};
  const animations = [];
  try {
    animations.push(group.animate(reduced ? [{opacity:1},{opacity:.6},{opacity:1}] : [
      {transform:'perspective(1000px) translateY(0) rotateX(0deg)',offset:0},
      {transform:'perspective(1000px) translateY(-18px) rotateX(90deg)',offset:.5},
      {transform:'perspective(1000px) translateY(0) rotateX(180deg)',offset:1}
    ], timing));
    if (!reduced) for (const row of rows.slice(0,k)) {
      // Counter-rotate only the label; the pancakes themselves turn as a block.
      animations.push(row.querySelector('.pancake-number').animate([
        {transform:'rotateX(0deg)'}, {transform:'rotateX(-180deg)'}
      ], timing));
    }
    await Promise.all(animations.map(a => a.finished));
  }
  catch { /* An interrupted/unavailable animation still commits exactly one move. */ }
  finally {
    // Exactly one state mutation per animation. No navigation can race this commit.
    l.stack = flip(l.stack,k); l.history.push(k); record(l,tasks[state.last]);
    animations.forEach(a=>a.cancel()); selected = hovered = null; busy = false; save(); render();
    if (sorted(l.stack)) $('result').querySelector('button').focus();
    else rows.length && $('stack').children[1].focus();
  }
}
function startAgain() { if (busy) return; restart(current(), tasks[state.last]); selected = hovered = null; save(); render(); $('stack').children[1].focus(); }
$('flip').onclick = performFlip;
$('undo').onclick = () => { if(busy) return; undo(current()); selected = hovered = null; save(); render(); };
$('restart').onclick = startAgain;
$('teacher').onclick = () => { if(busy) return; teacher = !teacher; if(!unlocked(state,state.last,teacher)) state.last = 0; selected = hovered = null; save(); render(); };
$('settings').onclick = () => { if(!busy) $('settings-dialog').showModal(); };
$('reset').onclick = () => $('confirm-dialog').showModal();
$('cancel-reset').onclick = () => $('confirm-dialog').close();
$('confirm-reset').onclick = () => { if(busy) return; state = fresh(tasks); teacher = false; selected = hovered = null; save(); $('confirm-dialog').close(); $('settings-dialog').close(); render(); };
render(); save();
