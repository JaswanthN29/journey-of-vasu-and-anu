/**
 * Interactive Book Application Engine (Minimalist Distraction-Free Edition)
 */

document.addEventListener('DOMContentLoaded', () => {
  const story = window.STORY_DATA;
  if (!story) {
    console.error('Story data not found!');
    return;
  }

  // --- State Variables ---
  let currentPageIndex = 0; // 0 = Cover, 1..4 = Parts
  const totalPages = story.parts.length + 1; // Cover + 4 Parts
  let isSoundEnabled = true;
  let isSpeaking = false;
  let synth = window.speechSynthesis;
  let currentUtterance = null;
  let currentFontSize = parseFloat(localStorage.getItem('book_font_size')) || 1.15;
  let currentTheme = localStorage.getItem('book_theme') || 'parchment';
  let hasSwipedBefore = localStorage.getItem('book_has_swiped') === 'true';

  // --- DOM Elements ---
  const bookElement = document.getElementById('bookContainer');
  const navControls = document.getElementById('navControls');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const pageIndicator = document.getElementById('pageIndicator');
  const progressDots = document.getElementById('progressDots');
  const swipeHint = document.getElementById('swipeHint');

  const menuToggleBtn = document.getElementById('menuToggleBtn');
  const mainToolbar = document.getElementById('mainToolbar');
  const closeMenuBtn = document.getElementById('closeMenuBtn');

  const tapLeft = document.getElementById('tapLeft');
  const tapRight = document.getElementById('tapRight');

  const themeBtn = document.getElementById('themeBtn');
  const fontPlusBtn = document.getElementById('fontPlusBtn');
  const fontMinusBtn = document.getElementById('fontMinusBtn');
  const ttsBtn = document.getElementById('ttsBtn');
  const soundBtn = document.getElementById('soundBtn');
  const tocBtn = document.getElementById('tocBtn');
  const shareBtn = document.getElementById('shareBtn');
  
  const tocModal = document.getElementById('tocModal');
  const shareModal = document.getElementById('shareModal');
  const closeTocBtn = document.getElementById('closeTocBtn');
  const closeShareBtn = document.getElementById('closeShareBtn');
  const tocList = document.getElementById('tocList');

  // --- Distraction-Free Controls Toggle ---
  function toggleControls() {
    const isOpen = mainToolbar.classList.contains('open');
    if (isOpen) {
      closeControls();
    } else {
      openControls();
    }
  }

  function openControls() {
    mainToolbar.classList.add('open');
    navControls.classList.remove('hidden');
  }

  function closeControls() {
    mainToolbar.classList.remove('open');
    navControls.classList.add('hidden');
  }

  menuToggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleControls();
  });

  closeMenuBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    closeControls();
  });

  // Close controls if user clicks outside of them
  document.addEventListener('click', (e) => {
    if (!mainToolbar.contains(e.target) && 
        !navControls.contains(e.target) && 
        e.target !== menuToggleBtn &&
        !e.target.classList.contains('tap-zone')) {
      closeControls();
    }
  });

  // --- Web Audio API Page Flip Sound Synthesizer ---
  let audioCtx = null;

  function triggerHapticFeedback() {
    if (navigator.vibrate) {
      try { navigator.vibrate(12); } catch(e){}
    }
  }

  function playPageFlipSound() {
    triggerHapticFeedback();
    if (!isSoundEnabled) return;

    try {
      if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }

      const bufferSize = audioCtx.sampleRate * 0.14;
      const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = audioCtx.createBufferSource();
      noise.buffer = buffer;

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 850;
      filter.Q.value = 1.4;

      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(0.09, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.13);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);

      noise.start();
    } catch (e) {
      console.log('Audio playback context error:', e);
    }
  }

  // --- Render Book Pages & Progress Dots ---
  function buildBookPages() {
    bookElement.innerHTML = '';

    // 1. Cover Page
    const coverPage = document.createElement('div');
    coverPage.className = 'page cover-page active';
    coverPage.id = 'page-0';
    if (story.metadata.coverImage) {
      coverPage.style.backgroundImage = `linear-gradient(135deg, rgba(15,12,10,0.88), rgba(25,18,12,0.95)), url('${story.metadata.coverImage}')`;
    }
    coverPage.innerHTML = `
      <div class="cover-header">
        <div class="book-badge">★ ORIGINAL EDITION ★</div>
        <h1>${story.metadata.title}</h1>
        <div class="subtitle">${story.metadata.subtitle}</div>
      </div>
      <div class="cover-ornament">❖</div>
      <div class="cover-footer">
        <div class="cover-author">BY ${story.metadata.author.toUpperCase()}</div>
        <button class="btn-open-book" id="openBookBtn">BEGIN READING ➔</button>
      </div>
    `;
    bookElement.appendChild(coverPage);

    // 2. Story Pages (Part I - IV)
    story.parts.forEach((part, index) => {
      const pageIndex = index + 1;
      const pageDiv = document.createElement('div');
      pageDiv.className = 'page';
      pageDiv.id = `page-${pageIndex}`;

      const paragraphsHtml = part.content.map(p => `<p>${p}</p>`).join('');
      const quoteHtml = part.quote ? `<div class="story-quote-box">"${part.quote}"</div>` : '';

      pageDiv.innerHTML = `
        <div class="story-page-content">
          <div class="part-header">
            <h2 class="part-title">${part.title}</h2>
            <div class="part-epigraph">${part.epigraph || ''}</div>
          </div>
          <div class="story-body">
            ${paragraphsHtml}
            ${quoteHtml}
          </div>
          <div class="part-footer">
            <span>${story.metadata.title}</span>
            <span>${part.footerNote || `Page ${pageIndex} of ${story.parts.length}`}</span>
          </div>
        </div>
      `;
      bookElement.appendChild(pageDiv);
    });

    // Populate Table of Contents
    tocList.innerHTML = '';
    
    const coverItem = document.createElement('li');
    coverItem.className = 'toc-item active';
    coverItem.innerHTML = `<span>Book Cover & Title</span> <span>Cover</span>`;
    coverItem.addEventListener('click', () => { goToPage(0); closeModal(tocModal); });
    tocList.appendChild(coverItem);

    story.parts.forEach((part, idx) => {
      const pIdx = idx + 1;
      const li = document.createElement('li');
      li.className = 'toc-item';
      li.innerHTML = `<span>${part.title}</span> <span>Part ${part.partNumber}</span>`;
      li.addEventListener('click', () => {
        goToPage(pIdx);
        closeModal(tocModal);
      });
      tocList.appendChild(li);
    });

    // Build Progress Dots
    progressDots.innerHTML = '';
    for (let i = 0; i < totalPages; i++) {
      const dot = document.createElement('div');
      dot.className = i === 0 ? 'dot active' : 'dot';
      dot.addEventListener('click', (e) => { e.stopPropagation(); goToPage(i); });
      progressDots.appendChild(dot);
    }

    // Bind cover page button
    document.getElementById('openBookBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      goToPage(1);
    });
  }

  // --- Page Navigation Engine ---
  function goToPage(index) {
    if (index < 0 || index >= totalPages) return;

    stopTTS();
    closeControls(); // Keep view 100% clean when turning pages

    const pages = document.querySelectorAll('.page');
    pages.forEach((p, idx) => {
      p.classList.remove('active');
      if (idx === index) {
        p.classList.add('active');
        p.scrollTop = 0;
      }
    });

    currentPageIndex = index;
    playPageFlipSound();
    updateUIControls();
    localStorage.setItem('book_bookmark_page', currentPageIndex);

    if (currentPageIndex > 0 && !hasSwipedBefore) {
      hasSwipedBefore = true;
      localStorage.setItem('book_has_swiped', 'true');
      if (swipeHint) swipeHint.style.opacity = '0';
    }
  }

  function updateUIControls() {
    prevBtn.disabled = (currentPageIndex === 0);
    nextBtn.disabled = (currentPageIndex === totalPages - 1);

    if (currentPageIndex === 0) {
      pageIndicator.textContent = "COVER";
    } else {
      pageIndicator.textContent = `PART ${currentPageIndex} OF ${story.parts.length}`;
    }

    const dots = document.querySelectorAll('.progress-dots .dot');
    dots.forEach((dot, idx) => {
      dot.classList.toggle('active', idx === currentPageIndex);
    });

    const tocItems = document.querySelectorAll('.toc-item');
    tocItems.forEach((item, idx) => {
      item.classList.toggle('active', idx === currentPageIndex);
    });
  }

  // --- Side Tap Zones ---
  tapLeft.addEventListener('click', (e) => {
    e.stopPropagation();
    goToPage(currentPageIndex - 1);
  });

  tapRight.addEventListener('click', (e) => {
    e.stopPropagation();
    goToPage(currentPageIndex + 1);
  });

  // --- Theme Management ---
  function applyTheme(theme) {
    currentTheme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('book_theme', theme);

    const themeLabel = themeBtn.querySelector('.btn-label');
    const themeIcon = themeBtn.querySelector('.icon');

    if (theme === 'dark') {
      if (themeIcon) themeIcon.textContent = '🌙';
      if (themeLabel) themeLabel.textContent = 'Dark';
    } else if (theme === 'light') {
      if (themeIcon) themeIcon.textContent = '☀️';
      if (themeLabel) themeLabel.textContent = 'Light';
    } else {
      if (themeIcon) themeIcon.textContent = '📜';
      if (themeLabel) themeLabel.textContent = 'Sepia';
    }
  }

  themeBtn.addEventListener('click', () => {
    if (currentTheme === 'parchment') applyTheme('light');
    else if (currentTheme === 'light') applyTheme('dark');
    else applyTheme('parchment');
  });

  // --- Font Resizing ---
  function applyFontSize(size) {
    currentFontSize = Math.max(0.92, Math.min(1.45, size));
    document.documentElement.style.setProperty('--font-size-base', `${currentFontSize}rem`);
    localStorage.setItem('book_font_size', currentFontSize);
  }

  fontPlusBtn.addEventListener('click', () => applyFontSize(currentFontSize + 0.08));
  fontMinusBtn.addEventListener('click', () => applyFontSize(currentFontSize - 0.08));

  // --- Audio / Sound Effects Toggle ---
  soundBtn.addEventListener('click', () => {
    isSoundEnabled = !isSoundEnabled;
    soundBtn.classList.toggle('active', isSoundEnabled);
    const soundLabel = soundBtn.querySelector('.btn-label');
    const soundIcon = soundBtn.querySelector('.icon');
    
    if (soundIcon) soundIcon.textContent = isSoundEnabled ? '🔊' : '🔇';
    if (soundLabel) soundLabel.textContent = isSoundEnabled ? 'Sound' : 'Mute';
  });

  // --- Text-To-Speech (TTS) Narrator ---
  function toggleTTS() {
    if (!synth) {
      alert('Text-to-Speech narration is not supported in this browser.');
      return;
    }

    if (isSpeaking) {
      stopTTS();
    } else {
      startTTS();
    }
  }

  function startTTS() {
    if (currentPageIndex === 0) {
      goToPage(1);
    }

    const currentPart = story.parts[currentPageIndex - 1];
    if (!currentPart) return;

    const fullText = `${currentPart.title}. ${currentPart.content.join(' ')}`;
    currentUtterance = new SpeechSynthesisUtterance(fullText);
    currentUtterance.rate = 0.95;
    currentUtterance.pitch = 1.0;

    currentUtterance.onstart = () => {
      isSpeaking = true;
      ttsBtn.classList.add('active');
      const ttsLabel = ttsBtn.querySelector('.btn-label');
      const ttsIcon = ttsBtn.querySelector('.icon');
      if (ttsIcon) ttsIcon.textContent = '⏸️';
      if (ttsLabel) ttsLabel.textContent = 'Pause';
    };

    currentUtterance.onend = () => {
      stopTTS();
      if (currentPageIndex < totalPages - 1) {
        goToPage(currentPageIndex + 1);
        startTTS();
      }
    };

    currentUtterance.onerror = () => stopTTS();

    synth.speak(currentUtterance);
  }

  function stopTTS() {
    if (synth && synth.speaking) {
      synth.cancel();
    }
    isSpeaking = false;
    ttsBtn.classList.remove('active');
    const ttsLabel = ttsBtn.querySelector('.btn-label');
    const ttsIcon = ttsBtn.querySelector('.icon');
    if (ttsIcon) ttsIcon.textContent = '🎧';
    if (ttsLabel) ttsLabel.textContent = 'Listen';
  }

  ttsBtn.addEventListener('click', toggleTTS);

  // --- Modal Helpers ---
  function openModal(modal) {
    closeControls();
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeModal(modal) {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }

  tocBtn.addEventListener('click', () => openModal(tocModal));
  shareBtn.addEventListener('click', () => openModal(shareModal));
  closeTocBtn.addEventListener('click', () => closeModal(tocModal));
  closeShareBtn.addEventListener('click', () => closeModal(shareModal));

  [tocModal, shareModal].forEach(m => {
    m.addEventListener('click', (e) => {
      if (e.target === m) closeModal(m);
    });
  });

  // --- Copy Link & Share ---
  document.getElementById('copyUrlBtn').addEventListener('click', () => {
    const url = 'https://jaswanthn29.github.io/journey-of-vasu-and-anu/';
    navigator.clipboard.writeText(url).then(() => {
      const btn = document.getElementById('copyUrlBtn');
      const origText = btn.textContent;
      btn.textContent = '✓ Link Copied!';
      setTimeout(() => btn.textContent = origText, 2000);
    });
  });

  // --- Keyboard Navigation ---
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === ' ') {
      goToPage(currentPageIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      goToPage(currentPageIndex - 1);
    } else if (e.key === 'Escape') {
      closeControls();
      closeModal(tocModal);
      closeModal(shareModal);
    }
  });

  // --- Touch Swipe Navigation for Mobile Devices ---
  let touchStartX = 0;
  let touchStartY = 0;
  let touchEndX = 0;
  let touchEndY = 0;

  bookElement.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].screenX;
    touchStartY = e.changedTouches[0].screenY;
  }, { passive: true });

  bookElement.addEventListener('touchend', (e) => {
    touchEndX = e.changedTouches[0].screenX;
    touchEndY = e.changedTouches[0].screenY;
    handleSwipe();
  }, { passive: true });

  function handleSwipe() {
    const diffX = touchEndX - touchStartX;
    const diffY = touchEndY - touchStartY;

    if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 40) {
      if (diffX < 0) {
        goToPage(currentPageIndex + 1);
      } else {
        goToPage(currentPageIndex - 1);
      }
    }
  }

  prevBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    goToPage(currentPageIndex - 1);
  });

  nextBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    goToPage(currentPageIndex + 1);
  });

  // --- Initial Setup ---
  buildBookPages();
  applyTheme(currentTheme);
  applyFontSize(currentFontSize);

  const savedPage = parseInt(localStorage.getItem('book_bookmark_page'), 10);
  if (!isNaN(savedPage) && savedPage >= 0 && savedPage < totalPages) {
    goToPage(savedPage);
  } else {
    goToPage(0);
  }
});
