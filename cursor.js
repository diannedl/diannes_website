// Circle cursor for the case study and About pages, matching the homepage's.
// Mouse and trackpad only. It's cream drawn with a "difference" blend, so it reads dark on the cream
// page and light over dark photos, inverting whatever text it passes over (as the homepage's does).
(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const root = document.documentElement;
    // Links, buttons, Read more toggles, tabs, and the enlargeable final designs (buttons)
    const INTERACTIVE = 'a[href], button, summary, label, select, [role="button"], [role="tab"]';
    const cursor = document.createElement('div');
    cursor.className = 'site-cursor';
    cursor.setAttribute('aria-hidden', 'true');

    const start = () => {
        document.body.appendChild(cursor);
        root.classList.add('has-site-cursor'); // hides the system pointer (see case-study.css)
    };
    if (document.body) start();
    else document.addEventListener('DOMContentLoaded', start, { once: true });

    let x = -100;
    let y = -100;
    let queued = false;
    const draw = () => {
        queued = false;
        cursor.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };
    document.addEventListener('pointermove', (e) => {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        x = e.clientX;
        y = e.clientY;
        cursor.classList.add('is-visible');
        const link = e.target.closest && e.target.closest(INTERACTIVE);
        cursor.classList.toggle('is-on-link', !!link); // grows from 18px to 24px over anything clickable
        if (!queued) {
            queued = true;
            requestAnimationFrame(draw);
        }
    }, { passive: true });
    document.addEventListener('mouseleave', () => cursor.classList.remove('is-visible'));
    document.addEventListener('mouseenter', () => cursor.classList.add('is-visible'));
})();
