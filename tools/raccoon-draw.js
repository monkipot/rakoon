function raccoonDrawing() {
    const C = {
        fur: "#8d97a3",
        furDark: "#6f7a86",
        mask: "#2c3238",
        white: "#eef2f5",
        ink: "#1e2327"
    };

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

    function head(ctx, hx, hy, r) {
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

        ellipse(ctx, hx - r * .33, hy + r * .02, r * .19, r * .21, C.white, 0, false);
        ellipse(ctx, hx + r * .33, hy + r * .02, r * .19, r * .21, C.white, 0, false);
        ellipse(ctx, hx - r * .33, hy + r * .02, r * .095, r * .12, C.ink, 0, false);
        ellipse(ctx, hx + r * .33, hy + r * .02, r * .095, r * .12, C.ink, 0, false);
        ctx.fillStyle = "rgba(255,255,255,.75)";
        ctx.beginPath();
        ctx.arc(hx - r * .30, hy - r * .02, r * .035, 0, 7);
        ctx.fill();
        ctx.arc(hx + r * .36, hy - r * .02, r * .035, 0, 7);
        ctx.fill();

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
        head(ctx, 0, 0, 21);
        ctx.restore();

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(s, s);
        ellipse(ctx, 15, 20, 6.5, 4.6, C.furDark);
        ctx.restore();
    }

    return {drawBarRaccoon};
}

module.exports = {raccoonDrawing};
