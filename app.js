/**
 * Interactive Book Application Engine (Pure Reader - Zero UI Menus)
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
  let hasSwipedBefore = localStorage.getItem('book_has_swiped') === 'true';

  // --- DOM Elements ---
  const bookElement = document.getElementById('bookContainer');
  const swipeHint = document.getElementById('swipeHint');
  const tapLeft = document.getElementById('tapLeft');
  const tapRight = document.getElementById('tapRight');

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

  // --- Render Book Pages ---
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

    // Bind cover page button
    document.getElementById('openBookBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      goToPage(1);
    });
  }

  // --- Page Navigation Engine ---
  function goToPage(index) {
    if (index < 0 || index >= totalPages) return;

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
    localStorage.setItem('book_bookmark_page', currentPageIndex);

    if (currentPageIndex > 0 && !hasSwipedBefore) {
      hasSwipedBefore = true;
      localStorage.setItem('book_has_swiped', 'true');
      if (swipeHint) swipeHint.style.opacity = '0';
    }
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

  // --- Keyboard Navigation ---
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === ' ') {
      goToPage(currentPageIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      goToPage(currentPageIndex - 1);
    }
  });

  // --- Touch Swipe Navigation ---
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

  // --- Initial Setup ---
  buildBookPages();

  const savedPage = parseInt(localStorage.getItem('book_bookmark_page'), 10);
  if (!isNaN(savedPage) && savedPage >= 0 && savedPage < totalPages) {
    goToPage(savedPage);
  } else {
    goToPage(0);
  }
});
