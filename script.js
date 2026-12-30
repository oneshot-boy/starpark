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

  /* ---------- 20초 홍보 영상 ---------- */
  var video = document.getElementById('promoVideo');
  var overlay = document.getElementById('videoOverlay');

  if (video && overlay) {
    var playLabel = overlay.querySelector('.overlay-caption');

    /* 홍보 영상은 mp4 대신 base64 텍스트 조각(assets/starpark-shorts.b64.part00~21.txt)으로
       배포되어, 처음 재생할 때 브라우저에서 이어 붙여 재생합니다.
       영상·커버를 바꿀 때는 CACHE_V 값을 올려 방문자 캐시에 이전 영상이 남지 않게 합니다. */
    var CACHE_V = '20261230';
    var SOURCE_PARTS = 22;
    var SOURCE_BASE = 'assets/starpark-shorts.b64.part';
    var THUMB_B64 = 'assets/starpark-shorts-thumb.jpg.b64';
    var sourceReady = false;
    var sourceWait = null;

    function pad2(n) {
      return (n < 10 ? '0' : '') + n;
    }

    function base64ToBlob(b64, type) {
      var bin = atob(String(b64).replace(/\s+/g, ''));
      var len = bin.length;
      var bytes = new Uint8Array(len);
      for (var i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
      return new Blob([bytes], { type: type });
    }

    function fetchPart(index) {
      var url = SOURCE_BASE + pad2(index) + '.txt?v=' + CACHE_V;
      function attempt(n) {
        return fetch(url, { cache: 'force-cache' }).then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.text();
        }).catch(function (err) {
          if (n >= 3) throw err;
          return new Promise(function (resolve) { setTimeout(resolve, 800 * n); })
            .then(function () { return attempt(n + 1); });
        });
      }
      return attempt(1);
    }

    // 느린 회선에서도 끊기지 않도록 3개씩 나눠 받고, 실패한 조각은 다시 시도합니다.
    function ensureSource() {
      if (sourceReady) return Promise.resolve();
      if (sourceWait) return sourceWait;

      var parts = new Array(SOURCE_PARTS);
      var next = 0;

      function worker() {
        var i = next++;
        if (i >= SOURCE_PARTS) return Promise.resolve();
        return fetchPart(i).then(function (text) {
          parts[i] = text;
          return worker();
        });
      }

      var workers = [];
      for (var w = 0; w < 3; w++) workers.push(worker());

      sourceWait = Promise.all(workers).then(function () {
        video.src = URL.createObjectURL(base64ToBlob(parts.join(''), 'video/mp4'));
        sourceReady = true;
        sourceWait = null;
      }, function (err) {
        sourceWait = null;
        throw err;
      });
      return sourceWait;
    }

    // 커버 이미지도 최신본(텍스트 base64)으로 바꿔 둡니다. 실패해도 원래 포스터가 그대로 남습니다.
    fetch(THUMB_B64 + '?v=' + CACHE_V, { cache: 'force-cache' }).then(function (r) {
      return r.ok ? r.text() : '';
    }).then(function (b64) {
      if (b64) video.setAttribute('poster', URL.createObjectURL(base64ToBlob(b64, 'image/jpeg')));
    }).catch(function () { /* 포스터 교체 실패는 무시 */ });

    function playVideo() {
      var original = playLabel ? playLabel.textContent : '';
      if (!sourceReady && playLabel) playLabel.textContent = '영상 준비 중…';

      ensureSource().then(function () {
        video.controls = true;          // 재생을 시작하면 기본 컨트롤을 보여줍니다
        var p = video.play();
        if (p && typeof p.catch === 'function') {
          p.catch(function () { /* 자동재생이 막히면 기본 컨트롤을 그대로 둡니다 */ });
        }
        overlay.classList.add('is-hidden');
        if (playLabel && original) playLabel.textContent = original;
      }).catch(function () {
        if (playLabel) playLabel.textContent = '영상을 불러오지 못했습니다';
        overlay.classList.remove('is-hidden');
      });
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
      if (!video.poster && playLabel) playLabel.textContent = '20초 홍보 영상 재생';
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
