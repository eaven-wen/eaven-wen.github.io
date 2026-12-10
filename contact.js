(() => {
  const brand = document.querySelector('.site-brand');
  if (brand) {
    let pinned = false;
    function updateBrandLabel() {
      const zh = document.documentElement.lang === 'zh';
      const name = pinned ? (zh ? '文与同' : 'Yutong Wen') : (zh ? 'Eaven 制作' : 'Code by Eaven');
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
    const updatePlaceholders = () => {
      const chinese = document.documentElement.lang === 'zh';
      form.querySelectorAll('[data-placeholder-en]').forEach(field => {
        field.placeholder = chinese ? field.dataset.placeholderZh : field.dataset.placeholderEn;
      });
    };
    updatePlaceholders();
    document.addEventListener('site-language-change', updatePlaceholders);
    [form.elements.name, form.elements.message].forEach(field => field.addEventListener('input', () => field.setCustomValidity('')));
    form.addEventListener('submit', event => {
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
      const draft = document.createElement('a');
      draft.href = 'mailto:eaven691qimo@outlook.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      draft.hidden = true;
      document.body.append(draft);
      draft.click();
      draft.remove();
    });
  }
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('.site-nav .nav-magnet').forEach(zone => {
      const link = zone.querySelector('.nav-link');
      const label = zone.querySelector('.nav-label');
      let targetX = 0, targetY = 0, x = 0, y = 0, frame = 0, previous = 0;
      function animate(time) {
        const delta = previous ? Math.min(time - previous, 40) : 16.7;
        previous = time;
        const ease = 1 - Math.exp(-delta / 145);
        x += (targetX - x) * ease;
        y += (targetY - y) * ease;
        link.style.setProperty('--nav-x', x.toFixed(2) + 'px');
        link.style.setProperty('--nav-y', y.toFixed(2) + 'px');
        label.style.setProperty('--label-x', (x * .25).toFixed(2) + 'px');
        label.style.setProperty('--label-y', (y * .25).toFixed(2) + 'px');
        if (Math.abs(targetX - x) + Math.abs(targetY - y) > .04) frame = requestAnimationFrame(animate);
        else { frame = 0; previous = 0; }
      }
      function schedule() { if (!frame) frame = requestAnimationFrame(animate); }
      zone.addEventListener('pointermove', event => {
        const rect = zone.getBoundingClientRect();
        targetX = Math.max(-8, Math.min(8, (event.clientX - rect.left - rect.width / 2) * .25));
        targetY = Math.max(-5, Math.min(5, (event.clientY - rect.top - rect.height / 2) * .22));
        schedule();
      });
      zone.addEventListener('pointerleave', () => { targetX = 0; targetY = 0; schedule(); });
    });
  }
})();