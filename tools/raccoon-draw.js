function raccoonDrawing() {
    "use strict";

    const TAU = Math.PI * 2;

    const PAL = {
        fur: "#8b867a",
        furLight: "#bcb6a6",
        furPale: "#d6d0bf",
        furDark: "#615e53",
        furDeep: "#403f37",
        cream: "#f1e8d4",
        creamDim: "#d6ccb6",
        mask: "#26262a",
        maskEdge: "#37373f",
        ink: "#101012",
        nose: "#1a1b1d",
        paw: "#26251f",
        claw: "#7b7565",
        rim: "#fff7e7",
        shadow: "#161a1e"
    };

    const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
    const lerp = (a, b, t) => a + (b - a) * t;

    function mulberry32(a) {
        return function () {
            a |= 0;
            a = (a + 0x6d2b79f5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function rgbOf(c) {
        let s = c.replace("#", "");
        if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
        const n = parseInt(s, 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }

    function hexOf(a) {
        return "#" + a.map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join("");
    }

    function mix(a, b, t) {
        const A = rgbOf(a), B = rgbOf(b);
        return hexOf([lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)]);
    }

    function rgba(c, a) {
        const A = rgbOf(c);
        return "rgba(" + A[0] + "," + A[1] + "," + A[2] + "," + a + ")";
    }

    function shade(c, amt) {
        return amt < 0 ? mix(c, "#000000", -amt) : mix(c, "#ffffff", amt);
    }

    function symmetric(half) {
        return half.concat(half.slice(1, -1).reverse().map(p => [-p[0], p[1]]));
    }

    function trace(ctx, pts) {
        const n = pts.length;
        ctx.beginPath();
        ctx.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
        for (let i = 0; i < n; i++) {
            const p = pts[i], q = pts[(i + 1) % n];
            ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
        }
        ctx.closePath();
    }

    function contour(pts, per) {
        per = per || 5;
        const n = pts.length, out = [];
        let sx = (pts[n - 1][0] + pts[0][0]) / 2, sy = (pts[n - 1][1] + pts[0][1]) / 2;
        for (let i = 0; i < n; i++) {
            const p = pts[i], q = pts[(i + 1) % n];
            const ex = (p[0] + q[0]) / 2, ey = (p[1] + q[1]) / 2;
            for (let k = 0; k < per; k++) {
                const t = k / per, u = 1 - t;
                out.push([
                    u * u * sx + 2 * u * t * p[0] + t * t * ex,
                    u * u * sy + 2 * u * t * p[1] + t * t * ey
                ]);
            }
            sx = ex;
            sy = ey;
        }
        return out;
    }

    function bounds(poly) {
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        for (let i = 0; i < poly.length; i++) {
            const p = poly[i];
            if (p[0] < x0) x0 = p[0];
            if (p[0] > x1) x1 = p[0];
            if (p[1] < y0) y0 = p[1];
            if (p[1] > y1) y1 = p[1];
        }
        return {x0: x0, y0: y0, x1: x1, y1: y1, w: x1 - x0, h: y1 - y0};
    }

    function polyPath(ctx, poly, close) {
        ctx.beginPath();
        ctx.moveTo(poly[0][0], poly[0][1]);
        for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0], poly[i][1]);
        if (close) ctx.closePath();
    }

    function ellipsePts(cx, cy, rx, ry, ang, n) {
        n = n || 18;
        const out = [];
        for (let i = 0; i < n; i++) {
            const a = (i / n) * TAU;
            const x = Math.cos(a) * rx, y = Math.sin(a) * ry;
            out.push([cx + x * Math.cos(ang) - y * Math.sin(ang), cy + x * Math.sin(ang) + y * Math.cos(ang)]);
        }
        return out;
    }

    function tuft(ctx, x, y, nx, ny, len, w, col, a) {
        const tx = -ny, ty = nx;
        ctx.beginPath();
        ctx.moveTo(x + tx * w * 0.5, y + ty * w * 0.5);
        ctx.quadraticCurveTo(
            x + nx * len * 0.6 + tx * w * 0.42, y + ny * len * 0.6 + ty * w * 0.42,
            x + nx * len, y + ny * len
        );
        ctx.quadraticCurveTo(
            x + nx * len * 0.5, y + ny * len * 0.5,
            x - tx * w * 0.5, y - ty * w * 0.5
        );
        ctx.closePath();
        ctx.fillStyle = rgba(col, a);
        ctx.fill();
    }

    function fringe(ctx, poly, o) {
        const rnd = o.rnd;
        const n = poly.length;
        const step = Math.max(1, Math.round(n / (o.count || n)));
        const density = o.density == null ? 1 : o.density;
        for (let i = 0; i < n; i += step) {
            if (rnd() > density) continue;
            const p = poly[i], pa = poly[(i - 1 + n) % n], pb = poly[(i + 1) % n];
            let tx = pb[0] - pa[0], ty = pb[1] - pa[1];
            const tl = Math.hypot(tx, ty) || 1;
            tx /= tl;
            ty /= tl;
            let nx = ty, ny = -tx;
            if (ctx.isPointInPath(p[0] + nx * 0.4, p[1] + ny * 0.4)) {
                nx = -nx;
                ny = -ny;
            }
            const len = o.len * (0.5 + rnd() * 0.9);
            const w = o.w * (0.55 + rnd() * 0.8);
            const lean = (rnd() - 0.5) * (o.bend || 0.8);
            const col = mix(o.c1 || PAL.furDark, o.c2 || PAL.furLight, rnd());
            tuft(ctx, p[0] + tx * lean * len * 0.5, p[1] + ty * lean * len * 0.5,
                nx + tx * lean * 0.3, ny + ty * lean * 0.3, len, w, col,
                (o.a || 0.6) * (0.5 + rnd() * 0.5));
        }
    }

    function coatStrokes(ctx, o) {
        const rnd = o.rnd;
        for (let i = 0; i < o.count; i++) {
            const x = lerp(o.b.x0, o.b.x1, rnd());
            const y = lerp(o.b.y0, o.b.y1, rnd());
            const ang = o.ang + (rnd() - 0.5) * (o.spread == null ? 0.8 : o.spread);
            const len = o.len * (0.45 + rnd());
            const col = mix(o.c1 || PAL.furDeep, o.c2 || PAL.furPale, rnd());
            tuft(ctx, x, y, Math.cos(ang), Math.sin(ang), len, o.w * (1.1 + rnd() * 1.3), col,
                (o.a == null ? 0.16 : o.a) * (0.45 + rnd() * 0.55));
        }
    }

    function feather(ctx, poly, o) {
        const rnd = o.rnd;
        const n = poly.length;
        const step = Math.max(1, Math.round(n / (o.count || 60)));
        for (let i = 0; i < n; i += step) {
            const p = poly[i], pa = poly[(i - 1 + n) % n], pb = poly[(i + 1) % n];
            let tx = pb[0] - pa[0], ty = pb[1] - pa[1];
            const tl = Math.hypot(tx, ty) || 1;
            tx /= tl;
            ty /= tl;
            let nx = ty, ny = -tx;
            if (ctx.isPointInPath(p[0] + nx * 0.4, p[1] + ny * 0.4)) {
                nx = -nx;
                ny = -ny;
            }
            nx = -nx;
            ny = -ny;
            const len = o.len * (0.5 + rnd());
            const col = rnd() > 0.5 ? o.c1 : o.c2;
            tuft(ctx, p[0], p[1], nx, ny, len, o.w * (0.6 + rnd() * 0.7), col, o.a * (0.4 + rnd() * 0.6));
        }
    }

    function softPatch(ctx, x, y, rx, ry, col, a, hard) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(rx, ry);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, rgba(col, a));
        g.addColorStop(hard || 0.55, rgba(col, a * 0.6));
        g.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, 1, 0, TAU);
        ctx.fill();
        ctx.restore();
    }

    function marking(ctx, cx, cy, rx, ry, ang, col, a, rnd, featherAmt) {
        const pts = ellipsePts(cx, cy, rx, ry, ang, 20);
        trace(ctx, pts);
        ctx.fillStyle = rgba(col, a);
        ctx.fill();
        if (featherAmt !== 0) {
            const n = featherAmt == null ? 26 : featherAmt;
            for (let i = 0; i < n; i++) {
                const a2 = (i / n) * TAU + rnd() * 0.2;
                const x = cx + Math.cos(a2) * rx * Math.cos(ang) - Math.sin(a2) * ry * Math.sin(ang);
                const y = cy + Math.cos(a2) * rx * Math.sin(ang) + Math.sin(a2) * ry * Math.cos(ang);
                const nx = Math.cos(a2) * Math.cos(ang) - Math.sin(a2) * Math.sin(ang) * (rx / ry);
                const ny = Math.cos(a2) * Math.sin(ang) + Math.sin(a2) * Math.cos(ang) * (rx / ry);
                const l = Math.hypot(nx, ny) || 1;
                tuft(ctx, x, y, nx / l, ny / l, rx * (0.10 + rnd() * 0.16), rx * 0.10, col, a * (0.5 + rnd() * 0.4));
            }
        }
    }

    function furShape(ctx, pts, o) {
        const rnd = o.rnd || Math.random;
        const poly = contour(pts, 5);
        const b = bounds(poly);

        if (o.cast) {
            trace(ctx, pts);
            ctx.save();
            ctx.translate(o.cast[0], o.cast[1]);
            ctx.fillStyle = rgba(PAL.shadow, o.cast[2] == null ? 0.22 : o.cast[2]);
            ctx.fill();
            ctx.restore();
        }

        trace(ctx, pts);
        const g = ctx.createLinearGradient(b.x0, b.y0, b.x1, b.y1);
        for (let i = 0; i < o.stops.length; i++) g.addColorStop(o.stops[i][0], o.stops[i][1]);
        ctx.fillStyle = g;
        ctx.fill();

        trace(ctx, pts);
        ctx.save();
        ctx.clip();
        if (o.light) softPatch(ctx, o.light.x, o.light.y, o.light.rx, o.light.ry, o.light.col || PAL.rim, o.light.a);
        if (o.dark) softPatch(ctx, o.dark.x, o.dark.y, o.dark.rx, o.dark.ry, o.dark.col || PAL.shadow, o.dark.a);
        if (o.coat) coatStrokes(ctx, Object.assign({b: b, rnd: rnd}, o.coat));
        ctx.restore();

        if (o.fringe !== false) {
            trace(ctx, pts);
            fringe(ctx, poly, Object.assign({rnd: rnd}, o.fringe || {}));
        }

        if (o.rim !== false) {
            trace(ctx, pts);
            ctx.save();
            ctx.clip();
            const rg = ctx.createLinearGradient(b.x0 - b.w * 0.15, b.y0 - b.h * 0.1, b.x1, b.y1);
            rg.addColorStop(0, rgba(PAL.rim, o.rimA == null ? 0.34 : o.rimA));
            rg.addColorStop(0.28, rgba(PAL.rim, 0.04));
            rg.addColorStop(0.62, "rgba(0,0,0,0)");
            rg.addColorStop(1, "rgba(0,0,0,0.26)");
            ctx.lineWidth = o.rimW == null ? 2.2 : o.rimW;
            ctx.strokeStyle = rg;
            ctx.stroke();
            ctx.restore();
        }
        return b;
    }

    function groundShadow(ctx, rx) {
        ctx.save();
        ctx.scale(1, 0.2);
        const g = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
        g.addColorStop(0, rgba(PAL.shadow, 0.32));
        g.addColorStop(0.45, rgba(PAL.shadow, 0.14));
        g.addColorStop(1, rgba(PAL.shadow, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, TAU);
        ctx.fill();
        ctx.restore();
    }

    function tailGeometry(phase, sleep) {
        const L = sleep ? 36 : 40;
        const n = 36;
        let x = sleep ? 10 : 11, y = sleep ? -24 : -36;
        let a = sleep ? 0.10 : -0.05;
        const aEnd = sleep ? -0.62 : 0.95;
        const pts = [], rad = [];
        for (let i = 0; i <= n; i++) {
            const t = i / n;
            const ang = a + (aEnd - a) * t +
                Math.sin(phase + t * 1.1) * (sleep ? 0.04 : 0.12) * Math.sin(Math.PI * t);
            pts.push([x, y]);
            rad.push((5.2 + 7.2 * Math.pow(Math.sin(Math.PI * (0.10 + 0.82 * t)), 0.75)) *
                (1 - 0.52 * Math.pow(t, 4)));
            x += Math.cos(ang) * (L / n);
            y -= Math.sin(ang) * (L / n);
        }
        return {pts: pts, rad: rad, n: n};
    }

    function tailSides(geo) {
        const L = [], R = [];
        for (let i = 0; i <= geo.n; i++) {
            const p = geo.pts[i];
            const q = geo.pts[Math.min(geo.n, i + 1)];
            const o = geo.pts[Math.max(0, i - 1)];
            let tx = q[0] - o[0], ty = q[1] - o[1];
            const tl = Math.hypot(tx, ty) || 1;
            tx /= tl;
            ty /= tl;
            const nx = ty, ny = -tx;
            const r = geo.rad[i];
            L.push([p[0] + nx * r, p[1] + ny * r]);
            R.push([p[0] - nx * r, p[1] - ny * r]);
        }
        return {L: L, R: R};
    }

    function tail(ctx, phase, sleep, rnd) {
        const geo = tailGeometry(phase, sleep);
        const sd = tailSides(geo);
        const outline = sd.L.concat(sd.R.slice().reverse());
        const b = bounds(outline);

        polyPath(ctx, outline, true);
        const g = ctx.createLinearGradient(b.x0, b.y0, b.x1, b.y1);
        g.addColorStop(0, PAL.furPale);
        g.addColorStop(0.35, PAL.furLight);
        g.addColorStop(0.75, PAL.fur);
        g.addColorStop(1, PAL.furDark);
        ctx.fillStyle = g;
        ctx.fill();

        polyPath(ctx, outline, true);
        ctx.save();
        ctx.clip();

        const bands = [[0.10, 0.215], [0.295, 0.41], [0.49, 0.605], [0.685, 0.80], [0.865, 1.1]];
        for (let k = 0; k < bands.length; k++) {
            const i0 = Math.max(0, Math.round(bands[k][0] * geo.n));
            const i1 = Math.min(geo.n, Math.round(bands[k][1] * geo.n));
            if (i1 <= i0) continue;
            const bandPoly = sd.L.slice(i0, i1 + 1).concat(sd.R.slice(i0, i1 + 1).reverse());
            polyPath(ctx, bandPoly, true);
            const c1 = geo.pts[i0], c2 = geo.pts[i1];
            const bg = ctx.createLinearGradient(c1[0], c1[1], c2[0], c2[1]);
            bg.addColorStop(0, rgba(PAL.mask, 0));
            bg.addColorStop(0.22, rgba(PAL.maskEdge, 0.92));
            bg.addColorStop(0.78, rgba(PAL.maskEdge, 0.92));
            bg.addColorStop(1, rgba(PAL.mask, 0));
            ctx.fillStyle = bg;
            ctx.fill();
        }

        let sxv = 0, syv = 0;
        for (let i = 0; i <= geo.n; i++) {
            const p = geo.pts[i], q = geo.pts[Math.min(geo.n, i + 1)], o = geo.pts[Math.max(0, i - 1)];
            let tx = q[0] - o[0], ty = q[1] - o[1];
            const tl = Math.hypot(tx, ty) || 1;
            sxv += ty / tl;
            syv += -tx / tl;
        }
        const nl = Math.hypot(sxv, syv) || 1;
        const nx = sxv / nl, ny = syv / nl;
        const mid = geo.pts[Math.floor(geo.n * 0.5)];
        const sg = ctx.createLinearGradient(mid[0] + nx * 9, mid[1] + ny * 9, mid[0] - nx * 9, mid[1] - ny * 9);
        sg.addColorStop(0, "rgba(255,248,236,0.20)");
        sg.addColorStop(0.4, "rgba(255,248,236,0)");
        sg.addColorStop(1, "rgba(0,0,0,0.30)");
        polyPath(ctx, outline, true);
        ctx.fillStyle = sg;
        ctx.fill();

        for (let i = 0; i < 240; i++) {
            const idx = Math.min(geo.n, Math.floor(rnd() * geo.n));
            const p = geo.pts[idx];
            const r = geo.rad[idx] * (rnd() * 1.9 - 0.95) * 0.85;
            const q = geo.pts[Math.min(geo.n, idx + 1)], o2 = geo.pts[Math.max(0, idx - 1)];
            let tx = q[0] - o2[0], ty = q[1] - o2[1];
            const tl = Math.hypot(tx, ty) || 1;
            tx /= tl;
            ty /= tl;
            const x = p[0] + ty * r, y = p[1] - tx * r;
            const len = 2.6 * (0.4 + rnd());
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.quadraticCurveTo(x + tx * len * 0.5, y + ty * len * 0.5, x + tx * len, y + ty * len);
            ctx.lineWidth = 0.55 * (0.5 + rnd());
            ctx.strokeStyle = rgba(rnd() > 0.5 ? PAL.furPale : PAL.furDeep, 0.07 + rnd() * 0.13);
            ctx.stroke();
        }
        ctx.restore();

        polyPath(ctx, outline, true);
        fringe(ctx, contour(outline, 1), {
            rnd: rnd, count: 170, len: 2.2, w: 1.0, a: 0.5,
            c1: PAL.furDark, c2: PAL.furLight, bend: 0.7
        });

        polyPath(ctx, outline, true);
        ctx.save();
        ctx.clip();
        const rg = ctx.createLinearGradient(b.x0, b.y0, b.x1, b.y1);
        rg.addColorStop(0, rgba(PAL.rim, 0.30));
        rg.addColorStop(0.4, "rgba(0,0,0,0)");
        rg.addColorStop(1, "rgba(0,0,0,0.20)");
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = rg;
        ctx.stroke();
        ctx.restore();

        return b;
    }

    const BODY_PTS = [
        [-9.6, -12.0], [-15.2, -16.0], [-19.2, -22.0], [-20.8, -29.5],
        [-20.2, -37.0], [-18.2, -44.5], [-15.2, -51.0], [-11.4, -56.4],
        [-7.8, -59.6],
        [6.8, -59.6], [10.6, -56.6], [14.2, -51.4], [17.0, -45.0],
        [18.6, -37.6], [19.6, -29.6], [18.4, -22.6], [14.4, -16.6],
        [9.6, -12.0], [4.4, -9.4], [-1.4, -9.0], [-6.2, -10.2]
    ];

    function body(ctx, squash, bob, rnd) {
        const pts = BODY_PTS.map(p => [p[0], p[1] * squash + bob]);
        furShape(ctx, pts, {
            rnd: rnd,
            stops: [[0, PAL.furLight], [0.26, PAL.fur], [0.66, PAL.furDark], [1, shade(PAL.furDark, -0.34)]],
            light: {x: -8, y: (-42 * squash + bob), rx: 17, ry: 21, a: 0.16},
            dark: {x: 15, y: (-20 * squash + bob), rx: 17, ry: 22, a: 0.24},
            coat: {
                count: 300,
                ang: Math.PI * 0.52,
                spread: 0.5,
                len: 3.0,
                w: 0.8,
                a: 0.10,
                c1: PAL.furDeep,
                c2: PAL.furPale
            },
            fringe: {count: 170, len: 1.4, w: 0.95, a: 0.42, c1: PAL.furDark, c2: PAL.furLight, bend: 0.9},
            rimA: 0.34, rimW: 2.4
        });
        softPatch(ctx, 0, -53 * squash + bob, 15, 8, PAL.shadow, 0.20);
        softPatch(ctx, 0, -6 * squash + bob, 16, 9, PAL.shadow, 0.24);
    }

    function chest(ctx, squash, bob, rnd) {
        const y = -28 * squash + bob;
        softPatch(ctx, 0, y, 13, 18 * squash, PAL.cream, 0.30, 0.34);
        softPatch(ctx, 0, y + 5, 8.5, 11 * squash, PAL.cream, 0.24, 0.34);
        ctx.save();
        for (let i = 0; i < 130; i++) {
            const a = rnd() * TAU, rr = Math.sqrt(rnd());
            const x = Math.cos(a) * rr * 10;
            const yy = y + Math.sin(a) * rr * 15 * squash;
            const len = 2.2 * (0.4 + rnd());
            tuft(ctx, x, yy, 0.06 * (rnd() - 0.5), 1, len, 1.0 + rnd() * 1.1,
                rnd() > 0.45 ? PAL.cream : PAL.creamDim, 0.10 + rnd() * 0.13);
        }
        ctx.restore();
    }

    function hindLeg(ctx, side, step, rnd) {
        const fx = side * 10.6 + step * 5.0;
        const footY = -3.4 - Math.max(0, step) * 1.9;
        const pts = [
            [side * 2.6, -22.0], [side * 9.0, -21.0], [side * 13.4, -15.0],
            [side * 14.0, -8.0], [side * 12.8, footY - 0.8], [side * 8.4, footY - 1.4],
            [side * 4.6, -11.0], [side * 2.4, -16.0]
        ];
        furShape(ctx, pts, {
            rnd: rnd,
            stops: [[0, PAL.fur], [0.55, PAL.furDark], [1, shade(PAL.furDark, -0.32)]],
            cast: [1.6, -1.2, 0.18],
            coat: {count: 70, ang: Math.PI * 0.55, len: 2.0, w: 0.65, a: 0.09},
            fringe: {count: 30, len: 0.9, w: 0.65, a: 0.32, c1: PAL.furDark, c2: PAL.furLight},
            rimA: 0.26, rimW: 1.8
        });

        ctx.save();
        ctx.translate(fx, footY);
        ctx.beginPath();
        ctx.moveTo(-7.6, -1.6);
        ctx.quadraticCurveTo(-7.4, 3.0, 0, 3.2);
        ctx.quadraticCurveTo(7.4, 3.0, 7.6, -1.6);
        ctx.quadraticCurveTo(4.0, -4.4, 0, -4.4);
        ctx.quadraticCurveTo(-4.0, -4.4, -7.6, -1.6);
        ctx.closePath();
        const fg = ctx.createLinearGradient(0, -4.5, 0, 3.5);
        fg.addColorStop(0, shade(PAL.paw, 0.28));
        fg.addColorStop(0.55, PAL.paw);
        fg.addColorStop(1, shade(PAL.paw, -0.28));
        ctx.fillStyle = fg;
        ctx.fill();
        for (let i = -1.5; i <= 1.5; i++) {
            const tx = i * 3.0;
            ctx.beginPath();
            ctx.ellipse(tx, 2.0, 1.5, 1.15, 0, 0, TAU);
            ctx.fillStyle = rgba(shade(PAL.paw, -0.2), 0.85);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(tx * 1.02, 3.0);
            ctx.lineTo(tx * 1.05, 4.4);
            ctx.lineWidth = 0.55;
            ctx.strokeStyle = rgba(PAL.claw, 0.65);
            ctx.stroke();
        }
        ctx.restore();
    }

    function frontLeg(ctx, side, lift, rnd) {
        const shx = side * 10.5, shy = -50.0;
        const ang = -lift * 1.15 * side;
        const rot = (x, y) => {
            const dx = x - shx, dy = y - shy;
            const c = Math.cos(ang), s = Math.sin(ang);
            return [shx + dx * c - dy * s, shy + dx * s + dy * c];
        };
        const raw = [
            [side * 9.0, -54.0], [side * 15.4, -52.4], [side * 20.4, -45.6],
            [side * 22.0, -37.0], [side * 21.0, -30.2], [side * 18.0, -27.0],
            [side * 15.4, -31.0], [side * 15.6, -38.0], [side * 13.4, -45.0],
            [side * 8.6, -48.0]
        ];
        const pts = raw.map(p => rot(p[0], p[1]));
        furShape(ctx, pts, {
            rnd: rnd,
            stops: [[0, PAL.furLight], [0.42, PAL.fur], [1, PAL.furDark]],
            cast: [-3.4 * side, 1.6, 0.28],
            coat: {count: 80, ang: Math.PI * 0.55, len: 1.8, w: 0.55, a: 0.09},
            fringe: {count: 34, len: 0.9, w: 0.6, a: 0.30, c1: PAL.furDark, c2: PAL.furLight},
            rimA: 0.38, rimW: 2.0
        });

        const paw = rot(side * 19.4, -24.6);
        ctx.save();
        ctx.translate(paw[0], paw[1]);
        ctx.rotate(ang * 0.55);
        ctx.beginPath();
        ctx.ellipse(0, 0, 3.4, 3.7, 0, 0, TAU);
        const pg = ctx.createRadialGradient(-1.2, -1.5, 0.2, 0, 0, 4.2);
        pg.addColorStop(0, shade(PAL.paw, 0.34));
        pg.addColorStop(1, shade(PAL.paw, -0.24));
        ctx.fillStyle = pg;
        ctx.fill();
        ctx.strokeStyle = rgba(PAL.claw, 0.55);
        ctx.lineWidth = 0.45;
        for (let i = -1; i <= 1; i++) {
            ctx.beginPath();
            ctx.moveTo(i * 1.6, 2.0);
            ctx.lineTo(i * 1.8, 3.2);
            ctx.stroke();
        }
        ctx.restore();
    }


    function groomArm(ctx, side, t, rnd) {
        const wig = Math.sin(t * 7) * 1.0;
        const pts = [
            [side * 11.2, -52.0], [side * 7.4, -52.8], [side * 4.8, -55.6 + wig * 0.3],
            [side * 4.0, -58.6 + wig * 0.3], [side * 6.0, -60.2 + wig * 0.3], [side * 9.2, -59.2],
            [side * 11.8, -56.0], [side * 13.0, -53.4]
        ];
        furShape(ctx, pts, {
            rnd: rnd,
            stops: [[0, PAL.furLight], [0.45, PAL.fur], [1, PAL.furDark]],
            cast: [-2.2 * side, 1.2, 0.22],
            coat: {count: 50, ang: Math.PI * 0.55, len: 1.6, w: 0.55, a: 0.09},
            fringe: {count: 24, len: 0.85, w: 0.6, a: 0.28, c1: PAL.furDark, c2: PAL.furLight},
            rimA: 0.34, rimW: 1.8
        });
        ctx.save();
        ctx.translate(side * 4.6, -59.6 + wig * 0.4);
        ctx.rotate(side * 0.35);
        ctx.beginPath();
        ctx.ellipse(0, 0, 3.2, 3.5, 0, 0, TAU);
        const pg = ctx.createRadialGradient(-1.1, -1.3, 0.2, 0, 0, 4.0);
        pg.addColorStop(0, shade(PAL.paw, 0.34));
        pg.addColorStop(1, shade(PAL.paw, -0.24));
        ctx.fillStyle = pg;
        ctx.fill();
        ctx.strokeStyle = rgba(PAL.claw, 0.5);
        ctx.lineWidth = 0.45;
        for (let i = -1; i <= 1; i++) {
            ctx.beginPath();
            ctx.moveTo(i * 1.5, 1.9);
            ctx.lineTo(i * 1.7, 3.0);
            ctx.stroke();
        }
        ctx.restore();
    }

    const HEAD_PTS = [
        [0.00, -0.96], [0.34, -0.90], [0.62, -0.74], [0.82, -0.50],
        [0.94, -0.20], [0.97, 0.08], [0.86, 0.36], [0.64, 0.56],
        [0.34, 0.68], [0.00, 0.72],
        [-0.34, 0.68], [-0.64, 0.56], [-0.86, 0.36], [-0.97, 0.08],
        [-0.94, -0.20], [-0.82, -0.50], [-0.62, -0.74], [-0.34, -0.90]
    ];

    const MASK_HALF = [
        [0.00, -0.47], [0.30, -0.50], [0.60, -0.44], [0.86, -0.26],
        [1.02, 0.02], [1.00, 0.30], [0.84, 0.50], [0.52, 0.52],
        [0.22, 0.36], [0.00, 0.28]
    ];

    const MUZZLE_PTS = [
        [0.00, 0.06], [0.18, 0.08], [0.31, 0.17], [0.34, 0.34],
        [0.26, 0.51], [0.14, 0.61], [0.00, 0.64],
        [-0.14, 0.61], [-0.26, 0.51], [-0.34, 0.34], [-0.31, 0.17], [-0.18, 0.08]
    ];

    function ear(ctx, x, y, r, side, rnd) {
        const pts = [];
        for (let i = 0; i < 14; i++) {
            const a = (i / 14) * TAU;
            pts.push([x + Math.cos(a) * r * 0.27, y + Math.sin(a) * r * 0.30]);
        }
        furShape(ctx, pts, {
            rnd: rnd,
            stops: [[0, PAL.furLight], [0.30, PAL.fur], [0.72, PAL.furDark], [1, PAL.furDeep]],
            cast: [side * 0.8, 0.8, 0.14],
            fringe: {count: 24, len: 0.9, w: 0.6, a: 0.40, c1: PAL.furDark, c2: PAL.furLight, bend: 0.35},
            rimA: 0.50, rimW: 1.5
        });
        ctx.save();
        trace(ctx, pts);
        ctx.clip();
        const g = ctx.createRadialGradient(x - side * r * 0.02, y + r * 0.12, 0, x, y + r * 0.02, r * 0.34);
        g.addColorStop(0, rgba(PAL.furPale, 1));
        g.addColorStop(0.55, rgba(PAL.creamDim, 0.95));
        g.addColorStop(1, rgba(PAL.furDeep, 0.75));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(x, y + r * 0.02, r * 0.21, r * 0.23, 0, 0, TAU);
        ctx.fill();
        for (let i = 0; i < 12; i++) {
            const a = Math.PI * (0.15 + rnd() * 0.7);
            tuft(ctx, x + Math.cos(a) * r * 0.19, y + r * 0.02 + Math.sin(a) * r * 0.2,
                Math.cos(a) * 0.6, Math.sin(a) * 0.6, r * 0.07, 0.5, PAL.cream, 0.5);
        }
        softPatch(ctx, x, y + r * 0.24, r * 0.24, r * 0.10, PAL.furDeep, 0.30);
        ctx.restore();
    }

    function eye(ctx, ex, ey, r, look, blink, sleep, side, rnd) {
        const w = r * 0.170, h = r * 0.118;
        const tilt = -side * 0.10;

        marking(ctx, ex, ey + h * 0.05, w * 1.32, h * 1.32, 0, PAL.furPale, 0.10, rnd, 6);

        if (sleep || blink) {
            ctx.beginPath();
            ctx.moveTo(ex - w, ey + h * 0.10);
            ctx.quadraticCurveTo(ex, ey + h * 0.75, ex + w, ey + h * 0.10);
            ctx.lineWidth = r * 0.042;
            ctx.strokeStyle = rgba(PAL.ink, 0.80);
            ctx.lineCap = "round";
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(ex - w * 0.8, ey - h * 0.02);
            ctx.quadraticCurveTo(ex, ey + h * 0.40, ex + w * 0.8, ey - h * 0.02);
            ctx.lineWidth = r * 0.024;
            ctx.strokeStyle = rgba(PAL.cream, 0.26);
            ctx.stroke();
            return;
        }

        ctx.save();
        ctx.beginPath();
        ctx.ellipse(ex, ey, w, h, tilt, 0, TAU);
        const bg = ctx.createRadialGradient(ex - w * 0.15, ey - h * 0.30, r * 0.005, ex, ey, w * 1.15);
        bg.addColorStop(0, "#46321c");
        bg.addColorStop(0.26, "#1d1710");
        bg.addColorStop(0.62, "#100d0a");
        bg.addColorStop(1, "#080706");
        ctx.fillStyle = bg;
        ctx.fill();
        ctx.clip();

        const px = ex + look * r * 0.045, py = ey - r * 0.014;
        ctx.beginPath();
        ctx.arc(px, py, r * 0.062, 0, TAU);
        ctx.fillStyle = "#0a0908";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px, py, r * 0.070, 0, TAU);
        ctx.lineWidth = r * 0.014;
        ctx.strokeStyle = "rgba(160,120,70,0.30)";
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(ex, ey - h * 0.16, w * 1.06, h * 1.02, tilt, Math.PI * 1.06, Math.PI * 1.94);
        ctx.lineWidth = r * 0.026;
        ctx.strokeStyle = rgba(PAL.ink, 0.38);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = "rgba(255,255,255,0.96)";
        ctx.beginPath();
        ctx.arc(px - r * 0.032, py - r * 0.042, r * 0.042, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.40)";
        ctx.beginPath();
        ctx.arc(px + r * 0.042, py + r * 0.030, r * 0.014, 0, TAU);
        ctx.fill();
    }

    function head(ctx, hx, hy, r, look, blink, sleep, rnd, rot) {
        ctx.save();
        if (rot) {
            ctx.translate(hx, hy);
            ctx.rotate(rot);
            ctx.translate(-hx, -hy);
        }

        ear(ctx, hx - r * 0.66, hy - r * 0.80, r, -1, rnd);
        ear(ctx, hx + r * 0.66, hy - r * 0.80, r, 1, rnd);

        const pts = HEAD_PTS.map(p => [hx + p[0] * r, hy + p[1] * r]);
        furShape(ctx, pts, {
            rnd: rnd,
            stops: [[0, PAL.furLight], [0.34, PAL.fur], [0.78, PAL.furDark], [1, shade(PAL.furDark, -0.26)]],
            light: {x: hx - r * 0.4, y: hy - r * 0.55, rx: r * 0.85, ry: r * 0.7, a: 0.18},
            dark: {x: hx + r * 0.6, y: hy + r * 0.35, rx: r * 0.9, ry: r * 0.8, a: 0.18},
            coat: {
                count: 160,
                ang: Math.PI * 0.5,
                spread: 1.5,
                len: 1.8,
                w: 0.5,
                a: 0.10,
                c1: PAL.furDeep,
                c2: PAL.furPale
            },
            fringe: {count: 92, len: 1.0, w: 0.7, a: 0.42, c1: PAL.furDark, c2: PAL.furLight, bend: 0.6},
            rimA: 0.34, rimW: 2.0
        });

        trace(ctx, pts);
        ctx.save();
        ctx.clip();

        const maskPts = symmetric(MASK_HALF).map(p => [hx + p[0] * r, hy + p[1] * r]);
        trace(ctx, maskPts);
        const mg = ctx.createLinearGradient(hx - r, hy - r * 0.3, hx + r * 0.5, hy + r * 0.3);
        mg.addColorStop(0, PAL.maskEdge);
        mg.addColorStop(0.5, PAL.mask);
        mg.addColorStop(1, shade(PAL.mask, -0.14));
        ctx.fillStyle = mg;
        ctx.fill();
        feather(ctx, contour(maskPts, 3), {
            rnd: rnd, count: 150, len: 2.0, w: 0.8, a: 0.40, c1: PAL.furLight, c2: PAL.mask
        });

        const bridgeHalf = [
            [0.00, -0.62], [0.035, -0.50], [0.055, -0.14], [0.085, 0.14], [0.07, 0.26], [0.00, 0.30]
        ];
        const bridgePts = symmetric(bridgeHalf).map(p => [hx + p[0] * r, hy + p[1] * r]);
        trace(ctx, bridgePts);
        const brg = ctx.createLinearGradient(hx, hy - r * 0.5, hx, hy + r * 0.3);
        brg.addColorStop(0, rgba(PAL.furPale, 0.55));
        brg.addColorStop(0.3, rgba(PAL.furPale, 0.9));
        brg.addColorStop(1, rgba(PAL.creamDim, 0.95));
        ctx.fillStyle = brg;
        ctx.fill();
        feather(ctx, contour(bridgePts, 3), {
            rnd: rnd, count: 40, len: 1.1, w: 0.55, a: 0.3, c1: PAL.furPale, c2: PAL.mask
        });

        for (let s = -1; s <= 1; s += 2) {
            marking(ctx, hx + s * r * 0.41, hy - r * 0.52, r * 0.17, r * 0.042,
                -s * 0.15, PAL.cream, 0.7, rnd, 22);
            marking(ctx, hx + s * r * 0.48, hy - r * 0.49, r * 0.10, r * 0.028,
                -s * 0.14, PAL.cream, 0.38, rnd, 12);
        }

        const mPts = MUZZLE_PTS.map(p => [hx + p[0] * r, hy + p[1] * r]);
        trace(ctx, mPts);
        const mcg = ctx.createLinearGradient(hx - r * 0.25, hy, hx + r * 0.28, hy + r * 0.72);
        mcg.addColorStop(0, PAL.cream);
        mcg.addColorStop(0.55, shade(PAL.cream, 0.02));
        mcg.addColorStop(1, PAL.creamDim);
        ctx.fillStyle = mcg;
        ctx.fill();
        feather(ctx, contour(mPts, 3), {
            rnd: rnd, count: 54, len: 1.2, w: 0.55, a: 0.28, c1: PAL.cream, c2: PAL.furLight
        });

        softPatch(ctx, hx - r * 0.88, hy + r * 0.22, r * 0.28, r * 0.34, PAL.furLight, 0.26);
        softPatch(ctx, hx + r * 0.88, hy + r * 0.22, r * 0.28, r * 0.34, PAL.furLight, 0.26);

        ctx.restore();

        eye(ctx, hx - r * 0.345, hy - r * 0.15, r, look, blink, sleep, -1, rnd);
        eye(ctx, hx + r * 0.345, hy - r * 0.15, r, look, blink, sleep, 1, rnd);

        const nx = hx, ny = hy + r * 0.34;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(nx - r * 0.112, ny - r * 0.018);
        ctx.quadraticCurveTo(nx - r * 0.095, ny + r * 0.115, nx, ny + r * 0.11);
        ctx.quadraticCurveTo(nx + r * 0.095, ny + r * 0.115, nx + r * 0.112, ny - r * 0.018);
        ctx.quadraticCurveTo(nx, ny - r * 0.078, nx - r * 0.112, ny - r * 0.018);
        ctx.closePath();
        const ng = ctx.createRadialGradient(nx - r * 0.028, ny - r * 0.034, r * 0.004, nx, ny, r * 0.13);
        ng.addColorStop(0, "#4a4a48");
        ng.addColorStop(0.35, PAL.nose);
        ng.addColorStop(1, "#0b0b0d");
        ctx.fillStyle = ng;
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = "rgba(0,0,0,0.55)";
        ctx.beginPath();
        ctx.ellipse(nx - r * 0.045, ny + r * 0.030, r * 0.017, r * 0.012, -0.3, 0, TAU);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(nx + r * 0.045, ny + r * 0.030, r * 0.017, r * 0.012, 0.3, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.50)";
        ctx.beginPath();
        ctx.ellipse(nx - r * 0.028, ny - r * 0.020, r * 0.026, r * 0.012, -0.5, 0, TAU);
        ctx.fill();

        if (!sleep) {
            ctx.beginPath();
            ctx.moveTo(nx - r * 0.105, ny + r * 0.105);
            ctx.quadraticCurveTo(nx, ny + r * 0.225, nx + r * 0.105, ny + r * 0.105);
            ctx.lineWidth = r * 0.032;
            ctx.strokeStyle = rgba(PAL.ink, 0.55);
            ctx.lineCap = "round";
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(nx - r * 0.085, ny + r * 0.115);
            ctx.quadraticCurveTo(nx, ny + r * 0.205, nx + r * 0.085, ny + r * 0.115);
            ctx.lineWidth = r * 0.016;
            ctx.strokeStyle = rgba(PAL.furDeep, 0.35);
            ctx.stroke();
        }

        ctx.strokeStyle = "rgba(255,255,255,0.34)";
        ctx.lineWidth = 0.6;
        for (let s = -1; s <= 1; s += 2) {
            for (let k = 0; k < 4; k++) {
                const y0 = hy + r * (0.24 + k * 0.05);
                const x0 = hx + s * r * 0.30;
                ctx.beginPath();
                ctx.moveTo(x0, y0);
                ctx.quadraticCurveTo(
                    x0 + s * r * 0.42, y0 - r * 0.03 + k * r * 0.02,
                    x0 + s * r * (0.72 + k * 0.07), y0 + r * (0.01 + k * 0.06)
                );
                ctx.stroke();
            }
        }

        for (let s = -1; s <= 1; s += 2) {
            for (let i = 0; i < 24; i++) {
                const t = i / 24;
                const y = hy + r * (-0.04 + t * 0.52);
                const x = hx + s * r * (0.74 + Math.sin(t * Math.PI) * 0.13);
                const len = r * (0.07 + rnd() * 0.10);
                tuft(ctx, x, y, s * 0.94, 0.34 + t * 0.42, len, 0.7,
                    mix(PAL.creamDim, PAL.furPale, rnd()), 0.28 + rnd() * 0.26);
            }
        }

        ctx.restore();
    }

    function drawBarRaccoon(ctx, cx, cy, s, st) {
        st = st || {};
        const rnd = mulberry32(9001);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(s, s);
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        head(ctx, 0, 0, 20.5, st.look || 0, !!st.blink, false, rnd, st.rot || 0);
        ctx.restore();
    }

    function drawRaccoon(ctx, x, groundY, s, st) {
        st = st || {};
        const t = st.t || 0;
        const pose = st.pose || "idle";
        const sleep = pose === "sleep";
        const rnd = mulberry32(424242);

        let bob = Math.sin(t * 0.95) * 0.9;
        let headDY = Math.sin(t * 0.95) * 0.6;
        let headDX = 0;
        let headRot = 0;
        let look = Math.sin(t * 0.475) * 0.8;
        let stepL = 0, stepR = 0;
        let squash = 1;
        let tilt = 0;
        let liftL = 0, liftR = 0;
        let dx = 0;
        let tailPhase = t * 1.9;

        if (pose === "walk") {
            const ph = t * 9;
            stepL = Math.sin(ph);
            stepR = -Math.sin(ph);
            bob = -Math.abs(Math.sin(ph * 2)) * 1.9;
            headDY = Math.sin(ph * 2) * 0.9;
            look = Math.sin(ph * 0.5) * 0.6;
            tailPhase = ph;
            tilt = Math.sin(ph) * 0.012;
        } else if (pose === "sleep") {
            squash = 0.82;
            bob = 1.6 + Math.sin(t * 1.4) * 0.8;
            headDY = 6.2;
            headDX = 1.2;
            headRot = 0.10;
            look = 0;
            tailPhase = t * 1.4;
        } else if (pose === "dance") {
            const ph = t * 7;
            bob = -Math.abs(Math.sin(ph)) * 3.2;
            tilt = Math.sin(ph) * 0.07;
            liftL = Math.max(0, Math.sin(ph));
            liftR = Math.max(0, -Math.sin(ph));
            look = Math.sin(ph * 0.8) * 0.7;
            headRot = Math.sin(ph) * 0.05;
            tailPhase = ph;
        } else if (pose === "sway") {
            const ph = t * 7;
            const side = Math.sin(ph);
            dx = side * 2.4;
            bob = -Math.abs(Math.sin(ph)) * 0.9;
            tilt = side * 0.09;
            look = side * 0.7;
            headRot = side * 0.06;
            tailPhase = ph;
        } else if (pose === "groom") {
            const ph = t * 7;
            squash = 0.97;
            bob = Math.sin(ph) * 0.5;
            headDX = -1.4;
            headDY = 1.2;
            look = 0;
            liftL = 0.9 + Math.sin(ph) * 0.1;
            tailPhase = ph;
        } else if (pose === "stretch") {
            const ph = t * 3;
            squash = 0.78;
            bob = Math.sin(ph) * 0.6;
            tilt = -0.15;
            headDX = -7;
            headDY = -1.0;
            headRot = -0.15;
            look = -0.5;
            tailPhase = t * 3;
        }

        ctx.save();
        ctx.translate(x + dx * s, groundY);
        ctx.scale(s, s);
        ctx.lineJoin = "round";
        ctx.lineCap = "round";

        ctx.save();
        ctx.translate(dx * 0.4, 0.5);
        groundShadow(ctx, 28);
        ctx.restore();

        ctx.rotate(tilt);

        tail(ctx, tailPhase, sleep, rnd);

        hindLeg(ctx, -1, stepL, rnd);
        hindLeg(ctx, 1, stepR, rnd);

        body(ctx, squash, bob, rnd);
        chest(ctx, squash, bob, rnd);

        if (pose !== "stretch") {
            if (pose !== "groom") frontLeg(ctx, -1, liftL, rnd);
            frontLeg(ctx, 1, liftR, rnd);
        }

        head(ctx, headDX, -68 * squash + bob + headDY, 17.4, look, st.blink, sleep, rnd, headRot);

        if (pose === "groom") groomArm(ctx, -1, t, rnd);

        if (pose === "stretch") {
            furShape(ctx, [
                [-18, -8], [-24, -6], [-27, -1.6], [-24, 0.4], [-16, 0.4], [-13.6, -4]
            ], {
                rnd: rnd,
                stops: [[0, PAL.furLight], [1, PAL.furDark]],
                fringe: {count: 16, len: 0.9, w: 0.6, a: 0.3},
                rimA: 0.26, rimW: 1.6
            });
        }

        ctx.restore();

        if (sleep) {
            ctx.save();
            ctx.fillStyle = PAL.cream;
            ctx.font = "600 " + Math.max(9, 12 * s) + "px ui-sans-serif, system-ui, sans-serif";
            ctx.textAlign = "center";
            for (let i = 0; i < 3; i++) {
                const k = (t * 0.55 + i / 3) % 1;
                ctx.globalAlpha = 0.10 + 0.5 * (1 - k);
                ctx.fillText("z", x + s * (11 + k * 15), groundY - s * (52 + k * 30));
            }
            ctx.restore();
        }
    }

    return {drawBarRaccoon: drawBarRaccoon, drawRaccoon: drawRaccoon};
}

module.exports = {raccoonDrawing: raccoonDrawing};
