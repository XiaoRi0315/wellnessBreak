// 疫起放鬆：原生 JavaScript 互動模組（多頁面共用版）
(() => {
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

  // Mobile navigation toggle
  const menuToggle = $('#menuToggle');
  const mainNav = $('#mainNav');
  if (menuToggle && mainNav) {
    menuToggle.addEventListener('click', () => {
      const open = menuToggle.getAttribute('aria-expanded') !== 'true';
      menuToggle.setAttribute('aria-expanded', String(open));
      mainNav.classList.toggle('open', open);
    });
  }

  // Music player (僅在 music.html 執行)
  const audio = $('#audioPlayer');
  if (audio) {
    const tracks = window.TRACKS_DATA || [];
    const defaultCover = 'https://images.unsplash.com/photo-1519682337058-a94d519337bc?auto=format&fit=crop&w=900&q=85';
    const playIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="7,4 20,12 7,20" fill="currentColor" stroke="none"/></svg>';
    const pauseIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/></svg>';
    const playBtn = $('#playPause'), seek = $('#seekBar'), albumImg = $('#albumImage');
    let trackIndex = 0, filteredMood = 'all';
    const formatTime = s => !Number.isFinite(s) ? '0:00' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

    function renderTracks() {
      const list = $('#trackList');
      list.innerHTML = '';
      const visible = tracks.filter(t => filteredMood === 'all' || t.mood === filteredMood);
      $('#trackCount').textContent = `${String(visible.length).padStart(2, '0')} TRACKS`;
      if (!visible.length) {
        list.innerHTML = `<p class="demo-disclaimer" style="border-top:0;padding:24px 10px;">此分類目前尚未放入曲目，可在 tracks.js 中新增。</p>`;
        return;
      }
      tracks.forEach((track, index) => {
        if (filteredMood !== 'all' && track.mood !== filteredMood) return;
        const button = document.createElement('button');
        button.className = `track-row${index === trackIndex ? ' selected' : ''}`;
        button.innerHTML = `<span class="track-no">${String(index + 1).padStart(2, '0')}</span><span class="track-info"><strong></strong><small>${track.artist}</small></span><span class="track-duration">${track.duration || ''}</span><span class="track-play">▶</span>`;
        $('.track-info strong', button).textContent = track.title;
        button.addEventListener('click', () => loadTrack(index, true));
        list.append(button);
      });
    }
    function loadTrack(index, autoplay = false) {
      if (!tracks.length) return;
      trackIndex = (index + tracks.length) % tracks.length;
      const track = tracks[trackIndex];
      audio.src = track.src;
      audio.load();
      if (albumImg) {
        albumImg.src = track.cover || defaultCover;
        albumImg.alt = `${track.title} 音樂封面`;
      }
      $('#trackTitle').textContent = track.title;
      $('#trackArtist').textContent = track.artist;
      renderTracks();
      if (autoplay) audio.play().then(() => setPlaying(true)).catch(() => {
        setPlaying(false);
        $('#trackArtist').textContent = '無法連線播放，請稍後再試。';
      });
    }
    function setPlaying(playing) {
      playBtn.innerHTML = playing ? pauseIcon : playIcon;
      playBtn.setAttribute('aria-label', playing ? '暫停' : '播放');
    }
    playBtn.addEventListener('click', () => {
      if (!tracks.length) return;
      if (!audio.src) loadTrack(trackIndex);
      if (audio.paused) audio.play().then(() => setPlaying(true)).catch(() => {
        $('#trackArtist').textContent = '音源暫時無法載入，請檢查檔案路徑。';
      });
      else {
        audio.pause();
        setPlaying(false);
      }
    });
    $('#prevTrack').addEventListener('click', () => loadTrack(trackIndex - 1, true));
    $('#nextTrack').addEventListener('click', () => loadTrack(trackIndex + 1, true));
    $('#volume').addEventListener('input', e => audio.volume = Number(e.target.value));
    audio.volume = .7;
    audio.addEventListener('timeupdate', () => {
      if (Number.isFinite(audio.duration)) {
        seek.value = audio.currentTime / audio.duration * 100;
        $('#currentTime').textContent = formatTime(audio.currentTime);
        $('#duration').textContent = formatTime(audio.duration);
      }
    });
    audio.addEventListener('ended', () => loadTrack(trackIndex + 1, true));
    audio.addEventListener('pause', () => setPlaying(false));
    audio.addEventListener('play', () => setPlaying(true));
    seek.addEventListener('input', () => {
      if (Number.isFinite(audio.duration)) audio.currentTime = Number(seek.value) / 100 * audio.duration;
    });
    $$('.mood-tab').forEach(tab => tab.addEventListener('click', () => {
      $$('.mood-tab').forEach(t => t.classList.toggle('active', t === tab));
      filteredMood = tab.dataset.filter;
      renderTracks();
    }));
    loadTrack(0);
  }

  // Video queue — YouTube 版（僅在 video.html 執行）
  const mainYoutube = $('#mainYoutube');
  if (mainYoutube) {
    const videoItems = window.VIDEOS_DATA || [];
    let currentVideoIndex = 0;

    // 將各種 YouTube 網址自動轉為 videoId
    function getYoutubeId(url) {
      if (!url) return '';
      try {
        const parsed = new URL(url);
        if (parsed.hostname.includes('youtu.be')) {
          return parsed.pathname.slice(1).split('/')[0];
        } else if (parsed.pathname.includes('/embed/')) {
          return parsed.pathname.split('/embed/')[1].split('/')[0];
        } else if (parsed.pathname.includes('/shorts/')) {
          return parsed.pathname.split('/shorts/')[1].split('/')[0];
        }
        return parsed.searchParams.get('v') || '';
      } catch {
        return '';
      }
    }

    function selectVideo(index) {
      if (!videoItems.length) return;
      currentVideoIndex = index;
      const data = videoItems[index];
      $$('.video-item').forEach((el, i) => el.classList.toggle('active', i === index));

      // 若頁面有保留這些資訊欄才更新，避免報錯中斷載入
      if ($('#videoTag')) $('#videoTag').textContent = data.tag || '';
      if ($('#videoHeading')) $('#videoHeading').textContent = data.title;
      if ($('#videoDescription')) $('#videoDescription').textContent = data.description || '';
      if ($('#videoIndex')) $('#videoIndex').textContent = `${String(index + 1).padStart(2, '0')} / ${String(videoItems.length).padStart(2, '0')}`;

      const videoId = getYoutubeId(data.youtubeUrl);
      const embedUrl = videoId ? `https://www.youtube.com/embed/${videoId}?rel=0` : '';
      const placeholder = $('#videoPlaceholder');
      const sourceLink = $('#videoSourceLink');

      if (data.playable && embedUrl) {
        mainYoutube.src = embedUrl;
        mainYoutube.classList.remove('hidden');
        if (placeholder) placeholder.classList.add('hidden');
        if (sourceLink) {
          sourceLink.href = data.youtubeUrl;
          sourceLink.textContent = '在 YouTube 開啟 ↗';
          sourceLink.style.display = 'inline-block';
        }
      } else {
        mainYoutube.src = '';
        mainYoutube.classList.add('hidden');
        if (placeholder) placeholder.classList.remove('hidden');
        if (sourceLink) sourceLink.style.display = 'none';
      }
    }

    const queue = $('#videoQueueList');
    queue.innerHTML = '';
    videoItems.forEach((data, index) => {
      const btn = document.createElement('button');
      btn.className = `video-item${index === currentVideoIndex ? ' active' : ''}`;
      btn.innerHTML = `<span class="video-thumb ${data.thumbClass || 'thumb-one'}"><b>${String(index + 1).padStart(2, '0')}</b><i>${data.playable && data.youtubeUrl ? '▶' : '＋'}</i></span><span class="video-item-title"><strong></strong></span>`;
      $('strong', btn).textContent = data.title;
      btn.addEventListener('click', () => selectVideo(index));
      queue.appendChild(btn);
    });
    selectVideo(0);
  }

  // Games (僅在 games.html 執行)
  if ($('#seasonGame')) {
    // 任務 01：四季防疫行事曆
    const seasonCards = [
      {
        title: '登革熱（埃及斑蚊、白線斑蚊）',
        desc: '病媒蚊活躍度升高，容易透過叮咬傳播。最常在什麼時候開始升溫？',
        answer: 'spring',
        explain: '春季變暖後，埃及斑蚊與白線斑蚊變得活躍。記得清除積水容器並做好防蚊措施。'
      },
      {
        title: '細菌性腸胃炎（腸炎弧菌、沙門氏菌）',
        desc: '常見於生食、冷食受污染或保存不當，容易引發上吐下瀉。',
        answer: 'summer',
        explain: '氣候炎熱時細菌容易滋生，生食與冷食務必注意保鮮與衛生。'
      },
      {
        title: '諾羅病毒、輪狀病毒',
        desc: '屬於病毒性腸胃炎，常在群聚環境中快速傳播。',
        answer: 'autumn_winter',
        explain: '諾羅與輪狀病毒好發於秋、冬、春季，勤洗手是預防的關鍵。'
      },
      {
        title: '流行性感冒（Influenza）',
        desc: '病毒容易變異，每年流行病毒株不同，建議每年接種疫苗。',
        answer: 'autumn_winter',
        explain: '流感主要在入秋至隔年春天流行，每年 11 月下旬疫情開始升溫，建議提早接種疫苗。'
      },
      {
        title: '腺病毒',
        desc: '除了腹瀉外，還可能伴隨咳嗽、流鼻水等類似感冒的症狀。',
        answer: 'all_year',
        explain: '腺病毒全年皆可能流行，需隨時保持良好衛生習慣。'
      },
      {
        title: '鼻病毒、冠狀病毒（一般感冒）',
        desc: '會引起常見的呼吸道感冒症狀，如喉嚨痛、流鼻水。',
        answer: 'all_year',
        explain: '鼻病毒與一般冠狀病毒全年皆可能引起感冒，勤洗手、戴口罩能降低感染風險。'
      }
    ];
    const seasonLabels = [
      { key: 'spring', text: '春季變暖後' },
      { key: 'summer', text: '夏季炎熱時' },
      { key: 'autumn_winter', text: '秋、冬至隔年春' },
      { key: 'all_year', text: '全年皆可能' }
    ];
    let sIndex = 0, sScore = 0, sAnswered = false;
    function renderSeason() {
      const card = seasonCards[sIndex];
      sAnswered = false;
      $('#seasonCardTitle').textContent = `卡片 ${sIndex + 1}：${card.title}`;
      $('#seasonCardDesc').textContent = card.desc;
      $('#seasonProgress').textContent = `已完成 ${sIndex} / ${seasonCards.length} 張・答對 ${sScore} 張`;
      $('#seasonProgressBar').style.width = `${(sIndex / seasonCards.length) * 100}%`;
      $('#seasonFeedback').className = 'answer-panel';
      $('#seasonFeedback').textContent = '選擇這項傳染病或病媒最容易流行的時段。';
      $('#nextSeason').classList.add('hidden');
      const wrap = $('#seasonOptions');
      wrap.innerHTML = '';
      seasonLabels.forEach(item => {
        const b = document.createElement('button');
        b.className = 'quiz-option';
        b.textContent = item.text;
        b.addEventListener('click', () => {
          if (sAnswered) return;
          sAnswered = true;
          const ok = item.key === card.answer;
          if (ok) sScore++;
          $$('.quiz-option', wrap).forEach((btn, bi) => {
            btn.disabled = true;
            if (seasonLabels[bi].key === card.answer) btn.classList.add('correct');
            else if (seasonLabels[bi].key === item.key && !ok) btn.classList.add('wrong');
          });
          $('#seasonFeedback').className = `answer-panel ${ok ? 'success' : 'error'}`;
          $('#seasonFeedback').textContent = `${ok ? '答對了！' : '差一點點！'}${card.explain}`;
          $('#seasonProgress').textContent = `已完成 ${sIndex + 1} / ${seasonCards.length} 張・答對 ${sScore} 張`;
          $('#seasonProgressBar').style.width = `${((sIndex + 1) / seasonCards.length) * 100}%`;
          const nextBtn = $('#nextSeason');
          nextBtn.textContent = sIndex < seasonCards.length - 1 ? '下一張卡片 →' : '查看結果 →';
          nextBtn.classList.remove('hidden');
        });
        wrap.appendChild(b);
      });
    }
    $('#nextSeason').addEventListener('click', () => {
      if (sIndex < seasonCards.length - 1) { sIndex++; renderSeason(); }
      else {
        $('#seasonCardTitle').textContent = '四季行事曆完成！';
        $('#seasonCardDesc').textContent = `你在 ${seasonCards.length} 張卡片中，成功答對 ${sScore} 張。`;
        $('#seasonOptions').innerHTML = '';
        $('#nextSeason').classList.add('hidden');
        const panel = $('#seasonFeedback');
        panel.className = `answer-panel ${sScore >= 4 ? 'success' : 'error'}`;
        if (sScore === seasonCards.length) {
          panel.textContent = '滿分過關！你對四季傳染病的流行時機非常清楚，記住三大日常防護策略：勤洗手、戴口罩、接種疫苗！';
        } else if (sScore >= 4) {
          panel.textContent = '表現很不錯！大部分季節性風險都答對了，再稍微留意答錯的卡片，日常防護就更完整。';
        } else {
          panel.textContent = '這次有點小失誤沒關係，按右上角「重新開始」再熟悉一下各季節好發的傳染病吧！';
        }
      }
    });
    $('#resetSeason').addEventListener('click', () => { sIndex = 0; sScore = 0; renderSeason(); });
    renderSeason();

    // 任務 02：急診分流站（感冒 vs 流感）
    const triageCases = [
      {
        title: '病人 A：25 歲上班族',
        scenario: '「昨天開始覺得喉嚨微痛、有一點流鼻水，沒有發燒，精神還算正常，也能正常吃飯。」',
        options: ['較像一般感冒：多休息、多喝水並注意個人衛生', '疑似流感：需立即住院觀察併發症'],
        answer: 0,
        explain: '一般感冒由數百種病毒引起，主要症狀為喉嚨痛與流鼻水，症狀通常較輕微。'
      },
      {
        title: '病人 B：32 歲一般成人',
        scenario: '「今天突然高燒、頭痛，全身肌肉痠痛到幾乎爬不起來，還伴隨明顯倦怠感與咳嗽。」',
        options: ['較像一般感冒：吃點喉糖繼續上班就好', '疑似流感：立即戴口罩就醫、依醫囑服藥並在家休息'],
        answer: 1,
        explain: '流感症狀比一般感冒嚴重，常有發燒、肌肉痠痛與全身倦怠，出現類流感症狀應戴口罩就醫並落實生病在家休息。'
      },
      {
        title: '病人 C：72 歲長者（有慢性病史）',
        scenario: '「這兩天開始發燒、咳嗽且非常疲累，本身有心血管疾病與糖尿病。」',
        options: ['屬於流感高危險群，應儘速就醫警覺肺炎、心肌炎等併發症', '等一個星期沒好再去看醫生即可'],
        answer: 0,
        explain: '嬰幼兒、孕婦、年長者及慢性病患者感染流感後，可能引發肺炎、腦炎、心肌炎等重症，需特別提高警覺。'
      },
      {
        title: '病人 D：健康年輕人詢問疫苗時機',
        scenario: '「聽說每年 11 月下旬流感升溫，我 12 月初再去打公費疫苗來得及嗎？」',
        options: ['完全沒問題，打完當天立刻有保護力', '建議 10 月開打後盡早接種，因為打完需至少 2 週才產生保護力'],
        answer: 1,
        explain: '疫苗接種後至少需要 2 週才能產生保護力，建議在疫情升溫前儘早接種。'
      },
      {
        title: '病人 E：剛打完流感疫苗的民眾',
        scenario: '「我已經打完流感疫苗了，今年應該完全不會得流感，也不用洗手戴口罩了吧？」',
        options: ['對，疫苗提供 100% 終身免疫', '不對，病毒易突變且仍可能感染其他型別，仍需勤洗手與注意咳嗽禮節'],
        answer: 1,
        explain: '流感疫苗平均保護力約 30%～80%，健康成人達 70%～90%，但仍需搭配日常防疫習慣才能降低風險。'
      }
    ];
    let tIndex = 0, tScore = 0, tAnswered = false;
    function renderTriage() {
      const c = triageCases[tIndex];
      tAnswered = false;
      $('#triageTitle').textContent = c.title;
      $('#triageScenario').textContent = c.scenario;
      $('#triageProgress').textContent = `第 ${tIndex + 1} / ${triageCases.length} 位・判斷正確 ${tScore} 位`;
      $('#triageProgressBar').style.width = `${(tIndex / triageCases.length) * 100}%`;
      $('#triageFeedback').className = 'answer-panel';
      $('#triageFeedback').textContent = '請協助這位病人進行初步分流判斷。';
      $('#nextTriage').classList.add('hidden');
      const wrap = $('#triageOptions');
      wrap.innerHTML = '';
      c.options.forEach((opt, i) => {
        const b = document.createElement('button');
        b.className = 'quiz-option';
        b.textContent = opt;
        b.addEventListener('click', () => {
          if (tAnswered) return;
          tAnswered = true;
          const ok = i === c.answer;
          if (ok) tScore++;
          $$('.quiz-option', wrap).forEach((btn, bi) => {
            btn.disabled = true;
            if (bi === c.answer) btn.classList.add('correct');
            else if (bi === i && !ok) btn.classList.add('wrong');
          });
          $('#triageFeedback').className = `answer-panel ${ok ? 'success' : 'error'}`;
          $('#triageFeedback').textContent = `${ok ? '判斷正確！' : '再留意一下！'}${c.explain}`;
          $('#triageProgress').textContent = `第 ${tIndex + 1} / ${triageCases.length} 位・判斷正確 ${tScore} 位`;
          $('#triageProgressBar').style.width = `${((tIndex + 1) / triageCases.length) * 100}%`;
          const nextBtn = $('#nextTriage');
          nextBtn.textContent = tIndex < triageCases.length - 1 ? '下一位病人 →' : '查看結果 →';
          nextBtn.classList.remove('hidden');
        });
        wrap.appendChild(b);
      });
    }
    $('#nextTriage').addEventListener('click', () => {
      if (tIndex < triageCases.length - 1) { tIndex++; renderTriage(); }
      else {
        $('#triageTitle').textContent = '分流值班完成！';
        $('#triageScenario').textContent = `你在 ${triageCases.length} 位病人中，正確判斷了 ${tScore} 位。`;
        $('#triageOptions').innerHTML = '';
        $('#nextTriage').classList.add('hidden');
        const panel = $('#triageFeedback');
        panel.className = `answer-panel ${tScore >= 3 ? 'success' : 'error'}`;
        if (tScore === triageCases.length) {
          panel.textContent = '完美分流！你能準確區分一般感冒、流感與高危險群警訊。防疫原則：接種疫苗、勤洗手、有症狀戴口罩就醫並在家休息。';
        } else if (tScore >= 3) {
          panel.textContent = '判斷得不錯！大部分情境都掌握正確，記得特別留意高危險群的併發症風險與疫苗產生保護力的時間。';
        } else {
          panel.textContent = '感冒與流感確實很容易混淆！按右上角「重新開始」再練習一次，就能更熟悉關鍵差異。';
        }
      }
    });
    $('#resetTriage').addEventListener('click', () => { tIndex = 0; tScore = 0; renderTriage(); });
    renderTriage();

    // 任務 03：切斷傳播鏈（伊波拉三國交界）
    const ebolaSteps = [
      {
        title: '事件 1：確認伊波拉傳播方式',
        scenario: '幾內亞村莊出現高燒、嘔吐與出血個案，村民開始恐慌並問：「是不是連呼吸空氣都會傳染？」',
        activeNodes: ['guinea'],
        options: [
          { text: '說明主要透過血液、唾液等體液傳播（目前無飛沫傳染證據），重點是避免直接接觸體液', ok: true, delta: 0, msg: '正確！釐清傳播途徑能讓社區針對真正風險做好防護。' },
          { text: '保持沉默不解釋，讓恐慌自行蔓延', ok: false, delta: -25, msg: '資訊不清容易引發恐慌與誤解，不利於後續防疫。' }
        ]
      },
      {
        title: '事件 2：傳統葬禮習俗風險',
        scenario: '當地傳統葬禮有親吻、擁抱遺體的習俗，親友來自賴比瑞亞與獅子山，病毒恐隨喪葬儀式擴散。',
        activeNodes: ['guinea', 'liberia'],
        options: [
          { text: '強制禁止所有儀式而不做任何溝通，導致家屬偷偷舉行葬禮', ok: false, delta: -25, msg: '缺乏尊重與溝通的強制措施，反而會讓儀式地下化、加速擴散。' },
          { text: '與地方宗教及社區領袖合作，推行兼顧文化尊重的安全喪葬流程', ok: true, delta: 0, msg: '做得好！透過在地領袖合作，才能真正降低喪葬過程中的體液接觸風險。' }
        ]
      },
      {
        title: '事件 3：民眾不信任政府，把病人藏在家中',
        scenario: '三國交界處有居民擔心送醫就回不來，選擇把出現症狀的家人留在家中照顧。',
        activeNodes: ['guinea', 'liberia', 'sierra'],
        options: [
          { text: '建立透明溝通與社區志工關懷，說明及早照護能保護家人避免全家中標', ok: true, delta: 0, msg: '正確！信任是阻斷跨國疫情的關鍵，讓病患願意接受安全隔離與照護。' },
          { text: '派員強行破門帶走病人，不向家屬說明後續情況', ok: false, delta: -25, msg: '衝突會進一步破壞信任，讓更多疑似病例躲起來。' }
        ]
      },
      {
        title: '事件 4：潛伏期與接觸者追蹤',
        scenario: '一位曾經接觸過確診者、但目前完全沒有症狀的親友想回隔壁村莊，你該怎麼建議？',
        activeNodes: ['guinea', 'liberia', 'sierra'],
        options: [
          { text: '雖然沒有症狀時尚未具傳染力，但潛伏期達三週內，仍需進行健康監測與追蹤', ok: true, delta: 0, msg: '完美判斷！伊波拉潛伏期在三星期內，出現症狀時即開始具傳染力，早期追蹤能迅速切斷傳播鏈。' },
          { text: '目前沒有發燒就完全沒事，不用記錄也不用追蹤', ok: false, delta: -25, msg: '若未追蹤接觸者，一旦對方在三週內發病並具傳染力，就會引發新一波群聚。' }
        ]
      }
    ];
    let eIndex = 0, eScore = 100, eAnswered = false;
    function renderEbola() {
      const step = ebolaSteps[eIndex];
      eAnswered = false;
      $('#ebolaTitle').textContent = step.title;
      $('#ebolaScenario').textContent = step.scenario;
      $('#ebolaProgress').textContent = `回合 ${eIndex + 1} / ${ebolaSteps.length}・防線穩定度 ${eScore}`;
      $('#ebolaProgressBar').style.width = `${Math.max(0, eScore)}%`;
      $('#ebolaFeedback').className = 'answer-panel';
      $('#ebolaFeedback').textContent = '選擇你的公衛介入策略，守住三國防線。';
      $('#nextEbola').classList.add('hidden');
      $$('.node-badge').forEach(el => {
        el.classList.toggle('alert', step.activeNodes.includes(el.dataset.node));
      });
      const wrap = $('#ebolaOptions');
      wrap.innerHTML = '';
      step.options.forEach((opt, i) => {
        const b = document.createElement('button');
        b.className = 'quiz-option';
        b.textContent = opt.text;
        b.addEventListener('click', () => {
          if (eAnswered) return;
          eAnswered = true;
          eScore = Math.max(0, eScore + opt.delta);
          $$('.quiz-option', wrap).forEach((btn, bi) => {
            btn.disabled = true;
            if (step.options[bi].ok) btn.classList.add('correct');
            else if (bi === i && !opt.ok) btn.classList.add('wrong');
          });
          $('#ebolaFeedback').className = `answer-panel ${opt.ok ? 'success' : 'error'}`;
          $('#ebolaFeedback').textContent = `${opt.msg}${opt.delta < 0 ? `（防線 ${opt.delta}）` : '（防線穩固！）'}`;
          $('#ebolaProgress').textContent = `回合 ${eIndex + 1} / ${ebolaSteps.length}・防線穩定度 ${eScore}`;
          $('#ebolaProgressBar').style.width = `${Math.max(0, eScore)}%`;
          const nextBtn = $('#nextEbola');
          nextBtn.textContent = eIndex < ebolaSteps.length - 1 ? '下一個事件 →' : '查看結果 →';
          nextBtn.classList.remove('hidden');
        });
        wrap.appendChild(b);
      });
    }
    $('#nextEbola').addEventListener('click', () => {
      if (eIndex < ebolaSteps.length - 1) { eIndex++; renderEbola(); }
      else {
        $('#ebolaTitle').textContent = '任務結束！';
        $('#ebolaScenario').textContent = `最終防線穩定度為 ${eScore} / 100。`;
        $('#ebolaOptions').innerHTML = '';
        $('#nextEbola').classList.add('hidden');
        $$('.node-badge').forEach(el => el.classList.remove('alert'));
        const panel = $('#ebolaFeedback');
        panel.className = `answer-panel ${eScore >= 75 ? 'success' : 'error'}`;
        if (eScore === 100) {
          panel.textContent = '成功阻斷傳播鏈！你兼顧了科學知識、文化尊重與社會信任。';
        } else if (eScore >= 75) {
          panel.textContent = '防線大致守住了！再檢視一下扣除穩定度的事件，就能在跨國防疫中做得更完善。';
        } else {
          panel.textContent = '傳播鏈尚未完全阻斷，按右上角「重新開始」調整策略，再試試能否守住防線！';
        }
      }
    });
    $('#resetEbola').addEventListener('click', () => { eIndex = 0; eScore = 100; renderEbola(); });
    renderEbola();

    // 遊戲切換列
    const gamePanels = { season: '#seasonGame', triage: '#triageGame', ebola: '#ebolaGame' };
    $$('.game-switch').forEach(button => button.addEventListener('click', () => {
      const selected = button.dataset.game;
      $$('.game-switch').forEach(b => b.classList.toggle('active', b === button));
      Object.entries(gamePanels).forEach(([key, selector]) => $(selector).classList.toggle('hidden', key !== selected));
    }));
  }

  // Jokes (僅在 laugh.html 執行)
  if ($('#jokeText')) {
    const jokes = window.JOKES_DATA || [];
    let jokeIndex = 0;

    function renderJoke() {
      if (!jokes.length) return;
      const joke = jokes[jokeIndex];

      // 自動將全形逗號「，」後面的文字加上遮蓋效果（同一行顯示）
      const commaIndex = joke.text.indexOf('，');
      const jokeEl = $('#jokeText');
      if (commaIndex !== -1) {
        const question = joke.text.slice(0, commaIndex + 1);
        const punchline = joke.text.slice(commaIndex + 1);
        jokeEl.innerHTML = `${question}<span class="joke-spoiler" role="button" tabindex="0" aria-label="點開查看下一句">${punchline}</span>`;
        const spoiler = $('.joke-spoiler', jokeEl);
        const reveal = () => spoiler.classList.add('revealed');
        spoiler.addEventListener('click', reveal);
        spoiler.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            reveal();
          }
        });
      } else {
        jokeEl.innerHTML = joke.text;
      }

      $('#jokeCounter').textContent = `${String(jokeIndex + 1).padStart(2, '0')} — ${String(jokes.length).padStart(2, '0')}`;
      $('#jokeProgress').style.width = `${(jokeIndex + 1) / jokes.length * 100}%`;

      const imgWrap = $('#jokeImageWrap');
      const imgEl = $('#jokeImage');
      if (imgWrap && imgEl) {
        if (joke.image) {
          imgEl.src = joke.image;
          imgEl.alt = `第 ${jokeIndex + 1} 則笑話梗圖`;
          imgWrap.classList.remove('hidden');
        } else {
          imgEl.src = '';
          imgWrap.classList.add('hidden');
        }
      }

      $('#prevJoke').disabled = jokeIndex === 0;
      $('#prevJoke').style.opacity = jokeIndex === 0 ? '.45' : '1';
    }

    $('#nextJoke').addEventListener('click', () => {
      jokeIndex = (jokeIndex + 1) % jokes.length;
      renderJoke();
    });
    $('#prevJoke').addEventListener('click', () => {
      jokeIndex = (jokeIndex - 1 + jokes.length) % jokes.length;
      renderJoke();
    });
    renderJoke();
  }
})();