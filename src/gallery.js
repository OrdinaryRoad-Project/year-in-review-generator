function galleryText(zh, en) {
  return globalThis.YRLocale?.en ? en : zh;
}
// Shift only the controls that move when a new action joins the row or column.
function makeRoom(neighbors, insert) {
  const before = neighbors.map((el) => el.getBoundingClientRect());
  insert();
  const ease = 'cubic-bezier(.22,.68,.28,1)';
  neighbors.forEach((el, i) => {
    el.getAnimations()
      .find((a) => a.id === 'make-room')
      ?.cancel();
    const box = el.getBoundingClientRect();
    const dx = before[i].left - box.left;
    const dy = before[i].top - box.top;
    if (dx || dy)
      el.animate([{ translate: dx + 'px ' + dy + 'px' }, { translate: '0 0' }], {
        id: 'make-room',
        duration: 400,
        easing: ease,
      });
  });
}
function unlockAction(button) {
  if (!button.hidden) return;
  const show = () => readingProgress.unlock(button);
  if (quiet) return show();
  makeRoom(
    Array.from(button.parentElement.children).filter((el) => !el.hidden),
    show,
  );
  button.animate([{ scale: 0 }, { scale: 1.06, offset: 0.78 }, { scale: 1 }], {
    duration: 410,
    delay: 105,
    fill: 'backwards',
    easing: 'cubic-bezier(.22,.68,.28,1)',
  });
}

// Stretch a single chapter interval. While the reader moves through its extra
// distance, the outer camera holds still. A tap seeks the very same position.
function createScrollStrip(start, count, stride) {
  const length = (count - 1) * stride;
  const atItem = (i) => start + (i * stride) / (1 + length);
  const distance = (raw) => (raw - start) * (1 + length);
  const phase = (raw) => clamp(distance(raw) / stride, 0, count - 1);
  return {
    atItem,
    phase,
    extend: (raw) => raw + length * clamp(raw - start),
    compress: (d) => d - length * clamp((d - start) / (1 + length)),
    camera(raw) {
      return raw <= start || raw >= start + 1 ? raw : start + Math.max(0, distance(raw) - length);
    },
    seek(p) {
      return p <= start || p >= start + 1 ? p : start + (length + p - start) / (1 + length);
    },
    advance(raw, sign) {
      if (!length || raw < start - 0.08 || raw > start + 1.1) return null;
      const cursor = distance(raw) / stride;
      const next = sign > 0 ? Math.floor(cursor + 0.08) + 1 : Math.ceil(cursor - 0.08) - 1;
      if (sign < 0 && next >= count) return atItem(count - 1);
      return next >= 0 && next < count ? atItem(next) : null;
    },
  };
}

// Insert the gallery after the last available statistics page.
function createGallery() {
  const anchor = sceneIds.findLastIndex((id) => id <= 10),
    span = 2;
  const layer = $('#gallery'),
    profile = $('#bearing'),
    cabinet = $('#cabinet');
  const book = $('#book'),
    key = $('#cabinKey'),
    hint = $('#hint span');
  const profileData = travelProfile(DATA);
  const relics = profileData.relics.filter((r) => pageOf(r.scene) >= 0);
  profileData.relics = relics;
  const chosen = new Set(relics);
  const playlist = pageOf(5);
  const records = createScrollStrip(playlist, playlist < 0 ? 1 : albums.length, 0.53),
    exhibits = createScrollStrip(anchor + span, relics.length, 0.43);
  const bearings = (DATA.roles?.length || 1) + 8;
  const lastBearing = bearings - 1;
  const readings = createScrollStrip(anchor + 1, bearings, 0.32);
  const onDial = (raw) => raw >= anchor + 1 && raw <= readings.atItem(lastBearing);
  const turnAlbum = playlist < 0 ? null : createAlbumTurn();
  const visitExhibit = (i, instant = true) => go(exhibits.atItem(i), instant);
  const editor = $('#cardTools'),
    edit = $('#editCard'),
    cardTitle = $('#cardTitle'),
    includeStyle = $('#cardStyle'),
    includeRole = $('#cardRole'),
    includeWork = $('#cardWork');
  const dial = $('#starDial'),
    display = $('#heroRelic');
  const constellation = $('.portStars'),
    sky = $('.observatory');
  let selected = 0,
    view = '',
    lastKey = null,
    returnTo = null;
  const leaves = [$('#bearing .vaultCaption'), $('#dialOptions'), $('.dialRead')];
  const arch = $('.glassArch'),
    caseLabel = $('#cabinet .vaultCaption'),
    shelf = $('#locker'),
    swipeLabel = $('.swipeLabel');
  const plates = [$('.inscription'), $('.cabinetKeys')];
  // Measure endpoints in the untransformed stage. Scrolling never reads layout.
  function center(node) {
    const d = node.offsetWidth;
    let x = d / 2,
      y = node.offsetHeight / 2;
    for (let part = node; part && part !== layer; part = part.offsetParent) {
      x += part.offsetLeft;
      y += part.offsetTop;
    }
    return { x, y, d };
  }
  let flight = null;
  function measure() {
    const from = center(dial),
      to = center(display);
    if (!from.d || !to.d) {
      flight = null;
      return;
    }
    const knob = sections[anchor].frame.knob;
    flight = {
      from,
      to,
      knob,
      dx: to.x - from.x,
      dy: to.y - from.y,
      ratio: to.d / from.d,
    };
  }
  const write = (sel, text) => {
    $(sel).textContent = text;
  };
  constellation.innerHTML = gallerySky();
  const style = workStyle(DATA);
  const compass = createPreferenceDial(
    style,
    DATA.mbti,
    DATA.roles || [],
    () => {
      syncChoice();
      refreshCard();
    },
    (i) => go(readings.atItem(i), true),
  );
  const marks = $('#compassMarks');
  function syncChoice() {
    const type = compass.code;
    $('#printType').hidden = !type;
    $('#chooseType').hidden = !!type;
    $('#printRole').hidden = !compass.role;
    $('#printWork').hidden = !style.code;
    if (!compass.role) includeRole.checked = false;
  }
  syncChoice();
  function reveal(index, animate) {
    selected = index;
    const item = relics[index];
    press('#locker', index);
    write('#relicNumber', num(index + 1) + '  /  ' + num(relics.length));
    write('#relicName', item.title);
    if (editor.hidden)
      write(
        '#relicScene',
        item.kind === 'envelope'
          ? galleryText('去收信', 'Read letter')
          : galleryText('回看这一幕', 'Revisit'),
      );
    write('#relicProof', item.detail);
    display.innerHTML = relicArt(item.kind);
    if (animate && !quiet) {
      const from = slots[index].querySelector('svg').getBoundingClientRect();
      const to = display.getBoundingClientRect();
      const dx = from.x + from.width / 2 - to.x - to.width / 2,
        dy = from.y + from.height / 2 - to.y - to.height / 2;
      display.firstElementChild.animate(
        [
          {
            transform: translation(dx, dy) + scaleBy(from.width / to.width) + ' rotate(-8deg)',
            offset: 0,
          },
          {
            transform:
              translation(dx * 0.48, dy * 0.48 - to.height * 0.22) + ' scale(.78) rotate(5deg)',
            offset: 0.48,
          },
          { transform: 'translate3d(0,0,0) scale(1.04) rotate(-1deg)', offset: 0.84 },
          { transform: 'none' },
        ],
        { duration: 590, easing: 'cubic-bezier(.23,.64,.29,1)' },
      );
    }
  }
  const slots = relics.map((item, i) =>
    btn(
      '#locker',
      item.title,
      () => {
        if (!editor.hidden) return toggleRelic(i);
        visitExhibit(i);
        reveal(i, true);
      },
      relicArt(item.kind) + '<span>' + esc(item.title) + '</span>',
    ),
  );
  $('#locker').style.setProperty('--row', Math.ceil(slots.length / 2));
  reveal(0, false);
  const carousel = createRelicCarousel(
    relics,
    () => selected,
    (i) => reveal(i, false),
    visitExhibit,
  );
  const save = $('#saveShelf');
  const preview = $('#proofCard');
  const zoom = $('#cardZoom');
  const viewer = $('#cardViewer');
  const largeCard = viewer.querySelector('img');
  let print, queued;
  // This draft lives only in the tab. Keep the report, evidence and private letter untouched.
  const sharedType = () => (includeStyle.checked ? compass.code : '');
  const sharedRole = () => (includeRole.checked ? compass.role : null);
  const defaultTitle = () => {
    const role = sharedRole(),
      type = sharedType();
    return role
      ? (type ? type + galleryText(' 型', ' · ') : '') + role.name
      : type ||
          (includeWork.checked && style.code ? style.title : galleryText('航行纪念', 'Souvenir'));
  };
  function prepareCard() {
    clearTimeout(queued);
    if (print) return print;
    const souvenir = {
      title: cardTitle.value.trim() || defaultTitle(),
      code: sharedType(),
      custom: !!cardTitle.value.trim(),
      role: sharedRole()?.label || '',
      roleName: sharedRole()?.name || '',
      work: includeWork.checked ? style.code : '',
      workLabels:
        includeWork.checked && style.code
          ? style.axes.map(({ label, value }) => [label, value])
          : [],
      inferred: compass.inferred,
      relics: relics.filter((item) => chosen.has(item)),
    };
    const job = makeGalleryPrint(souvenir, DATA.year)
      .then((url) => {
        if (job !== print) return false;
        save.href = url;
        preview.src = url;
        return true;
      })
      .catch(() => {
        if (job === print) print = null;
        return false;
      });
    print = job;
    return print;
  }
  function refreshCard() {
    print = null;
    save.removeAttribute('href');
    cardTitle.placeholder = defaultTitle();
    clearTimeout(queued);
    if (view === 'cabinet') queued = setTimeout(prepareCard, 140);
  }
  cardTitle.oninput =
    includeStyle.onchange =
    includeRole.onchange =
    includeWork.onchange =
      refreshCard;
  function showChoices() {
    slots.forEach((el, i) => el.setAttribute('aria-pressed', String(chosen.has(relics[i]))));
    write(
      '#selectionNote',
      galleryText('已选 ', '') + chosen.size + galleryText(' 件藏品', ' selected'),
    );
  }
  function toggleRelic(i) {
    if (chosen.has(relics[i])) {
      if (chosen.size === 1) {
        write('#selectionNote', galleryText('请至少留下一件藏品', 'Keep at least one item'));
        return;
      }
      chosen.delete(relics[i]);
    } else chosen.add(relics[i]);
    showChoices();
    refreshCard();
  }
  const cardEase = 'cubic-bezier(.2,.75,.22,1)';
  // Measure the live artwork so the same transition also fits a rotated phone.
  function fromBox(source, target) {
    const dx = source.left + source.width / 2 - target.left - target.width / 2;
    const dy = source.top + source.height / 2 - target.top - target.height / 2;
    return 'translate(' + dx + 'px,' + dy + 'px) scale(' + source.width / target.width + ')';
  }
  let zoomMotion;
  zoom.onclick = async () => {
    const job = prepareCard();
    if (!(await job)) {
      if (!print)
        notify(galleryText('藏品卡还没洗印好，请再试一次', 'Card still developing. Try again.'));
      return;
    }
    if (viewer.open || editor.hidden) return;
    largeCard.src = preview.src;
    try {
      await largeCard.decode();
    } catch {
      if (job === print)
        notify(galleryText('预览未能打开，请再试一次', 'Could not open preview. Try again.'));
      return;
    }
    if (job !== print || editor.hidden || viewer.open) return;
    const source = preview.getBoundingClientRect();
    viewer.showModal();
    if (quiet) return;
    const start = fromBox(source, viewer.getBoundingClientRect());
    zoomMotion = viewer.animate([{ transform: start }, { transform: 'none' }], {
      id: 'card-enlarge',
      duration: 420,
      easing: cardEase,
    });
  };
  function closePreview() {
    if (!viewer.open || viewer.classList.contains('closing')) return;
    if (quiet) return viewer.close();
    const current = getComputedStyle(viewer).transform;
    zoomMotion?.cancel();
    viewer.classList.add('closing');
    const end = fromBox(preview.getBoundingClientRect(), viewer.getBoundingClientRect());
    zoomMotion = viewer.animate([{ transform: current }, { transform: end }], {
      id: 'card-shrink',
      duration: 300,
      easing: 'cubic-bezier(.45,0,.3,1)',
    });
    zoomMotion.onfinish = () => {
      viewer.close();
      viewer.classList.remove('closing');
    };
  }
  viewer.oncancel = (event) => {
    event.preventDefault();
    closePreview();
  };
  viewer.onclick = closePreview;
  viewer.onkeydown = (event) => event.stopPropagation();
  // Move the existing items between the display shelf and the selection grid.
  function customize(on, animate = false) {
    carousel.reset();
    const [image, fields] = on ? [zoom, $('.cardFields')] : [arch, plates[0]];
    const previous = on ? arch : zoom;
    const move = animate && !quiet;
    const oldBox = move && previous.getBoundingClientRect();
    const oldSlots = move && slots.map((el) => el.getBoundingClientRect());
    for (const el of [zoom, $('.cardFields'), arch, plates[0], ...slots]) {
      el.getAnimations()
        .find((a) => a.id === 'card-edit')
        ?.cancel();
    }
    editor.hidden = !on;
    edit.setAttribute('aria-expanded', String(on));
    edit.textContent = on ? galleryText('完成', 'Done') : galleryText('定制卡片', 'Edit card');
    cabinet.classList.toggle('editing', on);
    shelf.setAttribute(
      'aria-label',
      on
        ? galleryText('选择放上卡片的藏品', 'Choose items for the card')
        : galleryText('点选纪念物，查看获得原因', 'Select a keepsake to see its story'),
    );
    write('#seeProfile', on ? galleryText('恢复默认', 'Reset') : galleryText('看罗盘', 'Compass'));
    write(
      '#relicScene',
      on
        ? galleryText('完成定制', 'Done')
        : relics[selected].kind === 'envelope'
          ? galleryText('去收信', 'Read letter')
          : galleryText('回看这一幕', 'Revisit'),
    );
    if (on) {
      cardTitle.placeholder = defaultTitle();
      showChoices();
      prepareCard();
    } else {
      carousel.follow(exhibits.phase(at));
      press('#locker', selected);
      if (editor.contains(document.activeElement)) document.activeElement.blur();
    }
    if (!move) return;
    const options = { id: 'card-edit', duration: 480, easing: cardEase };
    image.animate(
      [
        {
          transform:
            fromBox(oldBox, image.getBoundingClientRect()) +
            ' perspective(850px) rotateY(' +
            (on ? -74 : 74) +
            'deg)',
          opacity: 0,
        },
        { opacity: 1, offset: 0.4 },
        { transform: 'none', opacity: 1 },
      ],
      options,
    );
    fields.animate(
      [
        { translate: '0 15%', opacity: 0 },
        { translate: '0 0', opacity: 1 },
      ],
      { ...options, delay: 75, fill: 'backwards' },
    );
    slots.forEach((el, i) => {
      const start = fromBox(oldSlots[i], el.getBoundingClientRect());
      el.animate(
        [
          { transformOrigin: 'center', transform: start },
          { transformOrigin: 'center', transform: 'none' },
        ],
        { ...options, delay: i * 16, fill: 'backwards' },
      );
    });
  }
  edit.onclick = () => customize(editor.hidden, true);
  save.onclick = async (e) => {
    if (save.hasAttribute('href')) return;
    e.preventDefault();
    const pending = prepareCard();
    if (await pending) save.click();
    else if (!print)
      notify(galleryText('藏品卡还没洗印好，请再试一次', 'Card still developing. Try again.'));
  };
  save.onkeydown = (e) => {
    if (e.key === ' ' || (e.key === 'Enter' && !save.hasAttribute('href'))) {
      e.preventDefault();
      save.click();
    }
  };
  function returnToDial(index = compass.home) {
    if (opened()) closeInset();
    go(readings.atItem(index));
  }
  // A shortcut skips many chapters. Keep the original scene behind the real
  // cabinet and move the scroll position only while the cabinet covers it.
  let unfolding = false;
  function unfold(raw, opening, onArrival) {
    halt();
    if (quiet) {
      go(raw, true);
      onArrival?.();
      return;
    }
    // A story link can be followed before the cabinet shortcut is earned.
    const icon = (key.hidden ? $('#storyReturn') : pocket).getBoundingClientRect(),
      stage = shell.getBoundingClientRect();
    const x = icon.left + icon.width / 2 - stage.left,
      y = icon.top + icon.height / 2 - stage.top;
    const radius = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + 1;
    const sweep = { fraction: opening ? 0 : 1 };
    // Keep the menu under the aperture until the cabinet completely covers it.
    const overInset = opening && opened();
    if (overInset) {
      layer.classList.add('overInset');
      $('#insets')
        .getAnimations()
        .find((a) => a.id === 'inset-sheet')
        ?.pause();
    }
    unfolding = true;
    if (opening) {
      target = at;
      drawGallery(raw, true);
    } else go(raw, true);
    layer.inert = true;
    function frame() {
      const t = sweep.fraction;
      layer.style.clipPath = 'circle(' + radius * t + 'px at ' + x + 'px ' + y + 'px)';
      const lift = (1 - t) * 0.38;
      cabinet.style.scale = 1 - lift;
      cabinet.style.translate = (x - w / 2) * lift + 'px ' + (y - h / 2) * lift + 'px';
    }
    function finish() {
      trip = null;
      unfolding = false;
      if (overInset) {
        closeInset();
        layer.classList.remove('overInset');
        key.focus({ preventScroll: true });
      }
      layer.style.removeProperty('clip-path');
      cabinet.style.removeProperty('translate');
      cabinet.style.removeProperty('scale');
      go(raw, true);
      onArrival?.();
    }
    frame();
    trip = gsap.to(sweep, {
      fraction: opening ? 1 : 0,
      duration: opening ? 0.72 : 0.62,
      ease: 'power2.inOut',
      onUpdate: frame,
      onComplete: finish,
      onInterrupt: finish,
    });
  }
  function useKey() {
    if (view === 'cabinet') {
      if (returnTo !== null) {
        const old = returnTo;
        returnTo = null;
        unfold(paperTrack.restore(old), false);
      } else {
        returnToDial();
      }
    } else {
      if (view !== 'bearing') {
        returnTo = paperTrack.remember(at);
        return unfold(exhibits.atItem(Math.max(pocketIndex(), 0)), true);
      }
      go(anchor + 2);
    }
  }
  key.onclick = () => {
    if (key.hidden) return;
    if (opened() && (view || quiet)) return closeInset(true, useKey);
    useKey();
  };
  $('#relicScene').onclick = () => {
    if (!editor.hidden) return customize(false, true);
    storyPaths.visit(
      relics[selected].scene,
      galleryText('回收藏柜', 'Collection'),
      $('#relicScene'),
    );
  };
  $('#chooseType').onclick = () => {
    customize(false);
    returnToDial(compass.starts.type);
  };
  $('#seeProfile').onclick = () => {
    if (!editor.hidden) {
      cardTitle.value = '';
      includeStyle.checked = true;
      includeRole.checked = !!DATA.roles?.length;
      includeWork.checked = false;
      relics.forEach((item) => chosen.add(item));
      showChoices();
      refreshCard();
      return;
    }
    // The compass and the cabinet are two stops on the same detour.
    // Keep the reader's bookmark until they actually leave the gallery.
    returnToDial();
  };
  const pocket = $('#pocket');
  const music = $('#music');
  let landing = null;
  let reachedEnd = false;
  // Fly the actual cabinet into the space for the toolbar icon. The last
  // exhibit, not the centre of the screen, is the pivot on both layouts.
  function dock(t, force) {
    if (!t || t === 1 || quiet || !flight) {
      if (landing) {
        layer.style.transform = layer.style.transformOrigin = layer.style.clipPath = '';
        music.style.translate = '';
        key.classList.remove('docking');
        landing = null;
      }
      if (t === 1 && reachedEnd && key.hidden) {
        readingProgress.unlock(key);
        pocketArt(true);
        if (!quiet)
          key.lastElementChild.animate([{ scale: 0 }, { scale: 1 }], {
            duration: 290,
            easing: 'cubic-bezier(.15,.74,.32,1.18)',
          });
      }
      return;
    }
    // A chapter jump can fly past the shelf. Leave the toolbar in place
    // and tuck the cabinet offscreen when there is no shortcut to receive it.
    if (key.hidden && !reachedEnd) {
      landing = { x: w, y: 0, d: 0, room: 0 };
    } else if (!landing || force) {
      key.classList.toggle('docking', key.hidden);
      const icon = pocket.getBoundingClientRect();
      const rect = shell.getBoundingClientRect();
      const gap = parseFloat(getComputedStyle(key.parentElement).columnGap);
      landing = {
        x: icon.left + icon.width / 2 - rect.left,
        y: icon.top + icon.height / 2 - rect.top,
        d: icon.width,
        room: key.hidden ? key.offsetWidth + gap : 0,
      };
    }
    const { x, y, d } = flight.to;
    const path = cue(t, 0.06, 1);
    const shrink = mix(1, landing.d / d, t);
    const close = cue(t, 0.08, 0.96);
    const half = d * 0.53;
    // Round the shrinking edges down to the glass dome. No opacity mask.
    const crop = [y - half, w - x - half, h - y - half, x - half];
    layer.style.clipPath =
      'inset(' + crop.map((v) => v * close + 'px').join(' ') + ' round ' + close * 49 + '%)';
    layer.style.transformOrigin = x + 'px ' + y + 'px';
    layer.style.transform =
      translation((landing.x - x) * path, (landing.y - y) * path - h * 0.24 * path * (1 - path)) +
      scaleBy(shrink);
    if (landing.room) music.style.translate = landing.room * (1 - cue(t, 0, 0.57)) + 'px 0';
  }
  // Keep the landed exhibit in the shortcut until the reader rewinds.
  function pocketIndex() {
    return page > anchor
      ? relics.length - 1
      : relics.findLastIndex((r) => r.scene <= sceneIds[page]);
  }
  function pocketArt(landed = false) {
    if (key.hidden) return;
    const award = relics[pocketIndex()];
    const kind = award?.kind || 'case';
    if (lastKey === kind) return;
    lastKey = kind;
    pocket.innerHTML = award
      ? relicArt(kind)
      : '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2"><path fill="#ffcc59" d="M5 11h22v16H5z"/><path fill="#ff6844" d="M3 11q0-6 6-6h14q6 0 6 6v4H3Z"/><path d="M10 16v11m12-11v11"/><rect x="13" y="12" width="6" height="7" rx="2" fill="#fff6c7"/></svg>';
    key.title = award
      ? galleryText('年度收藏柜 · ', 'Collection · ') + award.title
      : galleryText('年度收藏柜', 'Collection');
    if (award && !quiet && !landed)
      pocket.firstElementChild.animate(
        [
          { transform: 'translateY(-32%) rotate(-16deg) scale(.7)' },
          { transform: 'translateY(4%) rotate(4deg) scale(1.05)', offset: 0.64 },
          { transform: 'none' },
        ],
        { duration: 510, easing: 'ease-out' },
      );
  }
  function setView(next, force) {
    if (next === view && !force) return;
    if (view === 'cabinet' && next !== view) carousel.reset();
    const was = view;
    view = next;
    const active = !!view,
      cabinetOn = view === 'cabinet';
    if (!active && was) {
      returnTo = null;
      shell.classList.remove('leavingPort');
    }
    if (!opened()) book.inert = active;
    profile.inert = view !== 'bearing';
    cabinet.inert = !cabinetOn;
    layer.inert = !active;
    layer.setAttribute('aria-hidden', String(!active));
    shell.classList.toggle('atPort', active);
    const label = cabinetOn
      ? returnTo
        ? galleryText('返回', 'Back')
        : galleryText('罗盘', 'Dial')
      : galleryText('藏品', 'Items');
    key.querySelector('span').textContent = label;
    const navigate = cabinetOn
      ? returnTo
        ? galleryText('返回先前的位置', 'Back to previous scene')
        : galleryText('年度罗盘', 'Year compass')
      : galleryText('年度收藏柜', 'Collection');
    key.setAttribute('aria-label', navigate);
    key.title = navigate;
    if (cabinetOn) prepareCard();
    else if (!editor.hidden) customize(false);
    if (active || was) {
      if (!active)
        hint.textContent =
          page === n - 1
            ? galleryText('回到开头', 'Start over')
            : small
              ? galleryText('向上滑动', 'Swipe up')
              : galleryText('滚动继续', 'Scroll down');
      $('#count').textContent = active
        ? pageLabel(anchor, cabinetOn ? ' B' : ' A')
        : pageLabel(page);
    }
  }
  // Compose from the last stop backwards. The inverse removes each extra
  // distance in the opposite order, preserving the letter's pixel scale.
  function travel(raw) {
    return records.extend(readings.extend(exhibits.extend(raw)));
  }
  function fromTravel(distance) {
    return exhibits.compress(readings.compress(records.compress(distance)));
  }
  function paint(raw, force) {
    turnAlbum?.(records.phase(raw), force);
    if (!unfolding) drawGallery(raw, force);
  }
  function drawGallery(raw, force) {
    const phase = readings.phase(raw);
    const spin = phase / lastBearing;
    const x = readings.camera(exhibits.camera(raw)) - anchor;
    if (x <= 0.003 || x >= 2.92) {
      dock(x >= 2.92 ? 1 : 0, force);
      reachedEnd = false;
      pocketArt();
      if (!layer.hidden) layer.hidden = true;
      if (view) setView('', true);
      return;
    }
    const measureNow = layer.hidden || force || !flight;
    layer.hidden = false;
    if (measureNow) {
      measure();
      lightAstrolabe(dial);
    }
    const enter = cue(x, 0.04, 0.73),
      change = cue(x, 1.1, 1.83),
      exit = cue(x, 2.1, 2.92);
    const inSight = enter > 0.44 && exit < 0.5;
    setView(!inSight ? '' : change < 0.5 ? 'bearing' : 'cabinet', force);
    const end = exhibits.atItem(relics.length - 1);
    if (raw < end - 0.002) reachedEnd = false;
    // A scripted trip earns the last exhibit only on arrival, never by
    // passing through it on the way to a different chapter.
    else if (!trip && (x < 2.1 || (at >= anchor + span && at < end))) reachedEnd = true;
    pocketArt();
    if (editor.hidden && change > 0.02) {
      if (trip?.data !== 'toCompass') carousel.follow(exhibits.phase(raw));
      const last = selected === relics.length - 1;
      const label = last
        ? galleryText('上滑收好藏品', 'Swipe to close')
        : galleryText('上滑换一件', 'Swipe for next');
      if (swipeLabel.textContent !== label) swipeLabel.textContent = label;
      if (view === 'cabinet') {
        const next = last
          ? galleryText('收起收藏柜', 'Close collection')
          : galleryText('下一件藏品', 'Next item');
        if (hint.textContent !== next) hint.textContent = next;
      }
    }
    shell.classList.toggle('leavingPort', inSight && exit > 0.26);
    // Direct trips to and from the cabinet bypass the intervening readings.
    // Natural scrolling can always scrub back over the same bearings.
    if (change < 0.75 && (!trip || trip.data === 'dial')) {
      compass.follow(phase, force && onDial(at) && onDial(raw));
    }
    if (view === 'bearing') {
      const next =
        compass.mode === 'roles'
          ? ' MBTI'
          : compass.mode === 'type'
            ? galleryText('协作风格', 'Work style')
            : galleryText('收藏柜', 'Collection');
      const label =
        (small ? galleryText('上滑看', 'Swipe for ') : galleryText('继续看', 'Next · ')) + next;
      if (hint.textContent !== label) hint.textContent = label;
    }
    const float = quiet ? 0 : 1;
    // Follow the brass knob out of the instrument. The sky opens behind
    // the hand along the same parabolic arc, leaving the horizon upright.
    const lift = quiet || !flight ? 0 : 1 - enter;
    const dx = lift ? lift * (flight.knob.x - flight.from.x) : 0;
    const dy = lift ? lift * (flight.knob.y - flight.from.y) - 4 * lift * enter * h * 0.085 : 0;
    const size = lift ? mix(flight.knob.d / flight.from.d, 1, enter) : 1;
    const openedSky = cue(x, 0.105, 0.655);
    sky.style.clipPath =
      quiet || !flight || openedSky === 1
        ? 'none'
        : 'circle(' +
          (flight.from.d * size * 0.43 + Math.hypot(w, h) * openedSky * 0.73) +
          'px at ' +
          (flight.from.x + dx) +
          'px ' +
          (flight.from.y + dy) +
          'px)';
    layer.style.visibility = quiet && !inSight ? 'hidden' : '';
    dock(exit, measureNow);
    constellation.style.transform =
      translation(0, h * float * (0.09 - 0.15 * change)) + ' scale(1.24)';
    profile.style.visibility = change >= (quiet ? 0.5 : 0.75) ? 'hidden' : '';
    cabinet.style.visibility = change < (quiet ? 0.5 : 0.22) ? 'hidden' : '';
    // Swap the dial for the keepsake exactly when both face edge-on.
    const edge = cue(change, 0.43, 0.75),
      path = cue(change, 0.02, 0.72) * float;
    const away = cue(change, 0, 0.38),
      arrival = quiet ? 1 : cue(x, 0.435, 0.68) * (1 - away),
      arrive = quiet ? 1 : cue(change, 0.48, 0.9);
    for (const [i, el] of leaves.entries()) {
      el.style.transform =
        translation(0, (i - 1) * h * float * (away - lift) * 0.055) + scaleBy(arrival);
    }
    if (flight)
      dial.style.transform =
        translation(
          dx + flight.dx * path,
          dy + flight.dy * path - h * 0.077 * 4 * path * (1 - path),
        ) +
        scaleBy(size - path * (1 - flight.ratio)) +
        ' perspective(900px) rotateY(' +
        -90 * edge * float +
        'deg)';
    marks.style.transform =
      'rotate(' + float * ((1 - enter) * 100 - spin * 90 + change * 120) + 'deg)';
    const flip = cue(change, 0.75, 1);
    arch.style.transform = scaleBy(quiet ? 1 : cue(change, 0.28, 0.71));
    display.style.visibility = !quiet && change < 0.75 ? 'hidden' : '';
    display.style.transform = 'perspective(900px) rotateY(' + float * 90 * (1 - flip) + 'deg)';
    caseLabel.style.transform = translation(0, h * (1 - arrive) * 0.045) + scaleBy(arrive);
    for (const el of plates) el.style.transform = scaleBy(arrive);
    const land = quiet ? 1 : cue(change, 0.26, 0.84);
    shelf.style.transform = translation(0, h * (1 - land) * 0.18) + ' scaleY(' + land + ')';
    for (const [i, slot] of slots.entries()) {
      const t = quiet ? 1 : cue(change, 0.27 + i * 0.033, 0.85 + i * 0.019);
      slot.style.transform = 'perspective(550px) rotateX(' + (1 - t) * -90 + 'deg)';
      slot.lastElementChild.style.visibility = t < 0.67 ? 'hidden' : '';
    }
  }
  return {
    anchor,
    span,
    prepareDial: (raw) => compass.follow(readings.phase(raw)),
    albumStop: records.atItem,
    relicStop: exhibits.atItem,
    onDial,
    posterPicks: () => relics.filter((item) => chosen.has(item)).map((item) => item.kind),
    travel,
    fromTravel,
    // The cabinet shortcut starts at the flip, with the chosen reading intact.
    shortcut(from, to) {
      const finish = readings.atItem(lastBearing);
      // Flip the selected keepsake back into the dial without rewinding the shelf.
      if (view === 'cabinet' && onDial(to) && from >= anchor + 2) return anchor + 2;
      return from >= anchor + 0.97 && from < finish && to >= anchor + 2 ? finish : from;
    },
    paint,
    unfold,
    bookmark() {
      const prior = returnTo,
        slot = selected;
      return () => {
        returnTo = prior;
        if (slot !== selected) reveal(slot, false);
      };
    },
    linkedStop(hash) {
      if (
        ['#encore', '#night-radio', '#poster-studio', '#world', '#friends', '#radio'].includes(hash)
      )
        return paperTrack.limit;
      const links = {
        '#daylight': 3,
        '#airship': 6,
        '#launch': 8,
        '#signal': 10,
        '#memories': 1,
        '#playlist': 5,
      };
      if (Object.hasOwn(links, hash)) {
        const index = pageOf(links[hash]);
        return index < 0 ? null : index;
      }
      if (hash === '#compass') return anchor + 1;
      if (hash === '#collection') return anchor + 2;
      return null;
    },
    position(raw) {
      return raw <= anchor ? records.camera(raw) : Math.max(anchor, exhibits.camera(raw) - span);
    },
    physical(index) {
      return index > anchor ? exhibits.seek(index + span) : records.seek(index);
    },
    advance(raw, sign) {
      const stop = records.advance(raw, sign) ?? exhibits.advance(raw, sign);
      if (stop !== null) return stop;
      const i = readings.camera(exhibits.camera(raw)) - anchor;
      // A small overscroll past the next chapter still belongs to it.
      // Going back from there should visit the cabinet, not skip both stops.
      if (i < -0.34 || page > anchor + 1) return null;
      if (view === 'bearing') {
        const { mode, starts } = compass;
        if (sign > 0) {
          if (mode === 'roles') return readings.atItem(starts.type);
          if (mode === 'type') return readings.atItem(starts.facts);
          return anchor + 2;
        }
        if (mode === 'facts') return readings.atItem(starts.type);
        if (mode === 'type' && starts.type) return anchor + 1;
        return anchor;
      }
      if (sign > 0) {
        if (i < 0.91) return anchor + 1;
        if (i < 1.9) return anchor + 2;
        if (i < 2.58) return anchor + 3;
      } else {
        if (i > 2.09) return anchor + 2;
        if (i > 1.09) return readings.atItem(compass.starts.facts);
        if (i > 0.04) return anchor;
      }
      return null;
    },
    get view() {
      return view;
    },
  };
}
