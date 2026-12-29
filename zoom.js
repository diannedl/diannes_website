// Final designs: click a screen to see it larger. Clicking anywhere (or Escape) closes it
// and puts focus back on the screen that opened it.
(() => {
    const screens = document.querySelectorAll('.cs-zoom');
    if (!screens.length) return;
    const root = document.documentElement;
    let overlay = null;
    let opener = null;

    const close = () => {
        if (!overlay) return;
        overlay.remove();
        overlay = null;
        root.classList.remove('has-zoom');
        document.removeEventListener('keydown', onKey);
        if (opener) opener.focus({ preventScroll: true });
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };

    screens.forEach((btn) => btn.addEventListener('click', () => {
        const img = btn.querySelector('img');
        if (!img) return;
        opener = btn;
        overlay = document.createElement('button');
        overlay.type = 'button';
        overlay.className = 'cs-zoom-overlay';
        overlay.setAttribute('aria-label', 'Close the enlarged screen');
        const big = document.createElement('img');
        big.src = img.currentSrc || img.src;
        big.alt = img.alt;
        overlay.appendChild(big);
        overlay.addEventListener('click', close);
        document.body.appendChild(overlay);
        root.classList.add('has-zoom');
        document.addEventListener('keydown', onKey);
        overlay.focus({ preventScroll: true });
    }));
})();
