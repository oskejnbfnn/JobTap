// ===== 搜索页 content script：收集岗位 + 建立联系（立即沟通→继续沟通跳聊天页）=====
(function () {
  if (window.__bossToudiSearch) return;
  window.__bossToudiSearch = true;

  const sleep = (ms) => new Promise(r => setTimeout(r, ms));

  function getCards() { return Array.from(document.querySelectorAll(SELECTORS.jobs.jobCard)); }

  // ── kanzhun-mix 字体反爬：BOSS 薪资用 PUA 自定义字体渲染，textContent 是乱码 ──
  // 解决：用 Canvas fillText 把薪资渲染成 PNG data URL，回传给 sidepanel 用 <img> 显示
  const KANZHUD_FONT_CACHE = { name: null, loading: null };
  async function ensureKanzhunFont() {
    if (KANZHUD_FONT_CACHE.name) return KANZHUD_FONT_CACHE.name;
    if (KANZHUD_FONT_CACHE.loading) return KANZHUD_FONT_CACHE.loading;
    KANZHUD_FONT_CACHE.loading = (async () => {
      // 1. 找一个含 kanzhun 字体的可见薪资元素，取它的 font-family
      const cands = document.querySelectorAll('.salary, .job-salary, [class*="salary"]');
      let fontName = '';
      for (const el of cands) {
        const ff = getComputedStyle(el).fontFamily || '';
        const m = ff.match(/"?([A-Za-z][\w-]*kanzhun[\w-]*)"?\s*,?/i);
        if (m) { fontName = m[1]; break; }
        // 兜底：BOSS 用 "kanzhun-mix"
        if (/kanzhun/i.test(ff)) { fontName = 'kanzhun-mix'; break; }
      }
      if (!fontName) fontName = 'kanzhun-mix';
      // 2. 显式加载到 FontFaceSet（Canvas 才能正确渲染 PUA 字符）
      try { await document.fonts.load('12px "' + fontName + '"'); } catch (e) {}
      KANZHUD_FONT_CACHE.name = fontName;
      return fontName;
    })();
    return KANZHUD_FONT_CACHE.loading;
  }

  async function renderSalaryToImage(salEl) {
    if (!salEl) return '';
    const text = (salEl.textContent || '').trim();
    if (!text) return '';
    // 检测是否含 PUA 字符（说明被字体反爬了，需要 Canvas 渲染）
    const hasPUA = /[\uE000-\uF8FF\uF0000-\uFFFFD]/.test(text);
    if (!hasPUA) return text; // 正常数字，直接返回文本
    try {
      const fontName = await ensureKanzhunFont();
      const cs = getComputedStyle(salEl);
      const fontSize = parseFloat(cs.fontSize) || 14;
      // 2x 分辨率避免模糊
      const canvas = document.createElement('canvas');
      const padX = 6, padY = 3;
      const ctx2 = canvas.getContext('2d');
      ctx2.font = (fontSize * 2) + 'px "' + fontName + '"';
      const w = Math.ceil(ctx2.measureText(text).width) + padX * 2;
      const h = Math.ceil(fontSize * 2) + padY * 2;
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.font = (fontSize * 2) + 'px "' + fontName + '"';
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = cs.color || '#444';
      ctx.textBaseline = 'top';
      ctx.fillText(text, padX, padY);
      return canvas.toDataURL('image/png');
    } catch (e) {
      // 渲染失败时回退为文本（至少不报错）
      return text;
    }
  }

  // 同步版：只取 id 和 name，给 findCardByJob 用，避免异步污染匹配逻辑
  function cardIdName(card) {
    const nameEl = card.querySelector(SELECTORS.jobs.jobName);
    const linkEl = card.querySelector('a[href*="/job_detail/"]') || card.querySelector('a[ka][href]') || card.querySelector('a');
    const link = linkEl ? linkEl.href : '';
    const m = link.match(/job_detail\/([^.?]+)\.html/);
    const id = (m && m[1]) || ((nameEl ? nameEl.textContent.trim() : '') + '|' + (card.querySelector(SELECTORS.jobs.jobSalary) ? card.querySelector(SELECTORS.jobs.jobSalary).textContent.trim() : ''));
    return { id: id, name: nameEl ? nameEl.textContent.trim() : '未知岗位' };
  }

  // 异步版：含薪资 Canvas 渲染，给 scrape 用
  async function parseCard(card) {
    const nameEl = card.querySelector(SELECTORS.jobs.jobName);
    const salEl = card.querySelector(SELECTORS.jobs.jobSalary);
    const linkEl = card.querySelector('a[href*="/job_detail/"]') || card.querySelector('a[ka][href]') || card.querySelector('a');
    const link = linkEl ? linkEl.href : '';
    const m = link.match(/job_detail\/([^.?]+)\.html/);
    const id = (m && m[1]) || ((nameEl ? nameEl.textContent.trim() : '') + '|' + (salEl ? salEl.textContent.trim() : ''));
    const tags = Array.from(card.querySelectorAll(SELECTORS.jobs.tagList)).map(t => t.textContent.trim()).filter(Boolean);
    let company = '';
    const compEl = card.querySelector('.company-name a, .company-name, [class*="company-name"], .boss-info .company-name, .company-info a, [class*="company"] a');
    if (compEl) company = compEl.textContent.trim();
    // 薪资异步渲染：被反爬的薪资 → PNG data URL；正常薪资 → 文本
    const salary = await renderSalaryToImage(salEl);
    return {
      id: id,
      name: nameEl ? nameEl.textContent.trim() : '未知岗位',
      salary: salary,
      tags: tags,
      company: company,
      link: link
    };
  }

  async function scrape(count) {
    const seen = {};
    const jobs = [];
    let stall = 0;
    for (let loop = 0; loop < 40 && jobs.length < count && stall < 4; loop++) {
      const cards = getCards();
      let added = 0;
      for (const c of cards) {
        const j = await parseCard(c); // 异步：含薪资 Canvas 渲染
        if (j.id && !seen[j.id]) { seen[j.id] = 1; jobs.push(j); added++; if (jobs.length >= count) break; }
      }
      if (added === 0) stall++; else stall = 0;
      if (jobs.length >= count) break;
      window.scrollTo(0, document.body.scrollHeight);
      const container = document.querySelector('.job-list-container, .job-list-box, [class*="job-list"]');
      if (container) container.scrollTop = container.scrollHeight;
      await sleep(1200);
    }
    return jobs.slice(0, count);
  }

  function findCardByJob(job) {
    const cards = getCards();
    // 用同步版 cardIdName 避免异步污染匹配逻辑
    for (const c of cards) { const j = cardIdName(c); if (job.id && j.id === job.id) return c; }
    for (const c of cards) { const j = cardIdName(c); if (j.name === job.name) return c; }
    return null;
  }

  function waitFor(sel, timeout) {
    return new Promise((resolve) => {
      const t0 = Date.now();
      const iv = setInterval(() => {
        const el = document.querySelector(sel);
        if (el && el.offsetParent !== null) { clearInterval(iv); resolve(el); }
        else if (Date.now() - t0 > timeout) { clearInterval(iv); resolve(null); }
      }, 200);
    });
  }

  // 等待出现文字完全匹配的可见元素（用于弹窗"继续沟通"按钮）
  function waitForText(texts, timeout) {
    return new Promise((resolve) => {
      const t0 = Date.now();
      const iv = setInterval(() => {
        const els = document.querySelectorAll('a, button, span, div');
        for (const el of els) {
          const tx = (el.textContent || '').trim();
          if (texts.indexOf(tx) >= 0 && el.offsetParent !== null) { clearInterval(iv); resolve(el); return; }
        }
        if (Date.now() - t0 > timeout) { clearInterval(iv); resolve(null); }
      }, 200);
    });
  }

  // 点开卡片 → 抓取右侧详情面板的完整JD
  async function openJD(job) {
    const card = findCardByJob(job);
    if (!card) return { success: false, error: '未找到岗位卡片' };
    card.scrollIntoView({ block: 'center' });
    await sleep(400);
    card.click();
    await sleep(1600);
    let jd = '';
    const det = document.querySelector('.job-detail-box, [class*="job-detail"], .detail-content, .job-detail');
    if (det) jd = (det.innerText || '').trim();
    if (!jd) {
      const secs = document.querySelectorAll('.job-sec-text, [class*="job-sec"], [class*="job-desc"]');
      jd = Array.from(secs).map(s => (s.innerText || '').trim()).filter(Boolean).join('\n');
    }
    return { success: true, jd: jd.slice(0, 1800) };
  }

  // 卡片已打开 → 点立即沟通 → 弹窗点"继续沟通"（跳转聊天页）
  async function goChat(job) {
    let btn = await waitFor(SELECTORS.jobs.immediateChatBtn, 5000);
    if (!btn) {
      const all = document.querySelectorAll('a, button, span');
      for (const el of all) { const tx = (el.textContent || '').trim(); if (tx === '立即沟通' || tx === '继续沟通') { btn = el; break; } }
    }
    if (!btn) { // 面板可能关了，重新点卡片
      const card = findCardByJob(job);
      if (card) { card.click(); await sleep(1200); btn = await waitFor(SELECTORS.jobs.immediateChatBtn, 4000); }
    }
    if (!btn) return { success: false, error: '未找到立即沟通按钮' };
    btn.click();
    await sleep(1500);
    const go = await waitForText(['继续沟通'], 4000);
    if (go) { go.click(); return { success: true, navigated: true }; }
    return { success: true, navigated: false };
  }

  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.type === 'SCRAPE') {
      scrape(msg.count || 20).then(jobs => sendResponse({ success: true, jobs: jobs })).catch(e => sendResponse({ success: false, error: e.message }));
      return true;
    }
    if (msg.type === 'OPEN_JD') {
      openJD(msg.job).then(r => sendResponse(r)).catch(e => sendResponse({ success: false, error: e.message }));
      return true;
    }
    if (msg.type === 'GO_CHAT' || msg.type === 'INITIATE' || msg.type === 'CREATE_CONV') {
      goChat(msg.job).then(r => sendResponse(r)).catch(e => sendResponse({ success: false, error: e.message }));
      return true;
    }
  });
})();
