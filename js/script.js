document.addEventListener('DOMContentLoaded', () => {
	
  // 0. スマホ用ハンバーガーメニューの開閉（追加）
  const navToggle = document.getElementById('navToggle');
  const mainNav = document.getElementById('mainNav');

  if (navToggle && mainNav) {
    const closeNav = () => {
      navToggle.setAttribute('aria-expanded', 'false');
      navToggle.setAttribute('aria-label', 'メニューを開く');
      mainNav.classList.remove('is-open');
    };

    navToggle.addEventListener('click', () => {
      const isOpen = navToggle.getAttribute('aria-expanded') === 'true';
      if (isOpen) {
        closeNav();
      } else {
        navToggle.setAttribute('aria-expanded', 'true');
        navToggle.setAttribute('aria-label', 'メニューを閉じる');
        mainNav.classList.add('is-open');
      }
    });

    // メニュー内のリンクを押したら自動で閉じる
    mainNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeNav);
    });

    // ヘッダーの外側をクリック・タップしたら閉じる
    document.addEventListener('click', (event) => {
      if (
        mainNav.classList.contains('is-open') &&
        !event.target.closest('.header-inner')
      ) {
        closeNav();
      }
    });
  }
	
	
  // 1. ページ内アンカーリンクのスムーズスクロール
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const anchorLinks = document.querySelectorAll('a[href^="#"]');

  anchorLinks.forEach((link) => {
    link.addEventListener('click', (event) => {
      const targetId = link.getAttribute('href');
      if (!targetId || targetId === '#') return;

      const targetElement = document.querySelector(targetId);
      if (targetElement) {
        event.preventDefault();
        targetElement.scrollIntoView({
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
          block: 'start'
        });
        history.pushState(null, '', targetId);
      }
    });
  });
  
  // 1.5 ページトップに戻るボタンの表示・非表示切り替え（追加）
  const backToTopBtn = document.getElementById('backToTop');
  if (backToTopBtn) {
    const toggleBackToTop = () => {
      // 300px以上下にスクロールしたら表示
      if (window.scrollY > 300) {
        backToTopBtn.classList.add('is-visible');
      } else {
        backToTopBtn.classList.remove('is-visible');
      }
    };

    window.addEventListener('scroll', toggleBackToTop, { passive: true });
    toggleBackToTop(); // 初期読み込み時にも判定
  }

  // 2. お問い合わせフォームのバリデーションと送信処理
  const form = document.getElementById('contactForm');
  const formSuccess = document.getElementById('formSuccess');
  const resetFormBtn = document.getElementById('resetFormBtn');

  if (!form) return;

  // ▼▼▼ URLとentry番号 ▼▼▼
  const GOOGLE_FORM_ACTION_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSdUdB-zhL2cSnf1zZhMxr6-dTizKRlmP8xKOf6IVF0Ub2I9rw/formResponse';

  const ENTRY_MAP = {
    ownerName: 'entry.2069908793',    // お名前　
    ownerEmail: 'entry.1046779448',   // メールアドレス
    ownerPhone: 'entry.167589501',   // 電話番号
    propertyArea: 'entry.1736697063', // 物件のエリア
    propertyType: 'entry.590235640', // 物件のタイプ
    planChoice: 'entry.1432980487',   // ご希望のプラン
    message: 'entry.374802467'       // ご相談内容・いまの状況
  };

  const validators = {
    ownerName: (val) => val.trim() ? '' : 'お名前を入力してください。',
    ownerEmail: (val) => {
      if (!val.trim()) return 'メールアドレスを入力してください。';
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      return emailRegex.test(val.trim()) ? '' : '正しいメールアドレスの形式で入力してください。';
    },
    propertyArea: (val) => val.trim() ? '' : '物件のエリアを入力してください。',
    propertyType: (val) => val ? '' : '物件のタイプを選択してください。',
    message: (val) => val.trim() ? '' : 'ご相談内容を入力してください。'
  };

  const validateField = (fieldName) => {
    const input = document.getElementById(fieldName);
    const errorEl = document.getElementById(`error-${fieldName}`);
    if (!input || !errorEl || !validators[fieldName]) return true;

    const errorMessage = validators[fieldName](input.value);
    errorEl.textContent = errorMessage;
    input.classList.toggle('is-error', Boolean(errorMessage));
    return !errorMessage;
  };

  Object.keys(validators).forEach((fieldName) => {
    const input = document.getElementById(fieldName);
    if (!input) return;
    input.addEventListener('blur', () => validateField(fieldName));
    input.addEventListener('input', () => {
      if (input.classList.contains('is-error')) {
        validateField(fieldName);
      }
    });
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    let isValid = true;
    Object.keys(validators).forEach((fieldName) => {
      if (!validateField(fieldName)) {
        isValid = false;
      }
    });

    if (!isValid) {
      const firstError = form.querySelector('.is-error');
      if (firstError) firstError.focus();
      return;
    }

    // 送信中の二重クリック防止
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalBtnText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = '送信中...';

    // Googleフォームへ送るデータを作成
    const formData = new URLSearchParams();
    Object.keys(ENTRY_MAP).forEach((fieldName) => {
      const input = document.getElementById(fieldName);
      if (input && ENTRY_MAP[fieldName]) {
        formData.append(ENTRY_MAP[fieldName], input.value);
      }
    });

    try {
      // GoogleフォームはCORS制限があるため mode: 'no-cors' で送信
      await fetch(GOOGLE_FORM_ACTION_URL, {
        method: 'POST',
        mode: 'no-cors',
        body: formData
      });

      // 完了画面へ切り替え
      form.hidden = true;
      formSuccess.hidden = false;
    } catch (error) {
      alert('送信に失敗しました。時間をおいて再度お試しいただくか、お電話・メールにて直接ご連絡ください。');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalBtnText;
    }
  });

  if (resetFormBtn) {
    resetFormBtn.addEventListener('click', () => {
      form.reset();
      form.hidden = false;
      formSuccess.hidden = true;
    });
  }
});