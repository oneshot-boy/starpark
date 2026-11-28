/* 신가동 스타파크 랜딩 페이지 — 인터랙션 */
(function () {
  'use strict';

  /* ---------- 헤더 / 플로팅 바 상태 ---------- */
  var header = document.getElementById('siteHeader');
  var mobileBar = document.getElementById('mobileBar');
  var hero = document.querySelector('.hero');

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle('is-scrolled', y > 8);

    if (mobileBar && hero) {
      var trigger = hero.offsetHeight * 0.72;
      mobileBar.classList.toggle('is-visible', y > trigger);
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- 30초 홍보 영상 ---------- */
  var video = document.getElementById('promoVideo');
  var overlay = document.getElementById('videoOverlay');

  if (video && overlay) {
    var playLabel = overlay.querySelector('.overlay-caption');

    function playVideo() {
      video.controls = true;            // 재생을 시작하면 기본 컨트롤을 보여줍니다
      var p = video.play();
      if (p && typeof p.catch === 'function') {
        p.catch(function () { /* 자동재생이 막히면 기본 컨트롤을 그대로 둡니다 */ });
      }
      overlay.classList.add('is-hidden');
    }

    overlay.addEventListener('click', playVideo);

    video.addEventListener('play', function () {
      video.controls = true;
      overlay.classList.add('is-hidden');
    });

    video.addEventListener('pause', function () {
      // 끝까지 본 경우에만 다시 덮개를 올립니다(일시정지는 기본 컨트롤로 조작).
      if (video.ended && playLabel) {
        playLabel.textContent = '다시 보기';
        overlay.classList.remove('is-hidden');
      }
    });
    video.addEventListener('ended', function () {
      if (playLabel) playLabel.textContent = '다시 보기';
      overlay.classList.remove('is-hidden');
    });

    // 영상으로 스크롤해 들어오면 덮개는 그대로 두어 사용자가 직접 재생하도록 합니다.
    video.addEventListener('loadedmetadata', function () {
      if (!video.poster && playLabel) playLabel.textContent = '30초 홍보 영상 재생';
    });
  }

  /* ---------- 지도 확대 모달 ---------- */
  var modal = document.getElementById('mapModal');
  var modalImg = document.getElementById('mapModalImg');
  var modalTitle = document.getElementById('mapModalTitle');
  var lastFocused = null;

  function openModal(card) {
    if (!modal || !modalImg) return;
    lastFocused = document.activeElement;
    var src = card.getAttribute('data-map');
    var title = card.getAttribute('data-title') || '지도';
    modalImg.src = src;
    modalImg.alt = title;
    if (modalTitle) modalTitle.textContent = title;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    var closeBtn = modal.querySelector('.modal-close');
    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    if (!modal) return;
    modal.hidden = true;
    modalImg.removeAttribute('src');
    document.body.style.overflow = '';
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  }

  document.querySelectorAll('.map-card').forEach(function (card) {
    card.addEventListener('click', function () { openModal(card); });
  });

  if (modal) {
    modal.addEventListener('click', function (e) {
      if (e.target.closest('[data-close]')) closeModal();
    });
    modalImg.addEventListener('click', closeModal);
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && modal && !modal.hidden) closeModal();

    // 간단한 포커스 트랩
    if (e.key === 'Tab' && modal && !modal.hidden) {
      var focusables = modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    }
  });

  /* ---------- 부드러운 등장 ---------- */
  var revealTargets = [
    '.section-head', '.spec-card', '.price-panel', '.video-copy', '.video-stage',
    '.loc-card', '.timeline', '.map-card', '.checklist li', '.contact-band', '.closing-inner'
  ];

  var items = document.querySelectorAll(revealTargets.join(','));
  if ('IntersectionObserver' in window) {
    items.forEach(function (el, i) {
      el.classList.add('reveal');
      el.style.transitionDelay = Math.min(i % 4, 3) * 70 + 'ms';
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------- 연도 ---------- */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- 하단 바가 상담 영역을 가리지 않도록 ---------- */
  var contactBand = document.querySelector('.contact-band');
  if (mobileBar && contactBand && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        mobileBar.classList.toggle('is-suppressed', en.isIntersecting);
      });
    }, { threshold: 0.35 }).observe(contactBand);
  }
})();
