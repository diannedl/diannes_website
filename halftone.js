// Halftone for case-study images: the same 1-bit ordered dither as the homepage columns
// (see index.html), for any image inside an element with [data-halftone].
// Each such image gets a halftone copy laid over it; .is-halftone-off on the element (e.g. on hover)
// fades the copy out to show the photo. When the pixels can't be read (opened via file://), small
// embedded copies of the photos from halftone-sources.js are used instead.
(() => {
    const CELL = 1;             // size of one dither pixel, in CSS px (2 device px on retina)
    const INK = [29, 28, 34];   // --dark-gray
    const INK_ALPHA = 0.82;
    const BAYER = [
         0, 32,  8, 40,  2, 34, 10, 42,
        48, 16, 56, 24, 50, 18, 58, 26,
        12, 44,  4, 36, 14, 46,  6, 38,
        60, 28, 52, 20, 62, 30, 54, 22,
         3, 35, 11, 43,  1, 33,  9, 41,
        51, 19, 59, 27, 49, 17, 57, 25,
        15, 47,  7, 39, 13, 45,  5, 37,
        63, 31, 55, 23, 61, 29, 53, 21,
    ];
    const LEVELS_CLIP = 0.01;
    const SHARPEN = 0.7;
    const SHARPEN_FINE = 0.9;
    const CONTRAST = 0.3;
    const FLATTEN = 0.06;
    const TONE_STEPS = 24;
    const GAMMA = 1.15;
    const PAPER = '#FAF8F4';    // --cream
    const SOURCES_SCRIPT = 'halftone-sources.js';

    const waitForImage = (img) => (img.complete && img.naturalWidth)
        ? Promise.resolve(img)
        : new Promise((resolve, reject) => {
            img.addEventListener('load', () => resolve(img), { once: true });
            img.addEventListener('error', reject, { once: true });
        });

    let embeddedSources;
    const loadEmbeddedSources = () => {
        if (!embeddedSources) {
            embeddedSources = new Promise((resolve, reject) => {
                if (window.HALFTONE_SOURCES) return resolve(window.HALFTONE_SOURCES);
                const script = document.createElement('script');
                script.src = SOURCES_SCRIPT;
                script.onload = () => window.HALFTONE_SOURCES ? resolve(window.HALFTONE_SOURCES) : reject();
                script.onerror = reject;
                document.head.appendChild(script);
            });
        }
        return embeddedSources;
    };

    const readPixels = (img, sw, sh) => {
        const sample = document.createElement('canvas');
        sample.width = sw;
        sample.height = sh;
        const sctx = sample.getContext('2d', { willReadFrequently: true });
        sctx.imageSmoothingEnabled = true;
        sctx.imageSmoothingQuality = 'high';
        sctx.drawImage(img, 0, 0, sw, sh);
        return sctx.getImageData(0, 0, sw, sh).data;
    };

    const samplePixels = async (source, sw, sh) => {
        try {
            return readPixels(source, sw, sh);
        } catch {
            const sources = await loadEmbeddedSources();
            const name = decodeURIComponent(source.getAttribute('src').split('/').pop());
            if (!sources[name]) throw new Error(`No embedded copy of ${name}`);
            const copy = new Image();
            copy.src = sources[name];
            await waitForImage(copy);
            return readPixels(copy, sw, sh);
        }
    };

    // Same tone mapping as the homepage: flatten grain, sharpen edges, stretch levels, S-curve
    const toneMap = (data, sw, sh) => {
        const n = sw * sh;
        const lum = new Float32Array(n);
        for (let i = 0; i < n; i++) {
            const j = i * 4;
            lum[i] = (0.2126 * data[j] + 0.7152 * data[j + 1] + 0.0722 * data[j + 2]) / 255;
        }
        const blur = (src, horizontal, R) => {
            const dst = new Float32Array(n);
            for (let y = 0; y < sh; y++) {
                for (let x = 0; x < sw; x++) {
                    let sum = 0;
                    for (let k = -R; k <= R; k++) {
                        const xx = horizontal ? Math.min(sw - 1, Math.max(0, x + k)) : x;
                        const yy = horizontal ? y : Math.min(sh - 1, Math.max(0, y + k));
                        sum += src[yy * sw + xx];
                    }
                    dst[y * sw + x] = sum / (2 * R + 1);
                }
            }
            return dst;
        };
        const local = blur(blur(lum, true, 2), false, 2);
        for (let i = 0; i < n; i++) {
            if (Math.abs(lum[i] - local[i]) < FLATTEN) lum[i] = local[i];
        }
        const soft = blur(blur(lum, true, 2), false, 2);
        const fine = blur(blur(lum, true, 1), false, 1);
        for (let i = 0; i < n; i++) {
            const broad = lum[i] - soft[i];
            const small = lum[i] - fine[i];
            lum[i] += (Math.abs(broad) > FLATTEN ? SHARPEN * broad : 0)
                + (Math.abs(small) > FLATTEN ? SHARPEN_FINE * small : 0);
        }
        const sorted = Float32Array.from(lum).sort();
        const lo = sorted[Math.floor(n * LEVELS_CLIP)];
        const hi = sorted[Math.min(n - 1, Math.ceil(n * (1 - LEVELS_CLIP)))];
        const span = Math.max(hi - lo, 0.05);
        for (let i = 0; i < n; i++) {
            const v = Math.pow(Math.min(1, Math.max(0, (lum[i] - lo) / span)), 1 / GAMMA);
            const curved = v + CONTRAST * (v * v * (3 - 2 * v) - v);
            lum[i] = Math.round(curved * TONE_STEPS) / TONE_STEPS;
        }
        return lum;
    };

    const render = async (entry) => {
        const { source, target, holder } = entry;
        await waitForImage(source);
        const box = { width: target.offsetWidth, height: target.offsetHeight };
        if (!box.width || !box.height) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const sizeKey = [box.width, box.height, dpr].join('|');
        if (entry.sizeKey === sizeKey) return;
        entry.sizeKey = sizeKey;

        // Match object-fit: cover, so dither pixels land at CELL on screen
        const coverScale = Math.max(box.width / source.naturalWidth, box.height / source.naturalHeight);
        const outW = Math.round(source.naturalWidth * coverScale * dpr);
        const outH = Math.round(source.naturalHeight * coverScale * dpr);
        const cell = Math.max(1, Math.round(CELL * dpr));
        const sw = Math.max(1, Math.ceil(outW / cell));
        const sh = Math.max(1, Math.ceil(outH / cell));
        const lumGrid = toneMap(await samplePixels(source, sw, sh), sw, sh);

        const small = document.createElement('canvas');
        small.width = sw;
        small.height = sh;
        const sctx = small.getContext('2d');
        const pixels = sctx.createImageData(sw, sh);
        const alpha = Math.round(INK_ALPHA * 255);
        for (let y = 0; y < sh; y++) {
            for (let x = 0; x < sw; x++) {
                const threshold = (BAYER[(y & 7) * 8 + (x & 7)] + 0.5) / 64;
                if (lumGrid[y * sw + x] >= threshold) continue;
                const k = (y * sw + x) * 4;
                pixels.data[k] = INK[0];
                pixels.data[k + 1] = INK[1];
                pixels.data[k + 2] = INK[2];
                pixels.data[k + 3] = alpha;
            }
        }
        sctx.putImageData(pixels, 0, 0);

        const out = document.createElement('canvas');
        out.width = outW;
        out.height = outH;
        const ctx = out.getContext('2d');
        ctx.fillStyle = PAPER;
        ctx.fillRect(0, 0, outW, outH);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(small, 0, 0, sw * cell, sh * cell);

        const blob = await new Promise((resolve) => out.toBlob(resolve));
        if (!blob) throw new Error('Halftone could not be encoded');
        const prev = target.dataset.halftoneUrl;
        const url = URL.createObjectURL(blob);
        target.dataset.halftoneUrl = url;
        target.src = url;
        await waitForImage(target).catch(() => {});
        holder.classList.add('is-halftone-ready');
        holder.classList.remove('is-halftone-fallback');
        if (prev) URL.revokeObjectURL(prev);
    };

    const init = () => {
        const entries = Array.from(document.querySelectorAll('[data-halftone] img:not(.halftone-layer)')).map((source) => {
            const holder = source.closest('[data-halftone]');
            const target = source.cloneNode(false);
            target.classList.add('halftone-layer');
            target.removeAttribute('srcset');
            target.removeAttribute('loading');
            target.alt = '';
            target.setAttribute('aria-hidden', 'true');
            source.after(target);
            return { source, target, holder };
        });
        if (!entries.length) return;

        const renderAll = () => Promise.all(entries.map((entry) => render(entry).catch(() => {
            entry.sizeKey = null;
            entry.holder.classList.add('is-halftone-fallback'); // faded grey photo if all else fails
        })));
        renderAll();

        let resizeTimer;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(renderAll, 250);
        });
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
