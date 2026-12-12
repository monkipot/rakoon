function raccoonDrawing() {
    const C = {
        fur: "#8d97a3",
        furDark: "#6f7a86",
        furLight: "#c2cbd4",
        mask: "#2c3238",
        white: "#eef2f5",
        ink: "#1e2327"
    };

    const lerp = (a, b, t) => a + (b - a) * t;

    function ellipse(ctx, x, y, rx, ry, fill, rot = 0, stroke = true) {
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
        if (fill) {
            ctx.fillStyle = fill;
            ctx.fill();
        }
        if (stroke) {
            ctx.lineWidth = 3.2;
            ctx.strokeStyle = C.ink;
            ctx.stroke();
        }
    }

    function tail(ctx, phase) {
        const segs = 6;
        const baseX = 14, baseY = -22;
        for (let i = segs - 1; i >= 0; i--) {
            const t = i / (segs - 1);
            const wag = Math.sin(phase + t * 1.1) * 5 * (0.35 + t);
            const ang = -0.75 + t * 1.5;
            const r = lerp(11, 6.5, t);
            const x = baseX + Math.cos(ang) * t * 40 + wag * 0.5;
            const y = baseY - Math.sin(ang) * t * 34 + wag * 0.25;
            ellipse(ctx, x, y, r, r * 0.95, i % 2 === 0 ? C.furDark : C.fur);
        }
        const t = 1, wag = Math.sin(phase + 1.1) * 5;
        const ang = -0.75 + t * 1.5;
        ellipse(ctx,
            baseX + Math.cos(ang) * t * 40 + wag * .5,
            baseY - Math.sin(ang) * t * 34 + wag * .25,
            6.4, 6.1, C.mask);
    }

    function body(ctx, bob) {
        ellipse(ctx, 0, -32 + bob, 19, 24.5, C.fur);
        ellipse(ctx, 0, -29 + bob, 11, 16.5, C.furLight, 0, false);
    }

    function arm(ctx, side, bob) {
        ellipse(ctx, side * 17.5, -37 + bob, 6.2, 8.6, C.fur);
    }

    function foot(ctx, side, step, bob) {
        ellipse(ctx, side * 9 + step * 5, -3.5 + bob - Math.max(0, step) * 2.5, 8.6, 5.4, C.furDark);
    }

    function head(ctx, hx, hy, r, look, blink) {
        ellipse(ctx, hx - r * .62, hy - r * .72, r * .34, r * .38, C.fur);
        ellipse(ctx, hx + r * .62, hy - r * .72, r * .34, r * .38, C.fur);
        ellipse(ctx, hx - r * .62, hy - r * .72, r * .17, r * .2, C.mask, 0, false);
        ellipse(ctx, hx + r * .62, hy - r * .72, r * .17, r * .2, C.mask, 0, false);

        ellipse(ctx, hx, hy, r, r * .96, C.fur);

        ctx.save();
        ctx.beginPath();
        ctx.ellipse(hx, hy, r - 1, r * .96 - 1, 0, 0, Math.PI * 2);
        ctx.clip();

        ctx.fillStyle = C.mask;
        ctx.beginPath();
        ctx.ellipse(hx, hy + r * .02, r * 1.02, r * .42, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = C.white;
        ctx.beginPath();
        ctx.ellipse(hx - r * .40, hy - r * .30, r * .27, r * .15, -.25, 0, Math.PI * 2);
        ctx.ellipse(hx + r * .40, hy - r * .30, r * .27, r * .15, .25, 0, Math.PI * 2);
        ctx.fill();

        if (blink) {
            ellipse(ctx, hx - r * .33, hy + r * .02, r * .19, r * .10, C.white, 0, false);
            ellipse(ctx, hx + r * .33, hy + r * .02, r * .19, r * .10, C.white, 0, false);
        } else {
            ellipse(ctx, hx - r * .33, hy + r * .02, r * .19, r * .21, C.white, 0, false);
            ellipse(ctx, hx + r * .33, hy + r * .02, r * .19, r * .21, C.white, 0, false);
            const px = look * r * .07, py = r * .02;
            ellipse(ctx, hx - r * .33 + px, hy + py, r * .095, r * .12, C.ink, 0, false);
            ellipse(ctx, hx + r * .33 + px, hy + py, r * .095, r * .12, C.ink, 0, false);
            ctx.fillStyle = "rgba(255,255,255,.75)";
            ctx.beginPath();
            ctx.arc(hx - r * .30 + px, hy - r * .02, r * .035, 0, 7);
            ctx.fill();
            ctx.arc(hx + r * .36 + px, hy - r * .02, r * .035, 0, 7);
            ctx.fill();
        }
        ctx.restore();

        ellipse(ctx, hx, hy + r * .48, r * .43, r * .24, C.white);
        ellipse(ctx, hx, hy + r * .42, r * .105, r * .075, C.ink, 0, false);
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 1.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(hx, hy + r * .48);
        ctx.lineTo(hx, hy + r * .56);
        ctx.moveTo(hx - r * .10, hy + r * .58);
        ctx.quadraticCurveTo(hx, hy + r * .64, hx + r * .10, hy + r * .58);
        ctx.stroke();
    }

    function drawBarRaccoon(ctx, cx, cy, s) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(s, s);
        ctx.lineJoin = "round";
        head(ctx, 0, 0, 21, 0, false);
        ctx.restore();

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(s, s);
        ellipse(ctx, 15, 20, 6.5, 4.6, C.furDark);
        ctx.restore();
    }

    function drawRaccoon(ctx, x, groundY, s, st) {
        const t = st.t;
        let bob = Math.sin(t * 1.9) * 1.1;
        let headDY = Math.sin(t * 1.9) * .8;
        let look = Math.sin(t * .45) * .8;
        let stepL = 0, stepR = 0;

        if (st.pose === "walk") {
            const ph = t * 9;
            stepL = Math.sin(ph);
            stepR = -Math.sin(ph);
            bob = -Math.abs(Math.sin(ph * 2)) * 2.2;
            headDY = Math.sin(ph * 2) * 1.2;
            look = Math.sin(ph * .5) * .6;
        }

        ctx.save();
        ctx.translate(x, groundY);
        ctx.scale(s, s);
        ctx.lineJoin = "round";

        tail(ctx, t * (st.pose === "walk" ? 5 : 2.2));
        foot(ctx, -1, stepL, 0);
        foot(ctx, 1, stepR, 0);
        body(ctx, bob);
        arm(ctx, -1, bob);
        arm(ctx, 1, bob);

        head(ctx, 0, -70 + bob + headDY, 21, look, st.blink);

        ctx.restore();
    }

    return {drawBarRaccoon, drawRaccoon};
}

module.exports = {raccoonDrawing};
