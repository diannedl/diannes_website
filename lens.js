// Magnifier on [data-lens] panels: a 2.5x flat zoom (no curvature) that follows the pointer.
(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const Z = 2.5;
    document.querySelectorAll('[data-lens]').forEach((panel) => {
        const img = panel.querySelector('img');
        if (!img) return;
        const lens = document.createElement('div');
        lens.className = 'cs-lens';
        lens.setAttribute('aria-hidden', 'true');
        panel.appendChild(lens);
        panel.addEventListener('mousemove', (e) => {
            const r = panel.getBoundingClientRect();
            const x = e.clientX - r.left - panel.clientLeft, y = e.clientY - r.top - panel.clientTop;
            const nw = img.naturalWidth || img.width, nh = img.naturalHeight || img.height;
            const k = Math.min(img.offsetWidth / nw, img.offsetHeight / nh), cw = nw * k, ch = nh * k;
            const ox = img.offsetLeft + (img.offsetWidth - cw) / 2, oy = img.offsetTop + (img.offsetHeight - ch) / 2;
            const R = lens.offsetWidth / 2;
            lens.style.transform = `translate(${x - R}px, ${y - R}px)`;
            lens.style.backgroundImage = `url("${img.currentSrc || img.src}")`;
            lens.style.backgroundSize = `${cw * Z}px ${ch * Z}px`;
            lens.style.backgroundPosition = `${R - (x - ox) * Z}px ${R - (y - oy) * Z}px`;
            lens.style.opacity = '1';
        });
        panel.addEventListener('mouseleave', () => { lens.style.opacity = '0'; });
    });
})();
