// Wireframes (the before/after tabs): zoom in and out with the buttons in the
// bottom-right corner, and once zoomed in, drag the picture around. It stops at
// the picture's edges. Switching tabs starts the other picture at full view.
(() => {
    const STEPS = [1, 1.5, 2, 3, 4];
    const icon = (paths) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">' + paths + '</svg>';

    document.querySelectorAll('.cs-tab-panel').forEach((panel) => {
        const img = panel.querySelector('img');
        if (!img) return;
        img.draggable = false;
        let s = 1, x = 0, y = 0, drag = null;

        const bar = document.createElement('div');
        bar.className = 'cs-wf-zoom';
        bar.innerHTML =
            '<button type="button" aria-label="Zoom out">' + icon('<path d="M6 12H18"/>') + '</button>' +
            '<button type="button" aria-label="Zoom in">' + icon('<path d="M6 12H18"/><path d="M12 6V18"/>') + '</button>';
        panel.appendChild(bar);
        const [outBtn, inBtn] = bar.querySelectorAll('button');

        const apply = () => {
            const mx = (s - 1) * panel.clientWidth / 2;
            const my = (s - 1) * panel.clientHeight / 2;
            x = Math.max(-mx, Math.min(mx, x));
            y = Math.max(-my, Math.min(my, y));
            img.style.transform = s === 1 ? '' : 'translate(' + x + 'px, ' + y + 'px) scale(' + s + ')';
            panel.classList.toggle('is-zoomed', s > 1);
            outBtn.disabled = s === STEPS[0];
            inBtn.disabled = s === STEPS[STEPS.length - 1];
        };
        const zoom = (dir) => {
            const i = Math.max(0, Math.min(STEPS.length - 1, STEPS.indexOf(s) + dir));
            const k = STEPS[i] / s;
            s = STEPS[i]; x *= k; y *= k;
            if (s === 1) { x = 0; y = 0; }
            apply();
        };
        outBtn.addEventListener('click', () => zoom(-1));
        inBtn.addEventListener('click', () => zoom(1));

        panel.addEventListener('pointerdown', (e) => {
            if (s === 1 || e.target.closest('button')) return;
            drag = { id: e.pointerId, px: e.clientX, py: e.clientY, x, y };
            try { panel.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ }
            panel.classList.add('is-dragging');
        });
        panel.addEventListener('pointermove', (e) => {
            if (!drag || drag.id !== e.pointerId) return;
            x = drag.x + e.clientX - drag.px;
            y = drag.y + e.clientY - drag.py;
            apply();
        });
        const end = () => { drag = null; panel.classList.remove('is-dragging'); };
        panel.addEventListener('pointerup', end);
        panel.addEventListener('pointercancel', end);

        // Back to full view when the panel is hidden (the other tab was chosen)
        new MutationObserver(() => { if (panel.hidden) { s = 1; x = 0; y = 0; apply(); } })
            .observe(panel, { attributes: true, attributeFilter: ['hidden'] });
        window.addEventListener('resize', apply);
        apply();
    });
})();
