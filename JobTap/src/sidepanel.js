// ===== 侧边栏交互 =====
const $ = (id) => document.getElementById(id);
const CFG_FIELDS = ['dsKey', 'resumeText', 'customGreeting', 'keyword', 'city', 'count'];

// ── 折叠 ──
document.querySelectorAll('.card-h[data-toggle]').forEach(h => {
  h.addEventListener('click', () => {
    const body = $(h.dataset.toggle);
    body.style.display = body.style.display === 'none' ? 'block' : 'none';
    h.classList.toggle('collapsed');
  });
});

// ── 载入配置 ──
const STORE_KEYS = CFG_FIELDS.concat(['resumeImage', 'jobType', 'companyScale']);
chrome.storage.local.get(STORE_KEYS, (d) => {
  CFG_FIELDS.forEach(f => { if (d[f] !== undefined && $(f)) $(f).value = d[f]; });
  if (d.resumeImage) showImg(d.resumeImage);
  if (d.jobType) { const r = document.querySelector('input[name="jobType"][value="' + d.jobType + '"]'); if (r) r.checked = true; }
  if (Array.isArray(d.companyScale)) d.companyScale.forEach(v => { const c = document.querySelector('input[name="companyScale"][value="' + v + '"]'); if (c) c.checked = true; });
});

function showImg(dataUrl) { $('imgPrev').innerHTML = '<img src="' + dataUrl + '">'; }

$('resumeImg').addEventListener('change', (e) => {
  const file = e.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => { showImg(ev.target.result); chrome.storage.local.set({ resumeImage: ev.target.result }); };
  reader.readAsDataURL(file);
});

// 收集单选/多选配置
function collectCheckCfg() {
  const jt = document.querySelector('input[name="jobType"]:checked');
  const cs = Array.from(document.querySelectorAll('input[name="companyScale"]:checked')).map(c => c.value);
  return { jobType: jt ? jt.value : 'any', companyScale: cs };
}

function collectCfgObj() {
  const obj = {};
  CFG_FIELDS.forEach(f => { const el = $(f); obj[f] = el.value.trim ? el.value.trim() : el.value; });
  Object.assign(obj, collectCheckCfg());
  return obj;
}

$('saveCfg').addEventListener('click', () => {
  chrome.storage.local.set(collectCfgObj(), () => { const s = $('saved'); s.style.display = 'inline'; setTimeout(() => s.style.display = 'none', 1500); });
});

function saveCfgSync() {
  return new Promise(res => { chrome.storage.local.set(collectCfgObj(), res); });
}

// ── 运行控制 ──
$('btnCollect').addEventListener('click', async () => {
  await saveCfgSync();
  if (!$('dsKey').value.trim()) return addLog('请先填 DeepSeek API Key', 'error');
  if (!$('keyword').value.trim()) return addLog('请先填岗位关键词', 'error');
  if (!$('resumeText').value.trim() && !$('customGreeting').value.trim()) return addLog('请至少填写「AI定制打招呼内容」或「自定义打招呼内容」中的一项', 'error');
  $('reviewCard').style.display = 'none';
  setRunning(true);
  chrome.runtime.sendMessage({ type: 'START_COLLECT' });
});

$('btnDeliver').addEventListener('click', () => {
  const ids = Array.from(document.querySelectorAll('.job-item:not(.skip) input:checked')).map(c => c.dataset.id);
  if (!ids.length) return addLog('请至少勾选一个岗位', 'error');
  setRunning(true);
  setDelivering(true);
  addLog('开始投递 ' + ids.length + ' 个岗位', 'info');
  // 自动滚动：日志卡片滚进视野，便于看进度
  const log = $('log');
  if (log) log.parentElement.parentElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  chrome.runtime.sendMessage({ type: 'START_DELIVER', jobIds: ids });
});

$('btnPause').addEventListener('click', () => {
  if ($('btnPause').textContent === '暂停') { $('btnPause').textContent = '继续'; chrome.runtime.sendMessage({ type: 'PAUSE' }); }
  else { $('btnPause').textContent = '暂停'; chrome.runtime.sendMessage({ type: 'RESUME' }); }
});
$('btnStop').addEventListener('click', () => { chrome.runtime.sendMessage({ type: 'STOP' }); setRunning(false); setDelivering(false); });

// 停止投递按钮：弹确认 → 立即停止
$('btnStopDeliver').addEventListener('click', () => {
  if (!confirm('确定要立即停止投递吗？已开始的当前岗位会跑完，未开始的岗位不再投递。')) return;
  addLog('用户点击停止投递...', 'warn');
  chrome.runtime.sendMessage({ type: 'STOP' });
  setDelivering(false);
});

$('btnReset').addEventListener('click', () => { chrome.runtime.sendMessage({ type: 'RESET' }); $('reviewCard').style.display = 'none'; setRunning(false); setDelivering(false); });
$('clearLog').addEventListener('click', () => { $('log').innerHTML = ''; });

$('selAll').addEventListener('change', (e) => {
  document.querySelectorAll('.job-item:not(.skip) input').forEach(c => c.checked = e.target.checked);
  updateCheckedCount();
});

// 实时统计勾选数量：勾选/取消任意岗位 → "全选匹配"旁的 (已选/总数) 实时更新
function updateCheckedCount() {
  const total = document.querySelectorAll('.job-item:not(.skip) input[type="checkbox"]').length;
  const checked = document.querySelectorAll('.job-item:not(.skip) input[type="checkbox"]:checked').length;
  $('checkedCount').textContent = '(' + checked + '/' + total + ')';
  const sa = $('selAll');
  if (sa && total > 0) sa.checked = (checked === total);
}
// 事件委托：单个 checkbox 变化时刷新
$('reviewList').addEventListener('change', (e) => {
  if (e.target && e.target.matches('.job-item input[type="checkbox"]')) updateCheckedCount();
});

function setRunning(running) {
  $('btnCollect').disabled = running;
  $('btnPause').disabled = !running;
  $('btnStop').disabled = !running;
  if (!running) $('btnPause').textContent = '暂停';
}
function setDelivering(delivering) {
  $('btnDeliver').disabled = delivering;
  $('btnStopDeliver').disabled = !delivering;
}

// ── 渲染审核列表 ──
function renderReview(screened) {
  const matched = screened.filter(j => j.match);
  const skipped = screened.filter(j => !j.match);
  $('reviewCount').textContent = '匹配 ' + matched.length + ' / ' + screened.length;
  let html = '';
  matched.forEach(j => {
    html += '<div class="job-item"><input type="checkbox" checked data-id="' + esc(j.id) + '">'
      + '<div class="job-main"><div class="job-title">' + esc(j.name) + '</div>'
      + '<div class="job-sub">' + esc(j.company) + salaryHtml(j.salary) + '</div>'
      + '<div class="job-reason m">✓ ' + esc(j.reason) + '</div></div></div>';
  });
  skipped.forEach(j => {
    html += '<div class="job-item skip"><input type="checkbox" disabled data-id="' + esc(j.id) + '">'
      + '<div class="job-main"><div class="job-title">' + esc(j.name) + '</div>'
      + '<div class="job-sub">' + esc(j.company) + salaryHtml(j.salary) + '</div>'
      + '<div class="job-reason s">✗ ' + esc(j.reason) + '</div></div></div>';
  });
  $('reviewList').innerHTML = html || '<div class="job-sub">无岗位</div>';
  $('reviewCard').style.display = 'block';
  updateCheckedCount();
}

// 薪资渲染：BOSS 用 kanzhun-mix 自定义字体反爬，textContent 是 PUA 乱码
// content script 已用 Canvas 把薪资渲染成 PNG data URL，这里直接用 <img> 显示
function salaryHtml(salary) {
  if (!salary) return '';
  if (salary.indexOf('data:image') === 0) return ' · <img class="salary-img" src="' + salary + '" alt="薪资">';
  return ' · ' + esc(salary);
}
function esc(s) { return (s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

// ── 消息接收 ──
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === 'LOG') addLog(msg.text, msg.level);
  if (msg.type === 'PROGRESS') $('progText').textContent = (msg.label ? msg.label + ' ' : '') + msg.cur + '/' + msg.total;
  if (msg.type === 'PHASE') {
    const map = { idle: '未开始', collecting: '收集中', screening: 'AI筛选中', review: '待审核', delivering: '投递中', done: '已完成' };
    $('phaseText').textContent = map[msg.phase] || msg.phase;
    if (msg.phase === 'review' || msg.phase === 'done' || msg.phase === 'idle') { setRunning(false); setDelivering(false); }
  }
  if (msg.type === 'SCREENED') renderReview(msg.screened);
  if (msg.type === 'DONE') { setRunning(false); setDelivering(false); $('progText').textContent = ''; }
});

function addLog(text, level) {
  level = level || 'info';
  const now = new Date();
  const t = [now.getHours(), now.getMinutes(), now.getSeconds()].map(n => String(n).padStart(2, '0')).join(':');
  const el = document.createElement('div');
  el.className = 'log-item ' + level;
  el.innerHTML = '<span class="log-time">[' + t + ']</span>' + esc(text);
  $('log').appendChild(el);
  $('log').scrollTop = $('log').scrollHeight;
}
