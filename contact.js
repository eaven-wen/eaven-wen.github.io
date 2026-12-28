(() => {
  const brand = document.querySelector('.site-brand');
  if (brand) {
    let pinned = false;
    function updateBrandLabel() {
      const zh = document.documentElement.lang === 'zh';
      const name = pinned ? 'Yutong Wen' : 'Code by Eaven';
      brand.setAttribute('aria-label', (zh ? '返回首页，' : 'Home, ') + name);
    }
    brand.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      pinned = !pinned;
      brand.classList.toggle('is-full-name', pinned);
      brand.classList.toggle('is-collapsed', !pinned);
      updateBrandLabel();
    });
    brand.addEventListener('pointerleave', () => brand.classList.remove('is-collapsed'));
    document.addEventListener('site-language-change', updateBrandLabel);
    updateBrandLabel();
  }
  const form = document.querySelector('#contact-form');
  if (form) {
    // Wait for the mobile keyboard to finish moving before correcting a hidden field.
    if (window.visualViewport && matchMedia('(pointer: coarse)').matches) {
      const viewport = window.visualViewport;
      let timer;
      const revealField = () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          const field = document.activeElement;
          if (!form.contains(field) || !field.matches('input,textarea') ||
              viewport.scale !== 1 || innerHeight - viewport.height < 95) return;
          const box = field.getBoundingClientRect();
          const bottom = viewport.offsetTop + viewport.height - 20;
          if (box.bottom > bottom && box.height < viewport.height - 40)
            window.scrollBy({top: box.bottom - bottom, behavior: 'instant'});
        }, 110);
      };
      viewport.addEventListener('resize', revealField);
      form.addEventListener('focusin', revealField);
    }
    const updatePlaceholders = () => {
      const chinese = document.documentElement.lang === 'zh';
      form.querySelectorAll('[data-placeholder-en]').forEach(field => {
        field.placeholder = chinese ? field.dataset.placeholderZh : field.dataset.placeholderEn;
      });
    };
    updatePlaceholders();
    document.addEventListener('site-language-change', updatePlaceholders);
    [form.elements.name, form.elements.message].forEach(field => field.addEventListener('input', () => field.setCustomValidity('')));
    const copy = document.createElement('button');
    copy.className = 'copy-draft';
    copy.type = 'button';
    copy.setAttribute('aria-live', 'polite');
    document.querySelector('.contact-send-row p').append(copy);
    let reset;
    const label = () => {
      copy.textContent = document.documentElement.lang === 'zh' ? '复制邮件内容' : 'Copy draft';
    };
    label();
    document.addEventListener('site-language-change', label);
    copy.addEventListener('click', prepare);
    form.addEventListener('submit', prepare);
    async function prepare(event) {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const data = new FormData(form);
      const name = String(data.get('name') || '').trim();
      const email = String(data.get('email') || '').trim();
      const message = String(data.get('message') || '').trim();
      const chinese = document.documentElement.lang === 'zh';
      if (!name || !message) {
        const field = !name ? form.elements.name : form.elements.message;
        field.setCustomValidity(chinese ? '请填写内容。' : 'Please enter a value.');
        field.reportValidity();
        return;
      }
      const subject = chinese ? '来自个人网站的留言' : 'A message from your website';
      const body = chinese
        ? '你好，Eaven：\n\n' + message + '\n\n称呼：' + name + '\n邮箱：' + email
        : 'Hi Eaven,\n\n' + message + '\n\nName: ' + name + '\nEmail: ' + email;
      if (event.currentTarget === copy) {
        const text = 'eaven691qimo@outlook.com\n' + subject + '\n\n' + body;
        try {
          await navigator.clipboard.writeText(text);
          copy.textContent = chinese ? '已复制' : 'Copied';
          clearTimeout(reset);
          reset = setTimeout(label, 2400);
        } catch {
          const fallback = document.createElement('dialog');
          fallback.className = 'draft-fallback';
          fallback.setAttribute('data-lenis-prevent', '');
          const manual = document.createElement('textarea');
          manual.readOnly = true;
          manual.value = text;
          manual.setAttribute('aria-label', copy.textContent);
          const done = document.createElement('button');
          done.type = 'button';
          done.textContent = chinese ? '关闭' : 'Close';
          done.addEventListener('click', () => fallback.close());
          const hint = document.createElement('p');
          hint.textContent = chinese ? '请手动复制下方内容' : 'Select and copy this draft';
          fallback.setAttribute('aria-label', hint.textContent);
          fallback.append(hint, manual, done);
          document.body.append(fallback);
          const leave = () => fallback.close();
          document.addEventListener('site-route-start', leave, {once:true});
          fallback.addEventListener('close', () => {
            document.removeEventListener('site-route-start', leave);
            fallback.remove();
          }, {once:true});
          fallback.showModal();
          manual.focus();
          manual.select();
        }
        return;
      }
      const draft = document.createElement('a');
      draft.href = 'mailto:eaven691qimo@outlook.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      draft.hidden = true;
      document.body.append(draft);
      draft.click();
      draft.remove();
    }
  }
})();
