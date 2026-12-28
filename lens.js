// Magnifier on [data-lens] panels: a 2.5x flat zoom (no curvature).
// Mouse: the lens follows the pointer. Touch: press and hold, then drag; the lens floats
// above the finger so the finger doesn't cover what's being magnified.
(() => {
    const Z = 2.5;
    const HOLD_MS = 250, MOVE_CANCEL = 10, TOUCH_LIFT = 110;

    document.querySelectorAll('[data-lens]').forEach((panel) => {
        const img = panel.querySelector('img');
        if (!img) return;
        const lens = document.createElement('div');
        lens.className = 'cs-lens';
        lens.setAttribute('aria-hidden', 'true');
        panel.appendChild(lens);

        // (x, y): the point to magnify; (lx, ly): where the lens is centred. Both relative to the panel.
        const show = (clientX, clientY, lift = 0) => {
            const r = panel.getBoundingClientRect();
            const x = clientX - r.left - panel.clientLeft, y = clientY - r.top - panel.clientTop;
            const nw = img.naturalWidth || img.width, nh = img.naturalHeight || img.height;
            const k = Math.min(img.offsetWidth / nw, img.offsetHeight / nh), cw = nw * k, ch = nh * k;
            const ox = img.offsetLeft + (img.offsetWidth - cw) / 2, oy = img.offsetTop + (img.offsetHeight - ch) / 2;
            const R = lens.offsetWidth / 2;
            const lx = x, ly = y - lift;
            lens.style.transform = `translate(${lx - R}px, ${ly - R}px)`;
            lens.style.backgroundImage = `url("${img.currentSrc || img.src}")`;
            lens.style.backgroundSize = `${cw * Z}px ${ch * Z}px`;
            lens.style.backgroundPosition = `${R - (x - ox) * Z}px ${R - (y - oy) * Z}px`;
            lens.style.opacity = '1';
        };
        const hide = () => { lens.style.opacity = '0'; };

        // Mouse and pen
        panel.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') show(e.clientX, e.clientY); });
        panel.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') hide(); });

        // Touch: a short hold turns the lens on, so an ordinary swipe still scrolls the page
        let timer = null, active = false, start = null;
        const end = () => { clearTimeout(timer); timer = null; active = false; panel.classList.remove('is-lensing'); hide(); };
        panel.addEventListener('touchstart', (e) => {
            if (e.touches.length !== 1) return end();
            const t = e.touches[0];
            start = { x: t.clientX, y: t.clientY };
            timer = setTimeout(() => {
                active = true;
                panel.classList.add('is-lensing');
                show(start.x, start.y, TOUCH_LIFT);
            }, HOLD_MS);
        }, { passive: true });
        panel.addEventListener('touchmove', (e) => {
            const t = e.touches[0];
            if (active) {
                e.preventDefault(); // hold the page still while magnifying
                show(t.clientX, t.clientY, TOUCH_LIFT);
            } else if (timer && Math.hypot(t.clientX - start.x, t.clientY - start.y) > MOVE_CANCEL) {
                clearTimeout(timer); timer = null; // they're scrolling
            }
        }, { passive: false });
        panel.addEventListener('touchend', end);
        panel.addEventListener('touchcancel', end);
        panel.addEventListener('contextmenu', (e) => { if (active || timer) e.preventDefault(); });
    });
})();
