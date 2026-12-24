// Phones and tablets have no hover. As on the homepage, the next-project photo shows in full colour
// once it is scrolled into focus: when its centre rises above FOCUS_LINE (a fraction of the screen
// height from the top, a little below the middle), or when the page reaches the bottom.
(function () {
    var cards = Array.prototype.slice.call(document.querySelectorAll('.cs-next--image'));
    if (!cards.length) return;
    var FOCUS_LINE = 0.62;
    var isDesktop = function () { return window.matchMedia('(min-width: 961px)').matches; };
    var frame = 0;

    function update() {
        frame = 0;
        var h = window.innerHeight;
        var atBottom = h + window.scrollY >= document.documentElement.scrollHeight - 2;
        cards.forEach(function (card) {
            var on = false;
            if (!isDesktop()) {
                var r = card.getBoundingClientRect();
                on = atBottom || r.top + r.height / 2 <= h * FOCUS_LINE;
            }
            card.classList.toggle('is-focus', on);
        });
    }

    function queue() {
        if (!frame) frame = requestAnimationFrame(update);
    }

    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    update();
})();
