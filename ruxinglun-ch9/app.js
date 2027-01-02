(function () {
  const DATA = window.CH9_DATA;
  const Audio = window.ZenAudio;
  const STORAGE_KEY = 'rxl_ch9_l153_v1';

  const defaultState = {
    tab: 'theater',
    scene: 0,
    scenesVisited: [0],
    arenaIdx: 0,
    arenaSolved: [],
    masteredQ: [],
    quizFilter: 'all',
    night: false
  };

  let state = loadState();
  let ladderAutoTimer = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return Object.assign({}, defaultState, JSON.parse(raw));
    } catch (e) {}
    return Object.assign({}, defaultState);
  }
  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
    updateProgress();
  }

  // ---------- Celebration Lotus Petals ----------
  function spawnPetals(count = 16) {
    const icons = ['🪷', '✨', '🌸', '🍃'];
    for (let i = 0; i < count; i++) {
      const p = document.createElement('div');
      p.className = 'petal';
      p.textContent = icons[i % icons.length];
      p.style.left = (Math.random() * 94 + 2) + 'vw';
      p.style.animationDuration = (2.2 + Math.random() * 1.8) + 's';
      p.style.animationDelay = (Math.random() * 0.5) + 's';
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 4200);
    }
  }

  // ---------- Podcast Bar ----------
  function renderPodcastBar() {
    const bar = document.getElementById('podcastBar');
    const list = (DATA.meta && DATA.meta.podcasts) || [];
    if (list.length) {
      bar.style.display = 'block';
      bar.style.padding = '0';
      bar.style.border = 'none';
      bar.style.background = 'transparent';
      bar.innerHTML = `
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(290px, 1fr)); gap:12px; width:100%;">
          ${list.map((p) => `
            <div style="background:var(--card); border:1.5px solid var(--border); border-radius:14px; padding:13px 15px; display:flex; flex-direction:column; gap:8px; box-shadow:var(--shadow);">
              <div>
                <span style="display:inline-block; font-size:11.5px; font-weight:700; padding:2px 9px; border-radius:999px; background:${p.badgeBg}; color:${p.badgeColor}; margin-bottom:5px;">${p.badge}</span>
                <div style="font-weight:700; font-size:14.5px; color:var(--text);">${p.title}</div>
                <div style="font-size:12px; color:var(--muted); margin-top:2px; line-height:1.5;">${p.note}</div>
              </div>
              <audio class="podcast-player" data-pod="${p.id}" controls preload="metadata" playsinline src="${p.url}" style="width:100%; height:36px;"></audio>
            </div>
          `).join('')}
        </div>
      `;
      const players = Array.from(bar.querySelectorAll('.podcast-player'));
      players.forEach((el) => {
        el.addEventListener('play', () => {
          Audio.stopSpeak();
          players.forEach((other) => {
            if (other !== el && !other.paused) other.pause();
          });
        });
      });
    } else {
      bar.innerHTML = `<div><strong>🎧 播客音频位</strong> · 暂无播客音频</div>`;
    }
  }

  // ---------- Progress Strip ----------
  function updateProgress() {
    const sCount = state.scenesVisited.length;
    const aCount = state.arenaSolved.length;
    const qCount = state.masteredQ.length;
    document.getElementById('statScenes').textContent = `${sCount}/4`;
    document.getElementById('statArena').textContent = `${aCount}/4`;
    document.getElementById('statQuiz').textContent = `${qCount}/9`;
    const pct = Math.round(((sCount + aCount + qCount) / 17) * 100);
    document.getElementById('progressFill').style.width = pct + '%';

    document.querySelectorAll('.scene-pill').forEach((el) => {
      const idx = Number(el.dataset.scene);
      el.classList.toggle('active', idx === state.scene);
      el.classList.toggle('done', state.scenesVisited.includes(idx));
    });
  }

  // ---------- Tabs ----------
  function switchTab(tabName) {
    if (ladderAutoTimer) { clearInterval(ladderAutoTimer); ladderAutoTimer = null; }
    Audio.playWoodfish(520);
    state.tab = tabName;
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabName));
    document.querySelectorAll('.panel').forEach((p) => p.classList.toggle('active', p.id === 'panel-' + tabName));
    saveState();
  }

  // ---------- Speak Helper with Highlight (Gemini Studio MP3) ----------
  function bindSpokenBox(btnId, clipId, segs, boxId) {
    const btn = document.getElementById(btnId);
    const box = document.getElementById(boxId);
    if (!btn || !box) return;
    box.innerHTML = segs.map((s, i) => `<span class="spoken-seg" data-seg="${i}">${s}</span>`).join(' ');
    btn.addEventListener('click', () => {
      Audio.playBowl(432, 1.1);
      Audio.playClip(
        clipId,
        segs,
        (idx) => {
          box.querySelectorAll('.spoken-seg').forEach((el) => el.classList.toggle('speaking', Number(el.dataset.seg) === idx));
        },
        () => {
          box.querySelectorAll('.spoken-seg').forEach((el) => el.classList.remove('speaking'));
        }
      );
    });
  }

  // ---------- SCENE RENDERER ----------
  function renderScene(idx) {
    if (ladderAutoTimer) { clearInterval(ladderAutoTimer); ladderAutoTimer = null; }
    Audio.stopSpeak();
    state.scene = idx;
    if (!state.scenesVisited.includes(idx)) state.scenesVisited.push(idx);
    saveState();

    const container = document.getElementById('sceneContainer');
    if (idx === 0) renderScene1(container);
    else if (idx === 1) renderScene2(container);
    else if (idx === 2) renderScene3(container);
    else renderScene4(container);
  }

  // ===== SCENE 1: Verse 1 + Dual Commentary Toggle + Elephant/Arhat Sketch + 4-Layer Suffering Onion =====
  function renderScene1(el) {
    const segs = [
      '第一颂：此等一切支，佛为智慧说，故欲息苦者，当启空性慧。',
      '意思是：前八品所讲的布施、持戒、安忍、精进、禅定等一切支分，都是佛陀为了生起出世间空性智慧而宣说的。',
      '无著菩萨《善说海》侧重从禅定生智慧的因果次第讲；麦彭仁波切《澄清宝珠论》则用国王出征、四兵随行的比喻，指出前五度全是智慧主帅的助缘。',
      '记住公案：修慧不修福，罗汉托空钵；修福不修慧，大象披璎珞，一定要福慧双修！'
    ];
    el.innerHTML = `
      <div class="scene-card">
        <div class="scene-header">
          <div>
            <span class="scene-kicker">第一幕｜戊一・连接文教诫生起智慧（索 P224–229）</span>
            <h2 class="scene-title">为什么前八品一切善法，都是为了“空性慧”？</h2>
          </div>
          <button id="btnSpeakS1" class="btn-soft" type="button">🔊 朗读本幕讲解</button>
        </div>

        <div class="verse-box">
          <div>
            <div class="verse-text">此等一切支，佛为智慧说，<br/>故欲息苦者，当启空性慧。</div>
            <div class="verse-plain">白话直译：前文宣说的一切支分，都是佛陀为生起出世间空性智慧而说；想要连根息灭轮回痛苦者，务必开启空性慧！</div>
          </div>
          <button class="pill-btn" type="button" onclick="ZenAudio.playBowl(396,1.2); ZenAudio.playClip('scene1')">🎵 听颂与精讲</button>
        </div>

        <div class="narration-box" id="narrationS1"></div>

        <!-- Interactive 1A: Dual Commentary Toggle -->
        <div class="stage">
          <div class="stage-title">
            <span>⚔️ 互动对比 1｜“此等一切支”两位大德怎么解？（点击切换视角）</span>
            <div class="seg-toggle" id="commentaryToggle">
              <button class="seg-btn active" data-mode="meipeng" type="button">👑 麦彭《澄清宝珠论》</button>
              <button class="seg-btn" data-mode="wuzhu" type="button">🔗 无著《善说海》</button>
            </div>
          </div>
          <div id="commentaryVisual"></div>
        </div>

        <!-- Hand-drawn Sketch: Elephant vs Arhat -->
        <div class="sketch-frame">
          <img src="./images/blessing-wisdom.jpg" alt="左为身披金银珠宝却愚痴的大象，右为安详托空钵的阿罗汉" />
          <div class="sketch-caption">
            <strong>🎨 简笔画典故（龙猛《大智度论》）</strong>：“修慧不修福，罗汉托空钵；修福不修慧，大象披璎珞。”——迦叶佛时两兄弟偏修一端的结果，警示我们务必<strong>福慧双修</strong>！
          </div>
        </div>

        <!-- Interactive 1B: 4-Layer Suffering Onion -->
        <div class="stage">
          <div class="stage-title"><span>🧅 互动剥洋葱（智诚堪布精要）｜点按从浅到深看清“究竟息苦”在哪一层</span></div>
          <div class="onion-grid" id="onionGrid">
            <div class="onion-card" data-lv="1">
              <span class="onion-lv">第 1 层 · 表面</span>
              <h4>🍚 世间止痛</h4>
              <p>饿了吃饭、赚钱工作 → 仅解一时之渴，用错法反埋后世苦因。</p>
            </div>
            <div class="onion-card" data-lv="2">
              <span class="onion-lv">第 2 层 · 业因</span>
              <h4>⚖️ 因果止痛</h4>
              <p>断恶行善积福 → 如同吃止痛药，暂息苦果，但轮回病根未除。</p>
            </div>
            <div class="onion-card" data-lv="3">
              <span class="onion-lv">第 3 层 · 压伏</span>
              <h4>🧘 禅定压伏</h4>
              <p>外道修禅定令烦恼暂不起 → 定力一退，实执种子又起现行。</p>
            </div>
            <div class="onion-card active" data-lv="4">
              <span class="onion-lv">第 4 层 · 斩根 ★</span>
              <h4>⚡ 空性断实执</h4>
              <p>实执 → 烦恼 → 恶业 → 痛苦！唯有空性慧直捣最底层实执，一劳永逸息苦！</p>
            </div>
          </div>
        </div>

        <div class="scene-footer">
          <span style="font-size:13px; color:var(--muted);">第 1 / 4 幕</span>
          <button class="btn-primary" type="button" id="nextS1">下一幕：拨动二谛透视茶杯 →</button>
        </div>
      </div>
    `;

    bindSpokenBox('btnSpeakS1', 'scene1', segs, 'narrationS1');

    function drawCommentary(mode) {
      const box = document.getElementById('commentaryVisual');
      if (mode === 'meipeng') {
        box.innerHTML = `
          <svg viewBox="0 0 640 165" style="width:100%; height:auto; display:block;">
            <rect x="8" y="10" width="624" height="145" rx="14" fill="#FFFDF8" stroke="#E5D9C3"/>
            <g transform="translate(46,42)">
              <rect x="0" y="12" width="128" height="58" rx="12" fill="#FDF0E6" stroke="#C55A11" stroke-width="2.2"/>
              <text x="64" y="38" text-anchor="middle" font-size="15" font-weight="700" fill="#C55A11">👑 智慧度</text>
              <text x="64" y="57" text-anchor="middle" font-size="11.5" fill="#6A5F52">道之主帅 · 佛母真因</text>
            </g>
            <path d="M184 82 L245 82" stroke="#C55A11" stroke-width="2.5" stroke-dasharray="5 4"/>
            <text x="215" y="72" text-anchor="middle" font-size="11" fill="#C55A11" font-weight="700">摄持引导</text>
            <g transform="translate(255,28)">
              <rect x="0" y="0" width="160" height="24" rx="7" fill="#EBF1FA" stroke="#2B4C7E"/>
              <text x="80" y="16" text-anchor="middle" font-size="12" fill="#2B4C7E" font-weight="700">🛡️ 施 · 戒 · 忍 · 进 · 定</text>
              <rect x="0" y="32" width="160" height="72" rx="10" fill="#F3ECE0" stroke="#D5C7AE"/>
              <text x="80" y="55" text-anchor="middle" font-size="12.5" fill="#24201C" font-weight="700">前五度＝四大随军</text>
              <text x="80" y="75" text-anchor="middle" font-size="11.5" fill="#6A5F52">紧扣“支”“为”二字</text>
              <text x="80" y="93" text-anchor="middle" font-size="11.5" fill="#6A5F52">如众河随恒河入大海</text>
            </g>
            <path d="M425 82 L475 82" stroke="#2E6F56" stroke-width="2.5"/>
            <polygon points="475,77 485,82 475,87" fill="#2E6F56"/>
            <g transform="translate(492,42)">
              <rect x="0" y="12" width="118" height="58" rx="12" fill="#E8F4EE" stroke="#2E6F56" stroke-width="2"/>
              <text x="59" y="38" text-anchor="middle" font-size="14" font-weight="700" fill="#2E6F56">🌊 遍知佛果</text>
              <text x="59" y="57" text-anchor="middle" font-size="11" fill="#2E6F56">方得波罗蜜多名</text>
            </g>
          </svg>
          <p style="margin:8px 0 0; font-size:13px; color:var(--muted);">
            <strong>麦彭仁波切要点（澄清宝珠论 P029–030）</strong>：“一切支”不仅指禅定，而是<strong>前五度全部波罗蜜多</strong>；如国王出征、四兵紧随，唯有慧度摄持，五度方成到彼岸之因。
          </p>
        `;
      } else {
        box.innerHTML = `
          <svg viewBox="0 0 640 165" style="width:100%; height:auto; display:block;">
            <rect x="8" y="10" width="624" height="145" rx="14" fill="#FFFDF8" stroke="#E5D9C3"/>
            <g transform="translate(36,50)">
              <rect x="0" y="0" width="120" height="56" rx="12" fill="#F3ECE0" stroke="#A6957D"/>
              <text x="60" y="25" text-anchor="middle" font-size="13.5" font-weight="700" fill="#24201C">第七品 精进</text>
              <text x="60" y="44" text-anchor="middle" font-size="11" fill="#6A5F52">前前为因</text>
            </g>
            <path d="M164 78 L212 78" stroke="#2B4C7E" stroke-width="2.5"/>
            <polygon points="212,73 222,78 212,83" fill="#2B4C7E"/>
            <g transform="translate(230,50)">
              <rect x="0" y="0" width="150" height="56" rx="12" fill="#EBF1FA" stroke="#2B4C7E" stroke-width="2"/>
              <text x="75" y="25" text-anchor="middle" font-size="13.5" font-weight="700" fill="#2B4C7E">第八品 禅定（静虑）</text>
              <text x="75" y="44" text-anchor="middle" font-size="11" fill="#2B4C7E">入定知真性（学集论）</text>
            </g>
            <path d="M388 78 L436 78" stroke="#C55A11" stroke-width="2.5"/>
            <polygon points="436,73 446,78 436,83" fill="#C55A11"/>
            <g transform="translate(454,50)">
              <rect x="0" y="0" width="150" height="56" rx="12" fill="#FDF0E6" stroke="#C55A11" stroke-width="2.2"/>
              <text x="75" y="25" text-anchor="middle" font-size="14" font-weight="700" fill="#C55A11">第九品 空性智慧</text>
              <text x="75" y="44" text-anchor="middle" font-size="11" fill="#6A5F52">后后为果（经庄严论）</text>
            </g>
          </svg>
          <p style="margin:8px 0 0; font-size:13px; color:var(--muted);">
            <strong>无著菩萨要点（善说海 P696 / 索 P226）</strong>：侧重上下品衔接与<strong>因果生起次第</strong>，引《学集论》“入定知真性，此乃能仁说”，凸显第八品禅定是生起第九品智慧的直接近因。
          </p>
        `;
      }
    }
    drawCommentary('meipeng');

    document.querySelectorAll('#commentaryToggle .seg-btn').forEach((b) => {
      b.addEventListener('click', () => {
        Audio.playWoodfish(560);
        document.querySelectorAll('#commentaryToggle .seg-btn').forEach((x) => x.classList.remove('active'));
        b.classList.add('active');
        drawCommentary(b.dataset.mode);
      });
    });

    document.querySelectorAll('#onionGrid .onion-card').forEach((c) => {
      c.addEventListener('click', () => {
        const lv = Number(c.dataset.lv);
        if (lv === 4) Audio.playBowl(528, 1.4); else Audio.playWoodfish(400 + lv * 50);
        document.querySelectorAll('#onionGrid .onion-card').forEach((x) => x.classList.remove('active'));
        c.classList.add('active');
      });
    });

    document.getElementById('nextS1').addEventListener('click', () => renderScene(1));
  }

  // ===== SCENE 2: Verse 2 + Interactive Two-Truths Teacup Lens =====
  function renderScene2(el) {
    const segs = [
      '第二颂：世俗与胜义，许之为二谛。胜义非心境，说心是世俗。',
      '请试着拨动下面的二谛透视镜滑块，看这只热茶杯的变化。',
      '智诚堪布说，世俗谛和胜义谛不是两个分开的东西，而是同一只杯子的一本体、异反体。',
      '眼睛看到、摸到、能盛热水的显现侧面，叫做世俗谛；它正在显现的当下本无自性的空性侧面，叫做胜义谛。',
      '特别注意：脑子里想出来的什么都没有的单空，还是分别心的对境，只能算相似胜义，本质归于世俗谛；真正的胜义谛远离四边八戏，是以遮诠安立的圣者无现智境！'
    ];
    el.innerHTML = `
      <div class="scene-card">
        <div class="scene-header">
          <div>
            <span class="scene-kicker">第二幕｜壬一分类 ＋ 壬二本体（索 P229–232）</span>
            <h2 class="scene-title">一只热茶杯，10 秒体感“二谛”与“胜义非心境”</h2>
          </div>
          <button id="btnSpeakS2" class="btn-soft" type="button">🔊 朗读本幕讲解</button>
        </div>

        <div class="verse-box">
          <div>
            <div class="verse-text">世俗与胜义，许之为二谛。<br/>胜义非心境，说心是世俗。</div>
            <div class="verse-plain">白话直译：假象世俗谛与真相胜义谛合称二谛。胜义绝非分别心与语言的对境，凡属心识境界皆是世俗。</div>
          </div>
          <button class="pill-btn" type="button" onclick="ZenAudio.playBowl(432,1.2); ZenAudio.playClip('scene2')">🎵 听颂与精讲</button>
        </div>

        <div class="narration-box" id="narrationS2"></div>

        <!-- Interactive Teacup Lens -->
        <div class="stage">
          <div class="stage-title">
            <span>🔍 互动小动画｜左右拨动「二谛透视镜」，或点击下方 3 个模式按钮</span>
            <div class="seg-toggle" id="lensPresets">
              <button class="seg-btn active" data-val="0" type="button">☕ 世俗显现</button>
              <button class="seg-btn" data-val="55" type="button">⚠️ 单空误区</button>
              <button class="seg-btn" data-val="100" type="button">✨ 现空双运</button>
            </div>
          </div>

          <div class="cup-stage">
            <div class="cup-svg-wrap">
              <svg viewBox="0 0 300 225" style="width:100%; max-width:300px; height:auto;">
                <!-- Ethereal Moon & Ripples (Visible in Ultimate/Union mode) -->
                <g id="svgUltimate" opacity="0">
                  <circle cx="150" cy="126" r="76" fill="url(#lotusGlow)" />
                  <ellipse class="ripple-ring" cx="150" cy="176" rx="92" ry="18" fill="none" stroke="#2B4C7E" stroke-width="1.5" stroke-dasharray="5 5"/>
                  <ellipse class="ripple-ring" cx="150" cy="176" rx="64" ry="11" fill="none" stroke="#C55A11" stroke-width="1.2" stroke-dasharray="3 4"/>
                  <!-- Dashed Phantom Cup Outline -->
                  <path d="M96 95 Q98 168 150 168 Q202 168 204 95 Z" fill="none" stroke="#2B4C7E" stroke-width="2" stroke-dasharray="6 5"/>
                  <ellipse cx="150" cy="95" rx="54" ry="14" fill="none" stroke="#2B4C7E" stroke-width="2" stroke-dasharray="5 4"/>
                  <text x="150" y="138" text-anchor="middle" font-size="13" fill="#2B4C7E" font-weight="700">现而无自性 · 离四边</text>
                </g>

                <!-- Blank Void Warning Box (Only at Single Emptiness mode) -->
                <g id="svgSingleEmpty" opacity="0">
                  <rect x="65" y="72" width="170" height="106" rx="14" fill="#FCECE9" stroke="#B83B2A" stroke-width="2" stroke-dasharray="6 4"/>
                  <text x="150" y="116" text-anchor="middle" font-size="14" font-weight="700" fill="#B83B2A">“杯子完全消失＝黑洞”</text>
                  <text x="150" y="140" text-anchor="middle" font-size="12" fill="#6A5F52">⚠️ 仍是分别心想出来的单空</text>
                  <text x="150" y="160" text-anchor="middle" font-size="11.5" fill="#B83B2A">属相似胜义（世俗摄）</text>
                </g>

                <!-- Solid Ceramic Teacup (Conventional mode) -->
                <g id="svgSolidCup" opacity="1">
                  <ellipse cx="150" cy="176" rx="74" ry="14" fill="#E6DAC6"/>
                  <!-- Steam -->
                  <path class="steam-path" d="M128 74 Q122 58 130 44" fill="none" stroke="#A6937C" stroke-width="2.2" stroke-linecap="round"/>
                  <path class="steam-path s2" d="M150 68 Q156 50 148 34" fill="none" stroke="#A6937C" stroke-width="2.4" stroke-linecap="round"/>
                  <path class="steam-path s3" d="M172 74 Q178 58 170 44" fill="none" stroke="#A6937C" stroke-width="2.2" stroke-linecap="round"/>
                  <!-- Handle -->
                  <path d="M202 108 C226 108, 226 146, 198 148" fill="none" stroke="#2B4C7E" stroke-width="6" stroke-linecap="round"/>
                  <!-- Body -->
                  <path d="M96 95 Q98 168 150 168 Q202 168 204 95 Z" fill="#FFFDF8" stroke="#2B4C7E" stroke-width="2.5"/>
                  <!-- Blue porcelain wave pattern -->
                  <path d="M104 128 Q127 118 150 128 T196 128" fill="none" stroke="#2B4C7E" stroke-width="1.8" opacity="0.65"/>
                  <circle cx="150" cy="144" r="7" fill="none" stroke="#C55A11" stroke-width="1.6" opacity="0.8"/>
                  <!-- Rim & Tea -->
                  <ellipse cx="150" cy="95" rx="54" ry="14" fill="#F3E5CE" stroke="#2B4C7E" stroke-width="2.5"/>
                  <ellipse cx="150" cy="97" rx="46" ry="9.5" fill="#C99652" opacity="0.72"/>
                </g>

                <defs>
                  <radialGradient id="lotusGlow">
                    <stop offset="0%" stop-color="#F7DFB2" stop-opacity="0.75"/>
                    <stop offset="100%" stop-color="#FAF6EE" stop-opacity="0"/>
                  </radialGradient>
                </defs>
              </svg>
            </div>

            <div>
              <div class="slider-row">
                <span>☕ 世俗镜</span>
                <input id="lensSlider" type="range" min="0" max="100" value="0" />
                <span>✨ 胜义镜</span>
              </div>
              <div id="lensReadout" class="lens-readout"></div>
            </div>
          </div>
        </div>

        <div class="tip-box">
          <strong>💎 原典破疑（《善说海》P699）：</strong>有人问“经说胜义亦非佛智对境，那佛岂不是证不到胜义？”答：此处的“心”指三界分别心所；胜义中无实法可得，圣者以<strong>无现智慧不执一切</strong>即安立为证悟（《未生怨王忏悔经》：“真实之见即无见”）。
        </div>

        <div class="scene-footer">
          <button class="btn-soft" type="button" id="prevS2">← 上一幕</button>
          <span style="font-size:13px; color:var(--muted);">第 2 / 4 幕</span>
          <button class="btn-primary" type="button" id="nextS2">下一幕：攀登六层见解阶梯 →</button>
        </div>
      </div>
    `;

    bindSpokenBox('btnSpeakS2', 'scene2', segs, 'narrationS2');

    const slider = document.getElementById('lensSlider');
    const solid = document.getElementById('svgSolidCup');
    const ult = document.getElementById('svgUltimate');
    const single = document.getElementById('svgSingleEmpty');
    const readout = document.getElementById('lensReadout');

    function updateLens(val, isSingleMode = false) {
      slider.value = val;
      if (isSingleMode) {
        solid.setAttribute('opacity', '0.12');
        ult.setAttribute('opacity', '0');
        single.setAttribute('opacity', '1');
        readout.innerHTML = `
          <strong style="color:var(--danger);">⚠️ 警惕单空误区（相似胜义＝仍属世俗）</strong>
          <p style="margin:6px 0 0;">把杯子想象成“彻底消失、空无一物”的念头，依然是分别心的对境！《澄清宝珠论》指出：自续派先借“单空”作破实执台阶，但绝非究竟胜义。</p>
        `;
        return;
      }
      single.setAttribute('opacity', '0');
      const t = val / 100;
      solid.setAttribute('opacity', String(Math.max(0.28, 1 - t * 0.72)));
      ult.setAttribute('opacity', String(t));

      if (val < 30) {
        readout.innerHTML = `
          <strong style="color:var(--indigo);">☕ 世俗谛侧面（表象 / 有法显现）</strong>
          <p style="margin:6px 0 0;">眼见青花、手摸温热、可以盛茶——凡夫八识与语言所缘的一切假象皆属世俗谛。虽虚妄如梦，但在未经观察的名言中<strong>作用无欺</strong>。</p>
        `;
      } else if (val < 80) {
        readout.innerHTML = `
          <strong style="color:var(--verse);">🌗 一本体 · 异反体（正在过渡透视）</strong>
          <p style="margin:6px 0 0;">空性不是拿锤子把杯子砸碎才变空！就像做梦当下梦象本无实体一样，这只茶杯<strong>正在显现的当下</strong>，从未离开过无自性的空性侧面。</p>
        `;
      } else {
        readout.innerHTML = `
          <strong style="color:var(--sage);">✨ 胜义谛与现空双运（遮诠安立）</strong>
          <p style="margin:6px 0 0;">远离有、无、二、非二四边戏论，绝非分别心可抓住的概念！如《心经》一路遮诠到“无智亦无得”，显现杯影犹在，实执彻底消融于法界。</p>
        `;
      }
    }

    updateLens(0, false);

    slider.addEventListener('input', () => {
      document.querySelectorAll('#lensPresets .seg-btn').forEach((x) => x.classList.remove('active'));
      updateLens(Number(slider.value), false);
    });
    slider.addEventListener('change', () => Audio.playBowl(396 + Number(slider.value) * 1.5, 1.0));

    document.querySelectorAll('#lensPresets .seg-btn').forEach((b) => {
      b.addEventListener('click', () => {
        document.querySelectorAll('#lensPresets .seg-btn').forEach((x) => x.classList.remove('active'));
        b.classList.add('active');
        const v = Number(b.dataset.val);
        const isSingle = v === 55;
        if (isSingle) Audio.playHint(); else Audio.playBowl(v === 100 ? 528 : 396, 1.3);
        updateLens(v, isSingle);
      });
    });

    document.getElementById('prevS2').addEventListener('click', () => renderScene(0));
    document.getElementById('nextS2').addEventListener('click', () => renderScene(2));
  }

  // ===== SCENE 3: Verse 3-4a + Interactive 6-Tier Ladder Animation =====
  function renderScene3(el) {
    const segs = [
      '第三颂到第四颂上半：世间见二种，瑜伽及平凡。瑜伽世间破，平凡世间者，复因慧差别，层层更超胜。',
      '认识二谛的众生分平凡世间和瑜伽世间。点击下面的六级石阶，看小行者如何一层一层向上突破。',
      '最底层是普通世人和外道；进入佛门后，有部破外道，经部破有部，唯识破经部的微尘，中观再破唯识的实有心识！',
      '记住月称论师的教言：有翳眼所见不能害无翳识。下下绝不能妨害上上，所以凡夫千万不要轻易妄评佛经与高僧大德。'
    ];

    el.innerHTML = `
      <div class="scene-card">
        <div class="scene-header">
          <div>
            <span class="scene-kicker">第三幕｜壬三・补特伽罗分类与妨害次第（索 P233–236）</span>
            <h2 class="scene-title">攀登“六层见解阶梯”：谁在破谁？为什么不该妄评圣言？</h2>
          </div>
          <button id="btnSpeakS3" class="btn-soft" type="button">🔊 朗读本幕讲解</button>
        </div>

        <div class="verse-box">
          <div>
            <div class="verse-text">世间见二种，瑜伽及平凡。<br/>瑜伽世间破，平凡世间者，<br/>复因慧差别，层层更超胜。</div>
            <div class="verse-plain">白话直译：能见者分内道瑜伽士与平凡世人；瑜伽智慧破平凡谬见，内道四宗亦因空性慧深浅层层超胜！</div>
          </div>
          <button class="pill-btn" type="button" onclick="ZenAudio.playBowl(460,1.2); ZenAudio.playClip('scene3')">🎵 听颂与精讲</button>
        </div>

        <div class="narration-box" id="narrationS3"></div>

        <div class="stage">
          <div class="stage-title">
            <span>🪜 互动小动画｜点按任意一级石阶，或点击“自动攀登演示”</span>
            <button id="btnAutoClimb" class="btn-soft" type="button" style="padding:6px 12px; font-size:12.5px;">▶ 一键自动攀登演示</button>
          </div>

          <div class="ladder-wrap">
            <div class="ladder-svg-box">
              <svg id="ladderSvg" viewBox="0 0 360 315" style="width:100%; height:auto; display:block;">
                <!-- 6 Ascending Steps -->
                <g class="step-node" data-lv="1">
                  <rect x="16" y="262" width="142" height="36" rx="8" fill="#FCECE9" stroke="#B83B2A" stroke-width="1.5"/>
                  <text x="87" y="285" text-anchor="middle" font-size="12.5" font-weight="700" fill="#7F1D1D">1. 未入宗派世人</text>
                </g>
                <g class="step-node" data-lv="2">
                  <rect x="52" y="214" width="148" height="36" rx="8" fill="#FCECE9" stroke="#B83B2A" stroke-width="1.5"/>
                  <text x="126" y="237" text-anchor="middle" font-size="12.5" font-weight="700" fill="#7F1D1D">2. 外道宗派（360派）</text>
                </g>
                <g class="step-node" data-lv="3">
                  <rect x="88" y="166" width="148" height="36" rx="8" fill="#FBF4E4" stroke="#C28A2E" stroke-width="1.5"/>
                  <text x="162" y="189" text-anchor="middle" font-size="12.5" font-weight="700" fill="#7A5212">3. 小乘有部宗</text>
                </g>
                <g class="step-node" data-lv="4">
                  <rect x="124" y="118" width="148" height="36" rx="8" fill="#FBF4E4" stroke="#C28A2E" stroke-width="1.5"/>
                  <text x="198" y="141" text-anchor="middle" font-size="12.5" font-weight="700" fill="#7A5212">4. 小乘经部宗</text>
                </g>
                <g class="step-node" data-lv="5">
                  <rect x="160" y="70" width="148" height="36" rx="8" fill="#EBF1FA" stroke="#2B4C7E" stroke-width="1.5"/>
                  <text x="234" y="93" text-anchor="middle" font-size="12.5" font-weight="700" fill="#2B4C7E">5. 大乘唯识宗</text>
                </g>
                <g class="step-node" data-lv="6">
                  <rect x="196" y="20" width="152" height="38" rx="9" fill="#E8F4EE" stroke="#2E6F56" stroke-width="2.2"/>
                  <text x="272" y="44" text-anchor="middle" font-size="13" font-weight="700" fill="#14532D">6. 中观应成派 🦁</text>
                </g>

                <!-- Cute Animated Monk Marker -->
                <g id="monkSprite" style="transition: transform .55s cubic-bezier(.34,1.4,.64,1);">
                  <circle cx="0" cy="-14" r="10" fill="#F7D8BA" stroke="#24201C" stroke-width="1.4"/>
                  <circle cx="-3" cy="-15" r="1.2" fill="#24201C"/>
                  <circle cx="3" cy="-15" r="1.2" fill="#24201C"/>
                  <path d="M-3 -10 Q0 -8 3 -10" fill="none" stroke="#24201C" stroke-width="1.1"/>
                  <path d="M-10 -3 Q0 -6 10 -3 L12 12 L-12 12 Z" fill="#C55A11" stroke="#24201C" stroke-width="1.3"/>
                  <circle cx="13" cy="2" r="4.5" fill="#F9C74F" opacity="0.9"/>
                </g>
              </svg>
            </div>

            <div class="ladder-info" id="ladderInfo"></div>
          </div>
        </div>

        <div class="tip-box">
          <strong>🛡️ 防傲慢教证（月称《入中论》）：</strong>“如有翳眼所缘事，不能害于无翳识。如是诸离净智识，非能害于无垢慧。”宗派高下是<strong>随顺正理</strong>帮自己升级，绝非门户情绪打压；凡夫更不可如盲人般妄评经论与高僧大德！
        </div>

        <div class="scene-footer">
          <button class="btn-soft" type="button" id="prevS3">← 上一幕</button>
          <span style="font-size:13px; color:var(--muted);">第 3 / 4 幕</span>
          <button class="btn-primary" type="button" id="nextS3">下一幕：同许喻天平与噩梦求醒 →</button>
        </div>
      </div>
    `;

    bindSpokenBox('btnSpeakS3', 'scene3', segs, 'narrationS3');

    const coords = {
      1: [176, 278],
      2: [216, 230],
      3: [252, 182],
      4: [288, 134],
      5: [324, 86],
      6: [180, 38]
    };

    function selectStep(lv, playChime = true) {
      const item = DATA.lesson153.ladder.find((x) => x.lv === lv);
      const [x, y] = coords[lv];
      const sprite = document.getElementById('monkSprite');
      if (sprite) sprite.setAttribute('transform', `translate(${x}, ${y})`);
      if (playChime) {
        if (lv === 6) Audio.playBowl(528, 1.8); else Audio.playWoodfish(380 + lv * 45);
      }
      document.getElementById('ladderInfo').innerHTML = `
        <span class="scene-kicker">${item.group} · 第 ${item.lv} 层</span>
        <h4>${item.name}</h4>
        <div class="ladder-meta">
          <div class="meta-box"><strong>🔒 这一层的底牌／执著：</strong><br/>${item.holds}</div>
          <div class="meta-box attack"><strong>⚔️ 上层破斥／究竟结论：</strong><br/>${item.brokenBy}</div>
        </div>
      `;
    }

    selectStep(1, false);

    document.querySelectorAll('#ladderSvg .step-node').forEach((n) => {
      n.addEventListener('click', () => {
        if (ladderAutoTimer) { clearInterval(ladderAutoTimer); ladderAutoTimer = null; }
        selectStep(Number(n.dataset.lv), true);
      });
    });

    document.getElementById('btnAutoClimb').addEventListener('click', () => {
      if (ladderAutoTimer) clearInterval(ladderAutoTimer);
      let cur = 1;
      selectStep(cur, true);
      ladderAutoTimer = setInterval(() => {
        cur += 1;
        if (cur > 6) {
          clearInterval(ladderAutoTimer);
          ladderAutoTimer = null;
          return;
        }
        selectStep(cur, true);
      }, 1150);
    });

    document.getElementById('prevS3').addEventListener('click', () => renderScene(1));
    document.getElementById('nextS3').addEventListener('click', () => renderScene(3));
  }

  // ===== SCENE 4: Verse 4 + Balance Scale Animation + Dream-Awake Mini Theater =====
  function renderScene4(el) {
    const segs = [
      '第四颂下半：以二同许喻，为果不观察。',
      '这两句虽然只有十个字，却是开启整场辩论的两把金钥匙！',
      '第一把：以二同许喻。世间人说眼睛看见柱子就是实有，中观反问：你举得出一个双方都承认、既显现又实有的比喻吗？举不出来，因为做梦也能看见！而中观的梦境、水月、阳焰，你我都承认现而不实！',
      '第二把：为果不观察。有人听了如梦如幻，就想躺平睡觉不修行。索上师幽默反问：难道你睡觉就不是如梦如幻吗？做噩梦受苦时必须精勤求醒，如梦之苦，正要靠如梦之修道才能醒来！'
    ];

    el.innerHTML = `
      <div class="scene-card">
        <div class="scene-header">
          <div>
            <span class="scene-kicker">第四幕｜癸三能害之理 ＋ 辛二・癸一遣除不行道（索 P236–238）</span>
            <h2 class="scene-title">首招“以二同许喻”辩论天平 ＋ 破躺平“噩梦求醒”</h2>
          </div>
          <button id="btnSpeakS4" class="btn-soft" type="button">🔊 朗读本幕讲解</button>
        </div>

        <div class="verse-box">
          <div>
            <div class="verse-text">以二同许喻，为果不观察。</div>
            <div class="verse-plain">白话直译：① 凭双方共同承认的梦幻八喻即可破实执；② 为证佛果，在未经胜义观察的世俗中仍须精进修道！</div>
          </div>
          <button class="pill-btn" type="button" onclick="ZenAudio.playBowl(490,1.2); ZenAudio.playClip('scene4')">🎵 听颂与精讲</button>
        </div>

        <div class="narration-box" id="narrationS4"></div>

        <!-- Interactive 4A: Balance Scale -->
        <div class="stage">
          <div class="stage-title"><span>⚖️ 互动小动画 1｜点击下方筹码放上“因明共喻天平”，看谁站得住脚！</span></div>
          <div class="scale-controls" id="scaleControls">
            <button class="token-btn" data-side="left" data-label="眼见柱子" type="button">👁️ 对方筹码：眼见柱子</button>
            <button class="token-btn" data-side="right" data-label="梦境" type="button">🌙 中观共喻：梦境</button>
            <button class="token-btn" data-side="right" data-label="水月" type="button">💧 中观共喻：水月</button>
            <button class="token-btn" data-side="right" data-label="阳焰" type="button">🏜️ 中观共喻：阳焰</button>
            <button class="pill-btn" id="btnResetScale" type="button">↺ 重置天平</button>
          </div>
          <svg viewBox="0 0 400 170" style="width:100%; max-width:440px; margin:0 auto; display:block;">
            <!-- Pillar -->
            <rect x="195" y="68" width="10" height="82" rx="4" fill="#8C7B66"/>
            <rect x="148" y="146" width="104" height="14" rx="7" fill="#6A5F52"/>
            <circle cx="200" cy="68" r="8" fill="#C55A11"/>
            <!-- Rotating Beam -->
            <g id="scaleBeam">
              <line x1="76" y1="68" x2="324" y2="68" stroke="#24201C" stroke-width="4" stroke-linecap="round"/>
              <!-- Left Pan (Opponent) -->
              <line x1="86" y1="68" x2="66" y2="114" stroke="#A6957D" stroke-width="1.5"/>
              <line x1="86" y1="68" x2="106" y2="114" stroke="#A6957D" stroke-width="1.5"/>
              <path d="M52 114 Q86 130 120 114 Z" fill="#FCECE9" stroke="#B83B2A" stroke-width="2"/>
              <text x="86" y="106" text-anchor="middle" font-size="11.5" font-weight="700" fill="#B83B2A">实有宗共喻</text>
              <text id="leftScore" x="86" y="142" text-anchor="middle" font-size="12" font-weight="700" fill="#B83B2A">0 个成立</text>
              <!-- Right Pan (Madhyamaka) -->
              <line x1="314" y1="68" x2="294" y2="114" stroke="#A6957D" stroke-width="1.5"/>
              <line x1="314" y1="68" x2="334" y2="114" stroke="#A6957D" stroke-width="1.5"/>
              <path d="M280 114 Q314 130 348 114 Z" fill="#E8F4EE" stroke="#2E6F56" stroke-width="2"/>
              <text x="314" y="106" text-anchor="middle" font-size="11.5" font-weight="700" fill="#2E6F56">中观如幻共喻</text>
              <text id="rightScore" x="314" y="142" text-anchor="middle" font-size="12" font-weight="700" fill="#2E6F56">0 个成立</text>
            </g>
          </svg>
          <div id="scaleFeedback" style="font-size:13.5px; text-align:center; color:var(--muted); margin-top:6px;">
            试着点击上面的筹码，观察因明辩论天平会倒向哪一方！
          </div>
        </div>

        <!-- Interactive 4B: Dream-Awake Mini Theater -->
        <div class="stage">
          <div class="stage-title"><span>🌙 互动小剧场 2｜“为果不观察”——当对手想躺平睡觉时</span></div>
          <div class="dream-bubble opp">
            <strong>🛌 对手盖上被子躺平发难：</strong><br/>
            “既然一切万法都像做梦一样没有实质，那放生、念观音心咒、修六度求佛果不都白费了吗？我干脆好好睡觉算啦！”
          </div>
          <div style="text-align:center; margin:12px 0;">
            <button id="btnTriggerWake" class="btn-primary" type="button">⚡ 点击触发：寂天菩萨＆索上师反杀！</button>
          </div>
          <div id="dreamReveal" style="display:none;">
            <div class="dream-bubble reply">
              <strong>🔔 幽默一击 ＋ 二谛正理（索 P237–238）：</strong><br/>
              ① 索上师笑着反问：<strong>“难道你睡觉就不是如梦如幻吗？”</strong><br/>
              ② <strong>为果不观察</strong>：胜义观察虽无实，但未经观察之世俗缘起无欺存在。就像<strong>做噩梦被幻虎惊吓时必精勤求醒</strong>、幻敌来犯须以幻军抵御——<strong>如梦的痛苦，正须靠如梦的资粮与修道才能苏醒！</strong>
            </div>
            <div class="sketch-frame">
              <img src="./images/dream-awake.jpg" alt="睡梦者梦见云雾猛虎，一旁僧人轻摇金铃发出金色涟漪令恶梦消散" />
              <div class="sketch-caption">
                <strong>🎨 简笔画点睛</strong>：梦未醒前，梦中苦乐逼真；唯有精进修持如梦之佛道，方能彻底醒来！
              </div>
            </div>
          </div>
        </div>

        <div class="scene-footer">
          <button class="btn-soft" type="button" id="prevS4">← 上一幕</button>
          <span style="font-size:13px; color:var(--sage); font-weight:700;">✨ 4 幕动画剧场圆满完成！</span>
          <button class="btn-primary" type="button" id="goArenaAfter">去辩经擂台实战闯关 ⚔️</button>
        </div>
      </div>
    `;

    bindSpokenBox('btnSpeakS4', 'scene4', segs, 'narrationS4');

    // Scale Logic
    let rightCount = 0;
    const beam = document.getElementById('scaleBeam');
    const rScore = document.getElementById('rightScore');
    const fb = document.getElementById('scaleFeedback');

    document.querySelectorAll('#scaleControls .token-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const side = btn.dataset.side;
        const label = btn.dataset.label;
        if (side === 'left') {
          Audio.playHint();
          fb.innerHTML = `<span style="color:var(--danger); font-weight:700;">❌ “${label}”弹回！做梦时眼睛也能看见山河柱子，醒来却空无一物——“眼见”绝不等于“实有”，中观不承认此喻！</span>`;
        } else {
          if (!btn.classList.contains('used')) {
            btn.classList.add('used');
            rightCount += 1;
            Audio.playBowl(432 + rightCount * 55, 1.2);
            beam.style.transform = `rotate(${Math.min(16, rightCount * 5.5)}deg)`;
            rScore.textContent = `${rightCount} 个双方共许 ✅`;
            fb.innerHTML = `<span style="color:var(--sage); font-weight:700;">✅ “${label}”稳稳落盘！显现当下本无实质，双方皆不得不承认——中观完胜！</span>`;
          }
        }
      });
    });

    document.getElementById('btnResetScale').addEventListener('click', () => {
      Audio.playWoodfish(460);
      rightCount = 0;
      beam.style.transform = 'rotate(0deg)';
      rScore.textContent = '0 个成立';
      document.querySelectorAll('#scaleControls .token-btn').forEach((b) => b.classList.remove('used'));
      fb.textContent = '已重置天平，欢迎重新演练！';
    });

    // Dream-Awake Theater Logic
    document.getElementById('btnTriggerWake').addEventListener('click', () => {
      const box = document.getElementById('dreamReveal');
      box.style.display = 'block';
      box.style.animation = 'fadeIn .35s ease';
      Audio.playSuccess();
      Audio.playClip('wake');
    });

    document.getElementById('prevS4').addEventListener('click', () => renderScene(2));
    document.getElementById('goArenaAfter').addEventListener('click', () => switchTab('arena'));
  }

  // ---------- PANEL 2: DEBATE ARENA ----------
  function renderArena() {
    const el = document.getElementById('arenaContainer');
    const rounds = DATA.lesson153.arena;
    const idx = Math.min(state.arenaIdx, rounds.length - 1);
    const cur = rounds[idx];

    const dots = rounds.map((r, i) => {
      const cls = state.arenaSolved.includes(r.id) ? 'done' : (i === idx ? 'now' : '');
      return `<div class="arena-dot ${cls}"></div>`;
    }).join('');

    el.innerHTML = `
      <div class="scene-header">
        <div>
          <span class="scene-kicker">⚔️ 第 153 课辩经擂台 · 第 ${idx + 1} / ${rounds.length} 关</span>
          <h2 class="scene-title">你能接住对方的发难吗？</h2>
        </div>
        <button id="btnSpeakOpp" class="btn-soft" type="button">🔊 听对手发难</button>
      </div>
      <div class="arena-progress">${dots}</div>
      <div class="opp-speech">
        <div class="opp-name">${cur.opponent} 发难：</div>
        <div style="font-size:15.5px; font-weight:600;">${cur.speech}</div>
      </div>
      <div class="choice-list" id="arenaChoices">
        ${cur.options.map((opt, i) => `<button class="choice-btn" data-idx="${i}" type="button">${opt.text}</button>`).join('')}
      </div>
      <div id="arenaFb" class="arena-feedback"></div>
      <div class="scene-footer">
        <button id="btnPrevArena" class="btn-soft" type="button" ${idx === 0 ? 'disabled style="opacity:.45;"' : ''}>← 上一关</button>
        <span style="font-size:13px; color:var(--muted);">已通关 ${state.arenaSolved.length} / ${rounds.length}</span>
        <button id="btnNextArena" class="btn-primary" type="button">${idx === rounds.length - 1 ? '去刷共修思考题 🎤' : '下一关 →'}</button>
      </div>
    `;

    document.getElementById('btnSpeakOpp').addEventListener('click', () => {
      Audio.playWoodfish(460);
      Audio.playClip('arena' + cur.id);
    });

    document.querySelectorAll('#arenaChoices .choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const opt = cur.options[Number(btn.dataset.idx)];
        const fb = document.getElementById('arenaFb');
        fb.className = 'arena-feedback show ' + (opt.ok ? 'ok' : 'no');
        fb.textContent = opt.fb;
        if (opt.ok) {
          btn.classList.add('correct');
          Audio.playSuccess();
          if (!state.arenaSolved.includes(cur.id)) {
            state.arenaSolved.push(cur.id);
            saveState();
            if (state.arenaSolved.length === rounds.length) spawnPetals(22);
          }
        } else {
          btn.classList.add('wrong');
          Audio.playHint();
        }
      });
    });

    document.getElementById('btnPrevArena').addEventListener('click', () => {
      if (state.arenaIdx > 0) { state.arenaIdx -= 1; saveState(); renderArena(); }
    });
    document.getElementById('btnNextArena').addEventListener('click', () => {
      if (state.arenaIdx < rounds.length - 1) { state.arenaIdx += 1; saveState(); renderArena(); }
      else switchTab('quiz');
    });
  }

  // ---------- PANEL 3: 9 STUDY QUESTIONS FLIPCARDS ----------
  function renderQuiz() {
    const grid = document.getElementById('quizGrid');
    const qs = DATA.lesson153.questions.filter((item) => {
      const done = state.masteredQ.includes(item.num);
      if (state.quizFilter === 'done') return done;
      if (state.quizFilter === 'todo') return !done;
      return true;
    });

    if (!qs.length) {
      grid.innerHTML = `<div class="scene-card" style="grid-column:1/-1; text-align:center;">🎉 该筛选下没有题目啦！可以切换到“全部 9 题”继续复习。</div>`;
      return;
    }

    grid.innerHTML = qs.map((item) => {
      const done = state.masteredQ.includes(item.num);
      return `
        <div class="flip-wrap">
          <div class="flip-card" id="qcard-${item.num}">
            <div class="flip-face flip-front">
              <div>
                <div style="display:flex; justify-content:space-between; align-items:center;">
                  <span class="q-num">思考题 ${item.num}</span>
                  <span style="font-size:12px; color:${done ? 'var(--sage)' : 'var(--muted)'}; font-weight:700;">${done ? '✅ 已掌握' : '待练习'}</span>
                </div>
                <div class="q-title">${item.q}</div>
              </div>
              <div class="card-actions">
                <button class="pill-btn" type="button" data-speak-q="${item.num}">🔊 听真人速答</button>
                <button class="btn-primary" style="padding:8px 14px; font-size:13px;" type="button" data-flip="${item.num}">翻看 30 秒速答 ↻</button>
              </div>
            </div>
            <div class="flip-face flip-back">
              <div>
                <div style="display:flex; justify-content:space-between; align-items:center;">
                  <span class="q-num" style="background:var(--sage-soft); color:var(--sage);">🎤 上麦速答骨架 · 题 ${item.num}</span>
                  <button class="pill-btn" style="padding:3px 9px;" type="button" data-flip="${item.num}">翻回 ↺</button>
                </div>
                <div class="q-skeleton">${item.skeleton}</div>
                <div class="q-detail"><strong>📚 四源定位：</strong>${item.sources}</div>
              </div>
              <div class="card-actions">
                <button class="pill-btn" type="button" data-speak-a="${item.num}">🔊 听速答示范</button>
                <button class="pill-btn ${done ? 'active' : ''}" type="button" data-master="${item.num}">${done ? '✅ 已掌握' : '标为已掌握'}</button>
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    grid.querySelectorAll('[data-flip]').forEach((b) => {
      b.addEventListener('click', () => {
        Audio.playWoodfish(620);
        document.getElementById('qcard-' + b.dataset.flip).classList.toggle('flipped');
      });
    });

    grid.querySelectorAll('[data-speak-q]').forEach((b) => {
      b.addEventListener('click', () => {
        Audio.playWoodfish(480);
        Audio.playClip('q' + b.dataset.speakQ);
      });
    });

    grid.querySelectorAll('[data-speak-a]').forEach((b) => {
      b.addEventListener('click', () => {
        Audio.playBowl(440, 1.0);
        Audio.playClip('q' + b.dataset.speakA);
      });
    });

    grid.querySelectorAll('[data-master]').forEach((b) => {
      b.addEventListener('click', () => {
        const n = Number(b.dataset.master);
        const i = state.masteredQ.indexOf(n);
        if (i >= 0) {
          state.masteredQ.splice(i, 1);
          Audio.playWoodfish(400);
        } else {
          state.masteredQ.push(n);
          Audio.playSuccess();
          if (state.masteredQ.length === DATA.lesson153.questions.length) spawnPetals(20);
        }
        saveState();
        renderQuiz();
      });
    });
  }

  // ---------- PANEL 4: MACRO MAP ----------
  function renderMaps() {
    document.getElementById('campaignsGrid').innerHTML = DATA.campaigns.map((c) => `
      <div class="camp-card ${c.status === 'active' ? 'active-camp' : ''}">
        <span class="camp-badge">${c.statusLabel}</span>
        <h3>${c.name}</h3>
        <p style="font-weight:700; color:var(--text); margin-bottom:4px;">${c.lessons} · 对手：${c.opponents}</p>
        <p>${c.summary}</p>
        <span class="camp-link">🔗 ${c.crossLink}</span>
      </div>
    `).join('');

    document.getElementById('c1Rounds').innerHTML = DATA.campaign1Rounds.map((r) => `
      <div class="round-item">
        <span class="round-tag">${r.lesson}</span>
        <div>
          <strong style="font-size:14.5px;">${r.title}</strong>
          <div style="font-size:13px; color:var(--danger); margin-top:2px;">🎭 发难：${r.opp}</div>
          <div style="font-size:13px; color:var(--sage); margin-top:2px;">⚔️ 反杀：${r.ans}</div>
        </div>
      </div>
    `).join('');

    document.getElementById('opponentsGrid').innerHTML = DATA.opponents.map((o) => `
      <div class="camp-card">
        <span class="camp-badge">${o.group}</span>
        <h3>${o.name}</h3>
        <p><strong>底牌：</strong>${o.belief}</p>
        <p style="color:var(--sage); margin-bottom:0;"><strong>死穴：</strong>${o.crack}</p>
      </div>
    `).join('');
  }

  // ---------- Global Controls Binding ----------
  function init() {
    if (state.night) {
      document.body.classList.add('night');
      document.getElementById('btnNight').classList.add('active');
    }

    renderPodcastBar();
    renderMaps();
    renderArena();
    renderQuiz();
    renderScene(state.scene);

    // Activate saved tab
    document.querySelectorAll('.tab-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === state.tab);
      b.addEventListener('click', () => switchTab(b.dataset.tab));
    });
    document.querySelectorAll('.panel').forEach((p) => p.classList.toggle('active', p.id === 'panel-' + state.tab));

    // Scene stepper buttons
    document.querySelectorAll('.scene-pill').forEach((b) => {
      b.addEventListener('click', () => {
        Audio.playWoodfish(520);
        renderScene(Number(b.dataset.scene));
      });
    });

    // Hero actions
    document.getElementById('btnWelcomeSpeak').addEventListener('click', () => {
      Audio.playBowl(396, 1.6);
      Audio.playClip('welcome');
    });
    document.getElementById('btnJumpArena').addEventListener('click', () => switchTab('arena'));

    // Topbar buttons
    document.getElementById('btnTestAudio').addEventListener('click', () => {
      Audio.testAudio();
    });

    document.getElementById('btnSound').addEventListener('click', function () {
      const next = !Audio.getSoundEnabled();
      Audio.setSoundEnabled(next);
      this.textContent = next ? '🔊 音效开' : '🔇 音效关';
      this.classList.toggle('active', next);
      if (next) Audio.playWoodfish(580);
    });

    const rates = [1.0, 1.15, 1.3, 0.85];
    let rIdx = 0;
    document.getElementById('btnRate').addEventListener('click', function () {
      rIdx = (rIdx + 1) % rates.length;
      Audio.setRate(rates[rIdx]);
      this.textContent = `🗣️ 语速 ${rates[rIdx]}x`;
      Audio.playWoodfish(540);
    });

    document.getElementById('btnStopVoice').addEventListener('click', () => {
      Audio.stopSpeak();
      Audio.playWoodfish(360);
    });

    document.getElementById('btnNight').addEventListener('click', function () {
      state.night = !state.night;
      document.body.classList.toggle('night', state.night);
      this.classList.toggle('active', state.night);
      Audio.playWoodfish(460);
      saveState();
    });

    // Quiz filters
    document.querySelectorAll('#quizFilter .seg-btn').forEach((b) => {
      b.addEventListener('click', () => {
        Audio.playWoodfish(540);
        document.querySelectorAll('#quizFilter .seg-btn').forEach((x) => x.classList.remove('active'));
        b.classList.add('active');
        state.quizFilter = b.dataset.filter;
        saveState();
        renderQuiz();
      });
    });

    document.getElementById('btnResetFlips').addEventListener('click', () => {
      Audio.playWoodfish(500);
      document.querySelectorAll('.flip-card.flipped').forEach((c) => c.classList.remove('flipped'));
    });

    updateProgress();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
