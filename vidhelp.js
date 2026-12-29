// "Videos not playing?": hover shows the note on desktop (CSS); a tap toggles it on touch screens
(function () {
    var help = document.querySelector('.cs-vidhelp');
    if (!help) return;
    var btn = help.querySelector('.cs-vidhelp-btn');
    var hover = window.matchMedia('(hover: hover) and (pointer: fine)');
    function set(open) { help.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', String(open)); }
    btn.addEventListener('click', function () { if (!hover.matches) set(!help.classList.contains('is-open')); });
    document.addEventListener('click', function (e) { if (!help.contains(e.target)) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
})();
