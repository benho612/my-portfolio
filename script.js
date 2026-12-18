// Ben Ho, portfolio: the opening sweep, the command menu following the page, titles cutting in, and the project
// pages' contents list. Everything works without it; it only adds motion and the "you are here" marker.
(function () {
    var root = document.documentElement;
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.classList.add('js');

    // The opening, once per visit: two blue sweeps, then the name slams in (index only, where there are .wipe panels).
    if (!still && document.querySelector('.wipe')) {
        var seen = false;
        try { seen = sessionStorage.getItem('intro') === '1'; sessionStorage.setItem('intro', '1'); } catch (e) {}
        if (!seen) root.classList.add('intro');
    }

    // Section titles cut in as their section reaches the screen. (The title itself is clipped away until then, and a
    // fully clipped element never counts as visible, so it's the section that's watched.)
    var reveals = document.querySelectorAll('[data-reveal]');
    if ('IntersectionObserver' in window && !still) {
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (!e.isIntersecting) return;
                e.target.querySelectorAll(':scope > [data-reveal]').forEach(function (t) { t.classList.add('in'); });
                io.unobserve(e.target);
            });
        }, { rootMargin: '0px 0px -25% 0px' });
        reveals.forEach(function (el) { io.observe(el.parentElement); });
    } else {
        reveals.forEach(function (el) { el.classList.add('in'); });
    }

    // The command menu marks the section on screen (only links into this page's own sections).
    var menu = Array.prototype.filter.call(document.querySelectorAll('.cmd li a[href^="#"]'), function (a) {
        return document.getElementById(a.getAttribute('href').slice(1));
    });
    if (menu.length) {
        var sections = menu.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
        var mark = function () {
            var line = window.innerHeight * 0.4, current = -1;
            sections.forEach(function (s, i) { if (s.getBoundingClientRect().top <= line) current = i; });
            if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = sections.length - 1;
            menu.forEach(function (a, i) {
                if (i === current) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
            });
        };
        window.addEventListener('scroll', mark, { passive: true });
        window.addEventListener('resize', mark);
        mark();
    }

    // Looping clips play only while on screen, and not at all for people who asked for less motion.
    var loops = document.querySelectorAll('video[data-loop]');
    loops.forEach(function (v) {
        if (still) { v.removeAttribute('autoplay'); v.pause(); return; }
        if (!('IntersectionObserver' in window)) return;
        new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause();
            });
        }).observe(v);
    });

    // Project pages: the floating contents list folds away to its tab and highlights the topic on screen.
    var box = document.getElementById('contents');
    var toggle = document.getElementById('toc-toggle');
    if (box && toggle) {
        var links = Array.prototype.slice.call(box.querySelectorAll('a[href^="#"]'));
        var WIDE = 1500; // narrower than this, the list would sit over the text, so it starts folded

        var setOpen = function (open, remember) {
            box.classList.toggle('collapsed', !open);
            toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
            toggle.setAttribute('aria-label', open ? 'Hide the contents list' : 'Show the contents list');
            if (remember) { try { localStorage.setItem('tocOpen', open ? '1' : '0'); } catch (e) {} }
        };

        var saved = null;
        try { saved = localStorage.getItem('tocOpen'); } catch (e) {}
        setOpen(saved === null ? window.innerWidth >= WIDE : saved === '1', false);

        toggle.addEventListener('click', function () { setOpen(box.classList.contains('collapsed'), true); });
        links.forEach(function (a) {
            a.addEventListener('click', function () { if (window.innerWidth < WIDE) setOpen(false, false); });
        });

        var targets = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
        var spy = function () {
            var current = 0;
            for (var i = 0; i < targets.length; i++) if (targets[i] && targets[i].getBoundingClientRect().top <= 140) current = i;
            if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = targets.length - 1;
            links.forEach(function (a, i) { a.classList.toggle('active', i === current); });
        };
        window.addEventListener('scroll', spy, { passive: true });
        window.addEventListener('resize', spy);
        spy();
    }

    // Project page tabs (Oathspire): a click, the arrow keys or the address's # picks the panel.
    var tablist = document.querySelector('[role="tablist"]');
    if (tablist) {
        var tabs = Array.prototype.slice.call(tablist.querySelectorAll('[role="tab"]'));
        var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
        var choose = function (i) {
            tabs.forEach(function (t, k) {
                var on = k === i;
                t.setAttribute('aria-selected', on ? 'true' : 'false');
                t.tabIndex = on ? 0 : -1;
                panels[k].hidden = !on;
                // a video in a hidden panel would go on playing unseen
                if (!on) panels[k].querySelectorAll('video').forEach(function (v) { v.pause(); });
            });
        };
        var show = function (i) { choose(i); history.replaceState(null, '', '#' + panels[i].id); };
        tabs.forEach(function (t, i) {
            t.addEventListener('click', function () { show(i); });
            t.addEventListener('keydown', function (e) {
                var next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
                if (next === undefined) return;
                e.preventDefault();
                next = (next + tabs.length) % tabs.length;
                show(next);
                tabs[next].focus();
            });
        });
        // The address can point into either panel: open that one and bring the place into view (for a panel, its tabs).
        var follow = function () {
            var target = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
            if (!target) return;
            panels.forEach(function (p, k) {
                if (!p.contains(target)) return;
                choose(k);
                (target === p ? tablist : target).scrollIntoView();
            });
        };
        window.addEventListener('hashchange', follow);
        follow();
        // A fresh load's own jump to the # came while its panel was still hidden: go there again once the page has its length.
        window.addEventListener('load', follow);
    }
})();
