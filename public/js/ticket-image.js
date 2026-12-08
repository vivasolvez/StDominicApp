// Draws the confirmed-token ticket onto a canvas and saves it as a PNG.
// Takes plain display strings, so it knows nothing about bookings or languages.
const TicketImage = (() => {
  const PAD = 24;
  const TW = 400; // ticket width
  const R = 22; // top corner radius
  const HEAD = 78;
  const BODY = 176;
  const PERF = 26;
  const STUB = 124;
  const W = PAD * 2 + TW;
  const H = PAD * 2 + HEAD + BODY + PERF + STUB;
  const SCALE = 3; // export at 3x for a crisp image on phone screens

  const C = {
    bg: '#f6f8f7',
    surface: '#ffffff',
    ink: '#152420',
    muted: '#6d7c76',
    border: '#e4e9e6',
    borderStrong: '#d4dcd8',
    tealDark: '#085a50',
  };
  const UI_FONT = 'Inter, -apple-system, "Segoe UI", Roboto, sans-serif';
  const DISPLAY_FONT = 'Lora, Georgia, serif';

  function topRoundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
  }

  function circle(ctx, cx, cy, r) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function fit(ctx, text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth) return text;
    let s = text;
    while (s.length && ctx.measureText(`${s}…`).width > maxWidth) s = s.slice(0, -1);
    return `${s}…`;
  }

  function label(ctx, text, x, y) {
    ctx.fillStyle = C.muted;
    ctx.font = `600 11px ${UI_FONT}`;
    ctx.fillText(text.toUpperCase(), x, y);
  }

  function field(ctx, labelText, value, x, y, maxWidth) {
    label(ctx, labelText, x, y);
    ctx.fillStyle = C.ink;
    ctx.font = `700 15px ${UI_FONT}`;
    ctx.fillText(fit(ctx, value, maxWidth), x, y + 20);
  }

  async function draw(t) {
    await Promise.all([
      document.fonts.load(`600 54px Lora`),
      document.fonts.load(`700 15px Inter`),
      document.fonts.load(`600 11px Inter`),
    ]).catch(() => {});

    const canvas = document.createElement('canvas');
    canvas.width = W * SCALE;
    canvas.height = H * SCALE;
    const ctx = canvas.getContext('2d');
    ctx.scale(SCALE, SCALE);

    const x = PAD;
    const y = PAD;
    const bottom = H - PAD;
    const perfY = y + HEAD + BODY + PERF / 2;

    // Ticket shape: white body, then the gradient header on top.
    ctx.fillStyle = C.surface;
    topRoundRect(ctx, x, y, TW, bottom - y, R);
    ctx.fill();

    const grad = ctx.createLinearGradient(0, y, 0, y + HEAD);
    grad.addColorStop(0, '#19a896');
    grad.addColorStop(0.6, '#0c7c6e');
    grad.addColorStop(1, '#086458');
    ctx.fillStyle = grad;
    topRoundRect(ctx, x, y, TW, HEAD, R);
    ctx.fill();

    // Punch out the side notches and the scalloped bottom edge, then fill
    // the page background in behind so the holes show it.
    ctx.globalCompositeOperation = 'destination-out';
    circle(ctx, x, perfY, 13);
    circle(ctx, x + TW, perfY, 13);
    const scallops = Math.round(TW / 18);
    const step = TW / scallops;
    for (let i = 0; i < scallops; i++) circle(ctx, x + step * (i + 0.5), bottom, 7);
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';

    // Header: check badge, title, clinic name.
    const badgeX = x + 41;
    const badgeY = y + HEAD / 2;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    circle(ctx, badgeX, badgeY, 19);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(badgeX - 6, badgeY + 0.5);
    ctx.lineTo(badgeX - 2, badgeY + 4.5);
    ctx.lineTo(badgeX + 7, badgeY - 4.5);
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.font = `600 18px ${DISPLAY_FONT}`;
    ctx.fillText(fit(ctx, t.title, TW - 110), x + 72, y + 36);
    ctx.globalAlpha = 0.85;
    ctx.font = `400 13px ${UI_FONT}`;
    ctx.fillText(fit(ctx, t.clinic, TW - 110), x + 72, y + 56);
    ctx.globalAlpha = 1;

    // Body: patient name, divider, details grid.
    const bx = x + 22;
    const by = y + HEAD;
    const inner = TW - 44;
    const col = inner / 3;

    label(ctx, t.nameLabel, bx, by + 28);
    ctx.fillStyle = C.ink;
    ctx.font = `600 22px ${DISPLAY_FONT}`;
    ctx.fillText(fit(ctx, t.name, inner), bx, by + 56);

    ctx.fillStyle = C.border;
    ctx.fillRect(bx, by + 74, inner, 1);

    field(ctx, t.dateLabel, t.date, bx, by + 100, col * 2 - 12);
    field(ctx, t.sessionLabel, t.session, bx + col * 2, by + 100, col);
    field(ctx, t.visitLabel, t.visit, bx, by + 146, inner);

    // Tear line.
    ctx.strokeStyle = C.borderStrong;
    ctx.lineWidth = 2;
    ctx.lineCap = 'butt';
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(x + 22, perfY);
    ctx.lineTo(x + TW - 22, perfY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Stub: big token number.
    const sy = perfY + PERF / 2;
    const mid = x + TW / 2;
    ctx.textAlign = 'center';
    label(ctx, t.tokenLabel, mid, sy + 22);
    ctx.fillStyle = C.tealDark;
    ctx.font = `600 54px ${DISPLAY_FONT}`;
    ctx.fillText(t.token, mid, sy + 76);
    ctx.fillStyle = C.muted;
    ctx.font = `400 13px ${UI_FONT}`;
    ctx.fillText(fit(ctx, t.note, inner), mid, sy + 100);
    ctx.textAlign = 'left';

    return canvas;
  }

  // On phones, open the share sheet (it offers "Save Image" to Photos).
  // Everywhere else, or if sharing isn't available, download the PNG.
  async function save(t) {
    const canvas = await draw(t);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    const file = new File([blob], t.filename, { type: 'image/png' });

    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    if (isTouch && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: t.title });
        return;
      } catch (err) {
        if (err.name === 'AbortError') return;
      }
    }

    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: t.filename });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return { save };
})();
