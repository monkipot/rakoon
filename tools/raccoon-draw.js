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

    function tail(ctx, phase, sleep) {
        const segs = 6;
        const baseX = sleep ? 10 : 14, baseY = sleep ? -14 : -22;
        for (let i = segs - 1; i >= 0; i--) {
            const t = i / (segs - 1);
            const wag = Math.sin(phase + t * 1.1) * (sleep ? 2 : 5) * (0.35 + t);
            const ang = (sleep ? -0.35 : -0.75) + t * (sleep ? 2.5 : 1.5);
            const r = lerp(11, 6.5, t);
            const x = baseX + Math.cos(ang) * t * (sleep ? 30 : 40) + wag * 0.5;
            const y = baseY - Math.sin(ang) * t * (sleep ? 12 : 34) + wag * 0.25;
            ellipse(ctx, x, y, r, r * 0.95, i % 2 === 0 ? C.furDark : C.fur);
        }
        const t = 1, wag = Math.sin(phase + 1.1) * 5;
        const ang = (sleep ? -0.35 : -0.75) + t * (sleep ? 2.5 : 1.5);
        ellipse(ctx,
            baseX + Math.cos(ang) * t * (sleep ? 30 : 40) + wag * .5,
            baseY - Math.sin(ang) * t * (sleep ? 12 : 34) + wag * .25,
            6.4, 6.1, C.mask);
    }

    function body(ctx, squash, bob) {
        ellipse(ctx, 0, -32 * squash + bob, 19, 24.5 * squash, C.fur);
        ellipse(ctx, 0, -29 * squash + bob, 11, 16.5 * squash, C.furLight, 0, false);
    }

    function arm(ctx, side, lift, bob) {
        const x = side * 17.5;
        const y = -37 + bob - lift * 13;
        ellipse(ctx, x, y, 6.2, 8.6, C.fur, side * lift * .55);
    }

    function foot(ctx, side, step, bob) {
        ellipse(ctx, side * 9 + step * 5, -3.5 + bob - Math.max(0, step) * 2.5, 8.6, 5.4, C.furDark);
    }

    function head(ctx, hx, hy, r, look, blink, sleep) {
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

        ctx.fillStyle = sleep ? C.fur : C.white;
        ctx.beginPath();
        ctx.ellipse(hx - r * .40, hy - r * .30, r * .27, r * .15, -.25, 0, Math.PI * 2);
        ctx.ellipse(hx + r * .40, hy - r * .30, r * .27, r * .15, .25, 0, Math.PI * 2);
        ctx.fill();

        if (sleep) {
            ctx.strokeStyle = C.white;
            ctx.lineWidth = r * .10;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(hx - r * .46, hy + r * .04);
            ctx.lineTo(hx - r * .20, hy + r * .10);
            ctx.moveTo(hx + r * .20, hy + r * .10);
            ctx.lineTo(hx + r * .46, hy + r * .04);
            ctx.stroke();
        } else {
            const eh = blink ? r * .10 : r * .21;
            ellipse(ctx, hx - r * .33, hy + r * .02, r * .19, eh, C.white, 0, false);
            ellipse(ctx, hx + r * .33, hy + r * .02, r * .19, eh, C.white, 0, false);
            if (!blink) {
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
        }
        ctx.restore();

        ellipse(ctx, hx, hy + r * .48, r * .43, r * .24, C.white);
        ellipse(ctx, hx, hy + r * .42, r * .105, r * .075, C.ink, 0, false);
        if (!sleep) {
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
    }

    function drawBarRaccoon(ctx, cx, cy, s) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(s, s);
        ctx.lineJoin = "round";
        head(ctx, 0, 0, 21, 0, false, false);
        ctx.restore();

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(s, s);
        ellipse(ctx, 15, 20, 6.5, 4.6, C.furDark);
        ctx.restore();
    }

    function drawRaccoon(ctx, x, groundY, s, st) {
        const t = st.t;
        let bob = Math.sin(t * .95) * 1.1;
        let headDY = Math.sin(t * .95) * .8;
        let look = Math.sin(t * .475) * .8;
        let stepL = 0, stepR = 0;
        let squash = 1;
        let tilt = 0;
        let liftL = 0, liftR = 0;
        let dx = 0;
        let headDX = 0;

        if (st.pose === "walk") {
            const ph = t * 9;
            stepL = Math.sin(ph);
            stepR = -Math.sin(ph);
            bob = -Math.abs(Math.sin(ph * 2)) * 2.2;
            headDY = Math.sin(ph * 2) * 1.2;
            look = Math.sin(ph * .5) * .6;
        } else if (st.pose === "sleep") {
            squash = .82;
            bob = 2.5 + Math.sin(t * 1.4) * 1.2;
            headDY = 6;
            look = 0;
        } else if (st.pose === "dance") {
            const ph = t * 7;
            bob = -Math.abs(Math.sin(ph)) * 4;
            tilt = Math.sin(ph) * .10;
            liftL = Math.max(0, Math.sin(ph));
            liftR = Math.max(0, -Math.sin(ph));
            look = Math.sin(ph * .8) * .7;
        } else if (st.pose === "sway") {
            const ph = t * 7;
            const side = Math.sin(ph);
            dx = side * 3;
            bob = -Math.abs(Math.sin(ph)) * 1.2;
            tilt = side * .12;
            look = side * .7;
        } else if (st.pose === "groom") {
            const ph = t * 7;
            squash = .96;
            bob = Math.sin(ph) * .6;
            headDX = -1.5;
            headDY = 1;
            look = 0;
        } else if (st.pose === "stretch") {
            const ph = t * 3;
            squash = .75;
            bob = Math.sin(ph) * .8;
            tilt = -.18;
            headDX = -10;
            headDY = -2;
            look = -.5;
        }

        ctx.save();
        ctx.translate(x + dx * s, groundY);
        ctx.scale(s, s);
        ctx.rotate(tilt);
        ctx.lineJoin = "round";

        tail(ctx, t * (st.pose === "walk" ? 9 : st.pose === "dance" ? 9 : st.pose === "sway" ? 7 : st.pose === "stretch" ? 3 : st.pose === "groom" ? 7 : 1.9), st.pose === "sleep");
        foot(ctx, -1, stepL, 0);
        foot(ctx, 1, stepR, 0);
        body(ctx, squash, bob);
        if (st.pose !== "stretch") {
            arm(ctx, -1, liftL, bob);
            arm(ctx, 1, liftR, bob);
        }

        head(ctx, headDX, -70 * squash + bob + headDY, 21, look, st.blink,
            st.pose === "sleep" || st.pose === "groom" || st.pose === "stretch");

        if (st.pose === "groom") {
            const ph = t * 7;
            ellipse(ctx, -15, -60, 4.6, 24, C.fur, .12);
            ellipse(ctx, -12 + Math.sin(ph) * 1.4, -84 + Math.cos(ph) * 1.1, 5.4, 6.8, C.fur, -.4);
        } else if (st.pose === "stretch") {
            ellipse(ctx, -16, -6, 13, 4.2, C.fur, -.14);
            ellipse(ctx, -12, -3.5, 13, 4.2, C.furDark, -.08);
            ellipse(ctx, 16, -40, 10.5, 10, C.fur);
        }

        ctx.restore();

        if (st.pose === "sleep") {
            ctx.save();
            ctx.globalAlpha = .55;
            ctx.fillStyle = C.furLight;
            ctx.font = `600 ${Math.max(9, 13 * s)}px ui-sans-serif, system-ui, sans-serif`;
            ctx.textAlign = "center";
            for (let i = 0; i < 3; i++) {
                const k = (t * .55 + i / 3) % 1;
                ctx.globalAlpha = .12 + .5 * (1 - k);
                ctx.fillText("z", x + s * (12 + k * 16), groundY - s * (58 + k * 34));
            }
            ctx.restore();
        }
    }

    return {drawBarRaccoon, drawRaccoon};
}

module.exports = {raccoonDrawing};
