const {execFileSync} = require("child_process");
const fs = require("fs");
const path = require("path");

const {raccoonDrawing} = require("./raccoon-draw");

const ROOT = path.resolve(__dirname, "..");
const CHROMIUM = "/usr/bin/chromium";
const SIZE = 256;

const BAR = {
    cx: SIZE / 2,
    cy: SIZE / 2 - 6,
    scale: 4.0,
};

const TARGETS = {
    bar_idle: {
        out: "rakoon/frames/bar_idle_00.png",
        draw: `drawBarRaccoon(ctx, ${BAR.cx}, ${BAR.cy}, ${BAR.scale});`,
    },
};

function driverPage(target) {
    return `<!doctype html>
<html><head><meta charset="utf-8">
<style>html,body{margin:0;padding:0;background:transparent}</style></head>
<body><canvas id="c" width="${SIZE}" height="${SIZE}"></canvas>
<script>
${raccoonDrawing.toString()}
const {drawBarRaccoon} = raccoonDrawing();
const ctx = document.getElementById("c").getContext("2d");
${target.draw}
</script></body></html>`;
}

function screenshot(page) {
    const dir = fs.mkdtempSync("/tmp/rakoon-render-");
    try {
        const driver = path.join(dir, "driver.html");
        const shot = path.join(dir, "shot.png");
        fs.writeFileSync(driver, page);
        execFileSync(CHROMIUM, [
            "--headless",
            "--disable-gpu",
            "--hide-scrollbars",
            "--force-device-scale-factor=1",
            "--default-background-color=00000000",
            `--window-size=${SIZE},${SIZE}`,
            "--virtual-time-budget=500",
            `--screenshot=${shot}`,
            `file://${driver}`,
        ], {stdio: "pipe"});
        return fs.readFileSync(shot);
    } finally {
        fs.rmSync(dir, {recursive: true, force: true});
    }
}

function validatePng(png) {
    if (png.length < 8 || !png.subarray(1, 4).toString().startsWith("PNG")) {
        throw new Error("chromium did not produce a PNG");
    }
    const w = png.readUInt32BE(16), h = png.readUInt32BE(20);
    if (w !== SIZE || h !== SIZE) throw new Error(`unexpected PNG size ${w}x${h}`);
}

function renderTarget(name) {
    const target = TARGETS[name];
    if (!target) throw new Error(`unknown target '${name}' (available: ${Object.keys(TARGETS).join(", ")})`);

    const png = screenshot(driverPage(target));
    validatePng(png);

    const out = path.join(ROOT, target.out);
    fs.mkdirSync(path.dirname(out), {recursive: true});
    fs.writeFileSync(out, png);
    console.log(`${target.out}  (${png.length} bytes)`);
}

const names = process.argv.slice(2);
if (names.length === 0) {
    console.error(`usage: node tools/render_frames.js <target...>  (targets: ${Object.keys(TARGETS).join(", ")})`);
    process.exit(1);
}
for (const name of names) renderTarget(name);
