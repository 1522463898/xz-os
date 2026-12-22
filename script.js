/* =========================================================
   XZ·OS 个人主页脚本
   1. 开场星幕：鼠标 / 手指划开三道光痕入场
   2. 打字机、导航高亮、滚动显现、鼠标柔光
   ========================================================= */
(() => {
    'use strict';

    const doc = document;
    const body = doc.body;
    const page = doc.getElementById('page');
    const veil = doc.getElementById('veil');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* =====================================================
       一、页面基础交互
       ===================================================== */

    // 打字机
    function initTyping() {
        const el = doc.querySelector('.typed');
        if (!el) return;
        const roles = ['创新', '游戏', 'MC', '探索'];
        let roleIndex = 0;
        let charIndex = 0;
        let deleting = false;

        function tick() {
            const word = roles[roleIndex];
            if (!deleting) {
                charIndex++;
                el.textContent = word.slice(0, charIndex);
                if (charIndex >= word.length) {
                    deleting = true;
                    setTimeout(tick, 1900);
                } else {
                    setTimeout(tick, 170);
                }
            } else {
                charIndex--;
                el.textContent = word.slice(0, charIndex);
                if (charIndex <= 0) {
                    deleting = false;
                    roleIndex = (roleIndex + 1) % roles.length;
                    setTimeout(tick, 360);
                } else {
                    setTimeout(tick, 85);
                }
            }
        }

        setTimeout(tick, 550);
    }

    // 导航高亮（滚动监听）
    function initNavSpy() {
        const links = Array.from(doc.querySelectorAll('.nav__links a'));
        const sections = Array.from(doc.querySelectorAll('main .section[id]'));
        if (!links.length || !sections.length) return;

        const setActive = (id) => {
            links.forEach((a) => {
                a.classList.toggle('active', a.getAttribute('href') === '#' + id);
            });
        };

        if (!('IntersectionObserver' in window)) return;

        const spy = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) setActive(entry.target.id);
            });
        }, { rootMargin: '-42% 0px -52% 0px', threshold: 0 });

        sections.forEach((sec) => spy.observe(sec));
    }

    // 滚动显现
    function initReveal() {
        const items = Array.from(doc.querySelectorAll('.reveal'));
        if (!items.length) return;

        if (!('IntersectionObserver' in window) || reducedMotion) {
            items.forEach((el) => el.classList.add('in'));
            return;
        }

        const io = new IntersectionObserver((entries, observer) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('in');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

        items.forEach((el) => io.observe(el));
    }

    // 鼠标柔光
    function initCursorGlow() {
        const glow = doc.getElementById('cursorGlow');
        if (!glow) return;
        if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
        if (reducedMotion) return;

        let tx = window.innerWidth / 2;
        let ty = window.innerHeight / 2;
        let cx = tx;
        let cy = ty;
        let active = false;
        let raf = 0;

        function render() {
            cx += (tx - cx) * 0.12;
            cy += (ty - cy) * 0.12;
            glow.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
            if (Math.abs(tx - cx) > 0.4 || Math.abs(ty - cy) > 0.4) {
                raf = requestAnimationFrame(render);
            } else {
                raf = 0;
            }
        }

        window.addEventListener('pointermove', (e) => {
            if (e.pointerType && e.pointerType !== 'mouse') return;
            tx = e.clientX;
            ty = e.clientY;
            if (!active) {
                active = true;
                cx = tx;
                cy = ty;
                glow.classList.add('is-on');
            }
            if (!raf) raf = requestAnimationFrame(render);
        }, { passive: true });

        doc.addEventListener('mouseleave', () => {
            glow.classList.remove('is-on');
            active = false;
        });
    }

    /* =====================================================
       二、开场星幕
       ===================================================== */

    function initVeil() {
        const fog = doc.getElementById('veilFog');
        const trail = doc.getElementById('veilTrail');
        const cursor = doc.getElementById('veilCursor');
        const ghost = doc.getElementById('veilGhost');
        const hint = doc.getElementById('veilHint');
        const marks = Array.from(doc.querySelectorAll('.veil__mark'));
        const skipBtn = doc.getElementById('veilSkip');
        const flash = doc.getElementById('veilFlash');
        const stage = doc.getElementById('veilStage');

        if (!veil || !fog || !trail) {
            forceOpen();
            return;
        }

        const fctx = fog.getContext('2d');
        const tctx = trail.getContext('2d');
        if (!fctx || !tctx) {
            forceOpen();
            return;
        }

        const MAX_SLASHES = 3;
        const TOTAL_FALLBACK = 1500; // 累计滑动距离兜底，避免一直划不中
        let W = 0;
        let H = 0;
        let DPR = 1;
        let slashMin = 190;
        let brush = 76;

        let phase = 'veil'; // veil → opening → open
        let rafId = 0;
        let lastT = 0;
        let drawing = false;
        let pointerId = null;
        let lastX = 0;
        let lastY = 0;
        let strokeLen = 0;
        let strokeCounted = false;
        let slashes = 0;
        let totalErase = 0;

        const particles = [];
        let trailDirty = false;
        let trailTicks = 0;

        const rnd = (a, b) => a + Math.random() * (b - a);

        /* ---------- 绘制星幕 ---------- */
        function paintFog() {
            W = window.innerWidth;
            H = window.innerHeight;
            DPR = Math.min(window.devicePixelRatio || 1, 2);
            slashMin = Math.min(W, H) < 600 ? 105 : 180;
            brush = Math.min(W, H) < 600 ? 44 : 60;

            [fog, trail].forEach((c) => {
                c.width = Math.round(W * DPR);
                c.height = Math.round(H * DPR);
            });
            fctx.setTransform(DPR, 0, 0, DPR, 0, 0);
            tctx.setTransform(DPR, 0, 0, DPR, 0, 0);
            fctx.globalCompositeOperation = 'source-over';
            fctx.clearRect(0, 0, W, H);
            drawScene();
            tctx.clearRect(0, 0, W, H);
        }

        function drawScene() {
            const ctx = fctx;
            const w = W;
            const h = H;

            // 固定种子，保证每次重绘都是同一片星夜
            let seed = 20261222;
            const rand = () => {
                seed = (seed * 1664525 + 1013904223) >>> 0;
                return seed / 4294967296;
            };

            ctx.save();
            ctx.globalCompositeOperation = 'source-over';

            // 底色
            const base = ctx.createLinearGradient(0, 0, w * 0.35, h);
            base.addColorStop(0, '#050817');
            base.addColorStop(0.42, '#0a1330');
            base.addColorStop(0.72, '#121236');
            base.addColorStop(1, '#070a1d');
            ctx.fillStyle = base;
            ctx.fillRect(0, 0, w, h);

            // 极光星云
            ctx.globalCompositeOperation = 'lighter';
            const blobs = [
                { x: 0.14, y: 0.16, r: 0.62, c: '56,189,248', a: 0.24 },
                { x: 0.88, y: 0.12, r: 0.55, c: '99,102,241', a: 0.26 },
                { x: 0.66, y: 0.80, r: 0.70, c: '139,92,246', a: 0.22 },
                { x: 0.20, y: 0.86, r: 0.55, c: '45,212,191', a: 0.14 },
                { x: 0.50, y: 0.44, r: 0.50, c: '59,130,246', a: 0.15 },
                { x: 0.46, y: 0.24, r: 0.38, c: '236,72,153', a: 0.07 }
            ];
            for (const b of blobs) {
                const cx = b.x * w;
                const cy = b.y * h;
                const R = b.r * Math.max(w, h);
                const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
                rg.addColorStop(0, `rgba(${b.c},${b.a})`);
                rg.addColorStop(0.45, `rgba(${b.c},${b.a * 0.45})`);
                rg.addColorStop(1, `rgba(${b.c},0)`);
                ctx.fillStyle = rg;
                ctx.fillRect(0, 0, w, h);
            }

            // 银河光带
            ctx.save();
            ctx.translate(w * 0.5, h * 0.44);
            ctx.rotate(-0.52);
            const band = ctx.createLinearGradient(0, -h * 0.12, 0, h * 0.12);
            band.addColorStop(0, 'rgba(120,160,255,0)');
            band.addColorStop(0.5, 'rgba(150,180,255,0.075)');
            band.addColorStop(1, 'rgba(120,160,255,0)');
            ctx.fillStyle = band;
            ctx.fillRect(-w, -h * 0.12, w * 2, h * 0.24);
            for (let i = 0; i < 520; i++) {
                const gx = (rand() - 0.5) * w * 1.7;
                const gy = ((rand() + rand() + rand() - 1.5) / 1.5) * h * 0.07;
                const s = 0.35 + rand() * 0.85;
                ctx.fillStyle = `rgba(${rand() < 0.3 ? '190,215,255' : '255,255,255'},${0.12 + rand() * 0.4})`;
                ctx.beginPath();
                ctx.arc(gx, gy, s, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();

            // 雾气云丝
            ctx.globalCompositeOperation = 'screen';
            for (let i = 0; i < 28; i++) {
                const x = rand() * w;
                const y = rand() * h;
                const rx = (0.10 + rand() * 0.22) * w;
                const ry = rx * (0.16 + rand() * 0.22);
                const alpha = 0.03 + rand() * 0.05;
                const tone = rand() > 0.45 ? '190,215,255' : '140,160,255';
                ctx.save();
                ctx.translate(x, y);
                ctx.rotate(-0.6 + rand() * 1.2);
                ctx.scale(1, ry / rx);
                const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
                grad.addColorStop(0, `rgba(${tone},${alpha})`);
                grad.addColorStop(0.55, `rgba(${tone},${alpha * 0.5})`);
                grad.addColorStop(1, `rgba(${tone},0)`);
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.arc(0, 0, rx, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            // 繁星
            ctx.globalCompositeOperation = 'lighter';
            const starCount = Math.round((w * h) / 3000);
            for (let i = 0; i < starCount; i++) {
                const x = rand() * w;
                const y = rand() * h * 0.96;
                const big = rand() < 0.14;
                const s = big ? 1.1 + rand() * 1.2 : 0.4 + rand() * 0.9;
                const a = 0.22 + rand() * 0.68;
                ctx.fillStyle = rand() < 0.2 ? `rgba(170,215,255,${a})` : `rgba(255,255,255,${a})`;
                ctx.beginPath();
                ctx.arc(x, y, s, 0, Math.PI * 2);
                ctx.fill();
                if (s > 1.75) {
                    const L = s * 4.6;
                    ctx.strokeStyle = `rgba(210,235,255,${a * 0.45})`;
                    ctx.lineWidth = 0.7;
                    ctx.beginPath();
                    ctx.moveTo(x - L, y);
                    ctx.lineTo(x + L, y);
                    ctx.moveTo(x, y - L);
                    ctx.lineTo(x, y + L);
                    ctx.stroke();
                }
            }

            // 中央启明星徽记
            const ex = w * 0.5;
            const ey = h * (w < 640 ? 0.36 : 0.40);
            const er = Math.min(w, h) * (w < 640 ? 0.085 : 0.075);

            const halo = ctx.createRadialGradient(ex, ey, 0, ex, ey, er * 3.3);
            halo.addColorStop(0, 'rgba(140,200,255,0.30)');
            halo.addColorStop(0.42, 'rgba(99,102,241,0.15)');
            halo.addColorStop(1, 'rgba(99,102,241,0)');
            ctx.fillStyle = halo;
            ctx.fillRect(ex - er * 3.3, ey - er * 3.3, er * 6.6, er * 6.6);

            ctx.strokeStyle = 'rgba(190,220,255,0.22)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(ex, ey, er * 1.32, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(190,220,255,0.10)';
            ctx.beginPath();
            ctx.arc(ex, ey, er * 1.82, 0, Math.PI * 2);
            ctx.stroke();

            const starPath = (cx, cy, s) => {
                ctx.beginPath();
                ctx.moveTo(cx, cy - s);
                ctx.quadraticCurveTo(cx + s * 0.115, cy - s * 0.115, cx + s, cy);
                ctx.quadraticCurveTo(cx + s * 0.115, cy + s * 0.115, cx, cy + s);
                ctx.quadraticCurveTo(cx - s * 0.115, cy + s * 0.115, cx - s, cy);
                ctx.quadraticCurveTo(cx - s * 0.115, cy - s * 0.115, cx, cy - s);
                ctx.closePath();
                ctx.fill();
            };

            const sg = ctx.createRadialGradient(ex, ey, 0, ex, ey, er);
            sg.addColorStop(0, 'rgba(255,255,255,0.96)');
            sg.addColorStop(0.42, 'rgba(186,230,253,0.86)');
            sg.addColorStop(1, 'rgba(129,140,248,0.5)');
            ctx.fillStyle = sg;
            ctx.shadowColor = 'rgba(125,211,252,0.9)';
            ctx.shadowBlur = er * 0.85;
            starPath(ex, ey, er);
            ctx.shadowBlur = 0;

            // 斜向小星芒
            ctx.save();
            ctx.translate(ex, ey);
            ctx.rotate(Math.PI / 4);
            ctx.fillStyle = 'rgba(186,230,253,0.5)';
            starPath(0, 0, er * 0.42);
            ctx.restore();

            // 底部薄雾
            ctx.globalCompositeOperation = 'source-over';
            const mist = ctx.createLinearGradient(0, h * 0.7, 0, h);
            mist.addColorStop(0, 'rgba(18,26,58,0)');
            mist.addColorStop(0.55, 'rgba(30,44,96,0.32)');
            mist.addColorStop(1, 'rgba(8,12,30,0.82)');
            ctx.fillStyle = mist;
            ctx.fillRect(0, h * 0.7, w, h * 0.3);

            ctx.restore();
        }

        /* ---------- 擦除星幕 ---------- */
        function eraseAt(x, y, r, alpha) {
            const rg = fctx.createRadialGradient(x, y, 0, x, y, r);
            rg.addColorStop(0, `rgba(0,0,0,${alpha})`);
            rg.addColorStop(0.55, `rgba(0,0,0,${alpha * 0.92})`);
            rg.addColorStop(1, 'rgba(0,0,0,0)');
            fctx.globalCompositeOperation = 'destination-out';
            fctx.fillStyle = rg;
            fctx.beginPath();
            fctx.arc(x, y, r, 0, Math.PI * 2);
            fctx.fill();
        }

        function eraseSegment(x0, y0, x1, y1) {
            const dx = x1 - x0;
            const dy = y1 - y0;
            const dist = Math.hypot(dx, dy);
            if (dist < 0.4) return;
            const step = Math.max(5, brush * 0.24);
            const n = Math.max(1, Math.ceil(dist / step));
            const nx = -dy / dist;
            const ny = dx / dist;
            for (let i = 1; i <= n; i++) {
                const t = i / n;
                const x = x0 + dx * t;
                const y = y0 + dy * t;
                const wave = Math.sin((totalErase + dist * t) * 0.045) * brush * 0.10;
                const radius = brush * (0.82 + 0.18 * Math.abs(Math.sin((totalErase + dist * t) * 0.02)));
                eraseAt(x + nx * wave, y + ny * wave, radius, 0.62);
                eraseAt(x, y, brush * 0.55, 0.5);
            }
        }

        /* ---------- 光轨 ---------- */
        function drawTrailSegment(x0, y0, x1, y1) {
            tctx.save();
            tctx.globalCompositeOperation = 'lighter';
            tctx.lineCap = 'round';
            tctx.lineJoin = 'round';
            const passes = [
                { w: 22, color: 'rgba(56,130,246,0.10)' },
                { w: 12, color: 'rgba(96,180,255,0.22)' },
                { w: 5, color: 'rgba(190,230,255,0.70)' },
                { w: 2, color: 'rgba(255,255,255,0.95)' }
            ];
            for (const p of passes) {
                tctx.lineWidth = p.w;
                tctx.strokeStyle = p.color;
                tctx.beginPath();
                tctx.moveTo(x0, y0);
                tctx.lineTo(x1, y1);
                tctx.stroke();
            }
            const tip = tctx.createRadialGradient(x1, y1, 0, x1, y1, 26);
            tip.addColorStop(0, 'rgba(210,240,255,0.5)');
            tip.addColorStop(0.4, 'rgba(99,179,255,0.2)');
            tip.addColorStop(1, 'rgba(99,102,241,0)');
            tctx.fillStyle = tip;
            tctx.beginPath();
            tctx.arc(x1, y1, 26, 0, Math.PI * 2);
            tctx.fill();
            tctx.restore();

            trailDirty = true;
            trailTicks = 0;
        }

        function spawnParticles(x, y, vx, vy, count) {
            for (let i = 0; i < count; i++) {
                particles.push({
                    x,
                    y,
                    vx: vx * 0.15 + rnd(-1.3, 1.3),
                    vy: vy * 0.15 + rnd(-1.3, 1.3) - 0.25,
                    life: 1,
                    decay: rnd(0.014, 0.03),
                    size: rnd(0.8, 2.3),
                    hue: Math.random() < 0.5 ? 202 : (Math.random() < 0.5 ? 190 : 255)
                });
            }
            if (particles.length > 260) particles.splice(0, particles.length - 260);
        }

        function loop(now) {
            if (phase === 'open') return;
            const dt = lastT ? Math.min(2.5, (now - lastT) / 16.67) : 1;
            lastT = now;

            // 光轨淡出
            if (trailDirty) {
                tctx.globalCompositeOperation = 'destination-out';
                tctx.fillStyle = 'rgba(0,0,0,0.06)';
                tctx.fillRect(0, 0, W, H);
                trailTicks++;
                if (trailTicks > 140) {
                    tctx.clearRect(0, 0, W, H);
                    trailDirty = false;
                }
            }

            // 星屑粒子
            if (particles.length) {
                tctx.globalCompositeOperation = 'lighter';
                for (let i = particles.length - 1; i >= 0; i--) {
                    const p = particles[i];
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    p.vy += 0.012 * dt;
                    p.vx *= 0.992;
                    p.vy *= 0.992;
                    p.life -= p.decay * dt;
                    if (p.life <= 0) {
                        particles.splice(i, 1);
                        continue;
                    }
                    tctx.fillStyle = `hsla(${p.hue}, 95%, ${70 + 22 * p.life}%, ${p.life * 0.9})`;
                    tctx.beginPath();
                    tctx.arc(p.x, p.y, p.size * p.life + 0.4, 0, Math.PI * 2);
                    tctx.fill();
                }
                trailDirty = true;
                trailTicks = 0;
            }

            rafId = requestAnimationFrame(loop);
        }

        /* ---------- 光标 ---------- */
        function moveCursor(x, y) {
            if (cursor) cursor.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        }

        /* ---------- 星痕计数 ---------- */
        function updateMarks() {
            marks.forEach((m, i) => {
                m.dataset.state = i < slashes ? 'used' : (i === slashes ? 'held' : 'pending');
            });
        }

        function pulseFlash(x, y) {
            if (!flash) return;
            flash.style.setProperty('--fx', `${x}px`);
            flash.style.setProperty('--fy', `${y}px`);
            flash.classList.remove('is-on');
            void flash.offsetWidth;
            flash.classList.add('is-on');
        }

        function registerSlash(x, y) {
            if (phase !== 'veil' || slashes >= MAX_SLASHES) return;
            slashes++;
            updateMarks();
            pulseFlash(x, y);

            if (hint) {
                if (slashes === 1) hint.innerHTML = '星幕裂开了一道缝……<b>继续划开</b>';
                else if (slashes === 2) hint.innerHTML = '还差最后一道光痕<b>——划开它</b>';
            }

            const fallbackHit = totalErase >= TOTAL_FALLBACK;
            if (slashes >= MAX_SLASHES || fallbackHit) {
                if (slashes < MAX_SLASHES) {
                    slashes = MAX_SLASHES;
                    updateMarks();
                }
                beginOpening(x, y);
            }
        }

        /* ---------- 开场完成 ---------- */
        function beginOpening(ox, oy) {
            if (phase !== 'veil') return;
            phase = 'opening';
            drawing = false;
            pointerId = null;
            veil.classList.remove('is-drawing');
            veil.classList.add('is-opening');

            const sx = Number.isFinite(ox) ? ox : W / 2;
            const sy = Number.isFinite(oy) ? oy : H / 2;
            const maxR = Math.hypot(Math.max(sx, W - sx), Math.max(sy, H - sy)) * 1.08;
            const soft = Math.min(W, H) * 0.16;
            const t0 = performance.now();
            const DUR = 950;

            function burst(now) {
                if (phase === 'open') return;
                const t = Math.max(0, Math.min(1, (now - t0) / DUR));
                const e = 1 - Math.pow(1 - t, 3);
                const r = e * (maxR + soft);

                // 用 CSS mask 在星幕上“撑开”一个柔和的圆洞，避免逐帧擦除产生色带
                if (stage) {
                    const mask = `radial-gradient(circle at ${sx.toFixed(1)}px ${sy.toFixed(1)}px, transparent ${Math.max(0, r - soft).toFixed(1)}px, rgba(0, 0, 0, 0.35) ${Math.max(0, r - soft * 0.5).toFixed(1)}px, #000 ${(r + 1).toFixed(1)}px)`;
                    stage.style.webkitMaskImage = mask;
                    stage.style.maskImage = mask;
                }

                // 冲击波光环 + 中心泛光
                tctx.save();
                tctx.globalCompositeOperation = 'lighter';
                const ringR = e * maxR * 0.9;
                tctx.strokeStyle = `rgba(186,230,253,${(1 - t) * 0.85})`;
                tctx.lineWidth = Math.max(1, (1 - t) * 12);
                tctx.shadowColor = 'rgba(125,211,252,0.9)';
                tctx.shadowBlur = 24;
                tctx.beginPath();
                tctx.arc(sx, sy, Math.max(1, ringR), 0, Math.PI * 2);
                tctx.stroke();
                tctx.shadowBlur = 0;

                const glowR = Math.max(1, e * maxR * 0.55);
                const glow = tctx.createRadialGradient(sx, sy, 0, sx, sy, glowR);
                glow.addColorStop(0, `rgba(190,232,255,${(1 - t) * 0.4})`);
                glow.addColorStop(1, 'rgba(99,102,241,0)');
                tctx.fillStyle = glow;
                tctx.beginPath();
                tctx.arc(sx, sy, glowR, 0, Math.PI * 2);
                tctx.fill();
                tctx.restore();

                if (t < 1) requestAnimationFrame(burst);
                else finishOpen();
            }

            // 兜底：即使动画帧被节流或异常，也能正常收尾
            setTimeout(finishOpen, DUR + 500);
            requestAnimationFrame(burst);
        }

        function finishOpen() {
            if (phase === 'open') return;
            phase = 'open';
            cancelAnimationFrame(rafId);
            veil.classList.add('is-gone');
            body.classList.remove('veil-locked');
            if (page) page.classList.add('is-revealed');
            window.dispatchEvent(new Event('xz:opened'));
            setTimeout(() => {
                veil.hidden = true;
            }, 1000);
        }

        function skipVeil(instant) {
            if (phase === 'open') return;
            if (instant) {
                phase = 'opening';
                cancelAnimationFrame(rafId);
                veil.classList.add('is-instant', 'is-skipping');
                finishOpen();
                return;
            }
            if (phase !== 'veil') return;
            phase = 'opening';
            cancelAnimationFrame(rafId);
            veil.classList.add('is-skipping');
            setTimeout(finishOpen, 420);
        }

        /* ---------- 指针交互 ---------- */
        function isSkipTarget(target) {
            return !!(target && target.closest && target.closest('.veil__skip'));
        }

        function onDown(e) {
            if (phase !== 'veil' || isSkipTarget(e.target)) return;
            if (e.pointerType === 'mouse' && e.button !== 0) return;

            drawing = true;
            pointerId = e.pointerId;
            lastX = e.clientX;
            lastY = e.clientY;
            strokeLen = 0;
            strokeCounted = false;

            veil.classList.add('is-drawing', 'is-on');
            if (cursor) cursor.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
            if (ghost) ghost.classList.add('is-hidden');

            spawnParticles(e.clientX, e.clientY, 0, 0, 6);
            trailDirty = true;
            trailTicks = 0;

            try {
                veil.setPointerCapture(e.pointerId);
            } catch (err) { /* ignore */ }
            e.preventDefault();
        }

        function onMove(e) {
            if (phase !== 'veil') return;

            veil.classList.add('is-on');
            moveCursor(e.clientX, e.clientY);

            if (!drawing || e.pointerId !== pointerId) return;
            const x = e.clientX;
            const y = e.clientY;
            const dx = x - lastX;
            const dy = y - lastY;
            const d = Math.hypot(dx, dy);
            if (d < 0.8) return;

            eraseSegment(lastX, lastY, x, y);
            drawTrailSegment(lastX, lastY, x, y);
            if (d > 6) spawnParticles(x, y, dx, dy, Math.min(2, Math.ceil(d / 26)));

            totalErase += d;
            strokeLen += d;
            lastX = x;
            lastY = y;

            if (!strokeCounted && strokeLen >= slashMin) {
                strokeCounted = true;
                registerSlash(x, y);
            } else if (strokeCounted && totalErase >= TOTAL_FALLBACK && slashes < MAX_SLASHES) {
                registerSlash(x, y);
            }
            e.preventDefault();
        }

        function onUp(e) {
            if (!drawing) return;
            if (e.pointerId !== undefined && e.pointerId !== pointerId) return;
            drawing = false;
            pointerId = null;
            veil.classList.remove('is-drawing');
        }

        function onLeave(e) {
            if (drawing) return;
            if (e.pointerType === 'mouse') veil.classList.remove('is-on');
        }

        veil.addEventListener('pointerdown', onDown);
        veil.addEventListener('pointermove', onMove);
        veil.addEventListener('pointerup', onUp);
        veil.addEventListener('pointercancel', onUp);
        veil.addEventListener('pointerleave', onLeave);

        if (skipBtn) {
            skipBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                skipVeil(false);
            });
        }

        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && phase === 'veil') skipVeil(false);
        });

        // 窗口变化时重绘星幕（仅在开场阶段）
        let resizeTimer = 0;
        window.addEventListener('resize', () => {
            if (phase !== 'veil') return;
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                if (phase === 'veil') {
                    paintFog();
                    updateMarks();
                }
            }, 180);
        });

        // 初始化
        paintFog();
        veil.classList.add('is-ready');
        updateMarks();

        // 触屏设备换成更贴切的提示文案
        if (hint && window.matchMedia('(hover: none)').matches) {
            hint.innerHTML = '用手指划过屏幕 · 划开<b>三道光痕</b>即可入场';
        }

        const hasHash = !!(location.hash && location.hash.length > 1);
        if (reducedMotion || hasHash) {
            skipVeil(true);
        } else {
            window.scrollTo(0, 0);
            rafId = requestAnimationFrame(loop);
        }
    }

    // 兜底：脚本或画布异常时直接展示主页
    function forceOpen() {
        if (veil) {
            veil.hidden = true;
            veil.classList.add('is-gone');
        }
        body.classList.remove('veil-locked');
        if (page) page.classList.add('is-revealed');
    }

    /* =====================================================
       启动
       ===================================================== */
    function boot() {
        initTyping();
        initNavSpy();
        initReveal();
        initCursorGlow();
        try {
            initVeil();
        } catch (err) {
            forceOpen();
        }
    }

    if (doc.readyState === 'loading') {
        doc.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();