(() => {
  const opener = document.querySelector('.location-mark');
  const dialog = document.querySelector('#signature-dialog');
  const closeButton = dialog.querySelector('.signature-close');
  const signature = dialog.querySelector('.signature-art');
  // The white layer follows the curtain edge. The ink below it stays dark
  // on the photograph, so the stroke never fades to grey over both surfaces.
  function landInBadge(layer, sheet, box, target) {
    const cx = target.left + target.width / 2;
    const cy = target.top + target.height / 2;
    const dx = cx - (box.left + box.width / 2);
    const dy = cy - (box.top + box.height / 2);
    const radius = opener.offsetWidth / 2;
    const finalScale = target.width / box.width;
    const bend = Math.min(64, Math.abs(dx) * .13, innerHeight * .065);
    const duration = 805;
    const flight = { duration, easing: 'cubic-bezier(.62,0,.26,1)', fill: 'both' };

    // The pen has finished writing. Reuse its outlines without duplicating
    // mask IDs or running the writing animations a second time.
    const paper = document.createElement('div');
    const curtain = document.createElement('div');
    paper.className = curtain.className = 'ink-plane';
    const white = sheet.cloneNode(false);
    sheet.querySelectorAll('path[mask]').forEach(path => {
      const outline = path.cloneNode(false);
      outline.removeAttribute('mask');
      white.append(outline);
    });
    // Keep the dark artwork vector-sharp all the way down to badge size.
    sheet.replaceChildren(...Array.from(white.children, path => path.cloneNode(false)));
    paper.append(sheet);
    curtain.append(white);
    layer.append(paper, curtain);
    sheet.style.color = '#1c1d20';

    // Match the 150%-wide elliptical lip at the instant it crosses the ink.
    const lip = top => {
      const points = ['0 0', '100% 0'];
      for (let i = 20; i >= 0; i--) {
        const x = i / 20;
        const edge = 3.75 * Math.sqrt(1 - ((x - .5) / .75) ** 2) - 2.75;
        points.push(x * 100 + '% ' + (top + 7 * edge) + '%');
      }
      return 'polygon(' + points.join(',') + ')';
    };
    curtain.animate([{clipPath:lip(100)}, {clipPath:lip(0)}],
      {duration:800, easing:'cubic-bezier(.76,0,.24,1)', fill:'both'});

    const poses = [];
    const darkPoses = [];
    const aperture = [];
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      // Draw the last few pixels into the opening, then settle without bouncing.
      const pull = Math.max(0, Math.min(1, (u - .81) / .14));
      const t = u + .75 * (1 - u) * pull * pull * (3 - 2 * pull);
      const bow = 4 * t * (1 - t);
      const y = dy * t + bend * bow;
      const size = finalScale + (1 - finalScale) * (1 - t) ** 1.32 * (1 + .22 * bow);
      const transform = `translate3d(${dx*t}px,${y}px,0) perspective(1050px) rotateY(${-9*bow}deg) rotateZ(${-3*bow}deg) scale(${size})`;
      poses.push({transform});
      // Explicit dimensions prevent a cached full-screen bitmap from
      // breaking up into dots when downsampled to a few dozen pixels.
      darkPoses.push({
        width: box.width * size + 'px',
        transform: `translate(${dx*t}px,${y}px) rotate(${-3*bow}deg) scaleX(${1-.012*bow})`
      });
      // Close the visible area around the actual hole only on final approach.
      const reach = Math.hypot(dx * (1 - t), dy - y) + box.width * size * .58;
      const close = Math.max(0, Math.min(1, (radius * 1.55 - reach) / (radius * .45)));
      const r = radius + (reach - radius) * (1 - close * close * (3 - 2 * close));
      aperture.push({clipPath:`circle(${r}px at ${cx}px ${cy}px)`});
    }
    white.animate(poses, flight);
    sheet.animate(darkPoses, flight);
    for (const path of sheet.children) {
      path.animate([{strokeWidth:1.2}, {strokeWidth:11}],
        {delay:460,duration:185,easing:'ease-out',fill:'forwards'});
    }
    paper.animate(aperture, flight);
    sheet.animate([{opacity:1},{opacity:0}],{delay:760,duration:65,fill:'both'});
  }

  // Each contour owns its crossing. The diagonal must never reveal the
  // return flourish, and the first upstroke must not expose the downstroke.

  // Outlines follow the owner's signature. Overlap joins inside the turns
  // so the nib can lift off the paper without separating the strokes.
  const ink = [
    ['M467 301 L512 302 Q706 307 797 198 Q837 104 761 150',
     `M518 306 Q521 292 539 291 L600 288
      C651 284 700 262 743 237 C780 216 799 193 797 163
      Q795 141 776 143 L786 121
      C825 116 832 184 798 214 Q777 234 743 250
      C685 286 637 306 582 310 Q517 317 518 306Z`],
    ['M794 130 C735 131 692 344 777 319 Q823 306 888 252 C942 284 1009 135 1044 208 S1172 216 1270 155',
     `M792 121 C748 118 697 244 726 303
      Q745 351 805 316 Q842 295 880 263
      Q892 277 929 255 C964 235 1003 195 1015 197
      C1033 199 1030 251 1067 253
      C1110 258 1190 210 1258 169 L1269 146
      Q1264 146 1254 153 C1207 187 1112 240 1076 232
      C1055 229 1058 184 1031 176
      C1010 168 942 249 906 246 L893 237 L884 244
      C842 280 780 323 757 306
      C723 280 744 155 785 142 L798 141Z`],
    ['M1268 150 C1227 277 984 496 582 681 C372 774 110 862 119 774',
     `M1251 155 L1263 146 Q1284 140 1278 170
      C1268 209 1177 325 1034 435
      C907 533 724 627 538 706
      C386 770 218 824 155 819
      Q99 817 109 768 L130 763
      Q121 805 169 800
      C241 798 402 750 532 695
      C715 619 910 518 1026 426
      C1159 321 1235 217 1255 166 L1248 171Z`],
    ['M118 800 C90 676 560 352 1140 315 Q1674 275 1976 506',
     `M108 780 C108 708 322 551 548 448
      C744 365 971 311 1249 302
      C1500 295 1784 348 1926 459
      L1958 489 1968 501 1924 475
      C1755 370 1522 311 1248 320
      C1002 329 752 379 553 460
      C314 565 124 712 129 784 L108 780Z`]
  ];
  const badge = document.querySelector('.about-signature');
  badge.innerHTML = '<svg aria-hidden="true" viewBox="96 109 1878 722" width="62%" fill="white" stroke="white" stroke-width="5">' +
    ink.map(([, shape]) => '<path d="' + shape + '"/>').join('') + '</svg>';

  window.signWelcome = layer => {
    const sheet = document.createElementNS('http://www.w3.org/2000/svg','svg');
    sheet.setAttribute('viewBox','96 109 1878 722');
    sheet.classList.add('welcome-ink');
    sheet.innerHTML = ink.map(([guide, shape], i) => `
      <mask id="pen-${i}" maskUnits="userSpaceOnUse" x="90" y="100" width="1900" height="740">
        <path d="${guide}" fill="none" stroke="white" stroke-width="98" stroke-linecap="round"
          pathLength="1" stroke-dasharray="1 2" stroke-dashoffset="1.16"/>
      </mask>
      <path d="${shape}" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" mask="url(#pen-${i})"/>`).join('');
    layer.append(sheet);
    layer.classList.add('autograph');
    // Overlap each handoff by the length of the round mask cap. No extra
    // easing on the return stroke, and no braking at the tip of the flourish.
    const strokes = [
      { delay: 118, duration: 254, easing: 'cubic-bezier(.34,.12,.66,.54)' },
      { delay: 343, duration: 305, easing: 'cubic-bezier(.34,.29,.66,.59)' },
      { delay: 631, duration: 338, easing: 'linear' },
      { delay: 951, duration: 256, easing: 'cubic-bezier(.34,.14,.69,.37)' }
    ];
    sheet.querySelectorAll('mask path').forEach((path, i) => {
      path.animate([{ strokeDashoffset: '1' }, { strokeDashoffset: '0' }],
        { ...strokes[i], fill: 'both' });
    });
    return () => {
      const target = opener.querySelector('img').getBoundingClientRect();
      const box = sheet.getBoundingClientRect();
      // If rotation changes the target in flight, hand off to the static badge.
      const rotation = new ResizeObserver(() => {
        const now = opener.querySelector('img').getBoundingClientRect();
        if (Math.abs(now.left - target.left) + Math.abs(now.top - target.top) > 12) {
          const planes = layer.querySelectorAll('.ink-plane');
          for (const node of planes.length ? planes : [sheet]) {
            node.animate([{opacity:1},{opacity:0}], {duration:110, fill:'forwards'});
          }
          rotation.disconnect();
        }
      });
      rotation.observe(layer);
      setTimeout(() => rotation.disconnect(), 1000);
      if (!matchMedia('(max-width:900px)').matches) return landInBadge(layer, sheet, box, target);
      const x = target.left + target.width/2 - box.left - box.width/2;
      const y = target.top + target.height/2 - box.top - box.height/2;
      const scale = target.width / box.width;
      const land = 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + scale + ')';
      sheet.animate([
        {transform:'none', color:'#fff'},
        {transform:land, color:'#fff'}
      ], {duration:855, easing:'cubic-bezier(.74,0,.16,1)',fill:'both'});
      sheet.animate([{opacity:1},{opacity:0}],{delay:846,duration:120,fill:'both'});
    };
  };

  let drag = null;

  let trigger;
  for (const button of [opener, document.querySelector('.about-orb')]) button.addEventListener('click', () => {
    trigger = button;
    if (typeof dialog.showModal !== 'function') return;
    dialog.showModal();
    document.body.classList.add('signature-is-open');
    window.siteScroll?.stop();
    closeButton.focus();
  });

  document.addEventListener('site-route-start', () => { if (dialog.open) dialog.close(); });
  closeButton.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('signature-is-open');
    if (!document.documentElement.classList.contains('route-changing') && !document.body.classList.contains('menu-is-open')) window.siteScroll?.start();
    signature.style.removeProperty('--signature-x');
    signature.style.removeProperty('--signature-y');
    delete signature.dataset.x;
    delete signature.dataset.y;
    drag = null;
    if (!trigger?.closest('[hidden]')) trigger?.focus({ preventScroll: true });
  });

  signature.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    drag = {
      startX: event.clientX,
      startY: event.clientY,
      x: Number(signature.dataset.x || 0),
      y: Number(signature.dataset.y || 0)
    };
    signature.setPointerCapture(event.pointerId);
  });
  signature.addEventListener('pointermove', event => {
    if (!drag) return;
    const x = Math.max(-innerWidth * .3, Math.min(innerWidth * .3, drag.x + event.clientX - drag.startX));
    const y = Math.max(-innerHeight * .3, Math.min(innerHeight * .3, drag.y + event.clientY - drag.startY));
    signature.style.setProperty('--signature-x', `${x}px`);
    signature.style.setProperty('--signature-y', `${y}px`);
    signature.dataset.x = x;
    signature.dataset.y = y;
  });
  signature.addEventListener('pointerup', () => { drag = null; });
  signature.addEventListener('pointercancel', () => { drag = null; });
})();
