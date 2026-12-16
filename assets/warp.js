(() => {
    const canvas = document.createElement("canvas");
    canvas.id = "warp-field";
    canvas.setAttribute("aria-hidden", "true");
    document.body.prepend(canvas);

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const intro = document.getElementById("v4");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w, h, radius, stars = [];
    let speed = 0.18;
    let boost = 0;
    let previous = 0;
    let scrollY = window.scrollY;
    let running = false;
    let entered = false;

    let mx = 0, my = 0;
    let offsetX = 0, offsetY = 0;

    function createStar(initial = false) {
        const angle = Math.random() * Math.PI * 2;
        const distance = 0.04 + Math.random() * 0.75;

        return {
            x: Math.cos(angle) * distance,
            y: Math.sin(angle) * distance,
            z: initial ? 0.15 + Math.random() * 0.85 : 1,
            brightness: 0.2 + Math.random() * 0.8
        };
    }

    function resize() {
        w = window.innerWidth;
        h = window.innerHeight;
        radius = Math.max(w, h);

        const mobile = w < 768;
        const dpr = Math.min(
            devicePixelRatio || 1,
            mobile ? 1.15 : 1.5
        );

        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        stars = Array.from(
            { length: mobile ? 220 : 520 },
            () => createStar(true)
        );

        if (reduced) render(0);
    }


    let orbitTime = 0;
    let gravityPulse = 0;
    let holeX = 0;
    let holeY = 0;
    let holeRadius = 0;

    function drawSingularity(cx, cy, dt) {
        orbitTime += dt;
        gravityPulse *= Math.exp(-dt * 2);

        const mobile = w < 768;
        const r = Math.min(w, h) * (mobile ? 0.105 : 0.145);

        holeX = cx;
        holeY = cy;
        holeRadius = r;

        const opacity =
            (mobile ? 0.65 : 1) *
            (1 - Math.min(0.72, scrollY / h * 0.5));

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-0.16);

        ctx.globalAlpha = opacity;

        // Atmospheric glow.
        const halo = ctx.createRadialGradient(
            0, 0, r * 0.65,
            0, 0, r * 2.5
        );

        halo.addColorStop(0, "rgba(190,205,255,0.04)");
        halo.addColorStop(0.3, "rgba(170,190,255,0.14)");
        halo.addColorStop(1, "rgba(100,120,180,0)");

        ctx.fillStyle = halo;
        ctx.fillRect(-r*2.5, -r*2.5, r*5, r*5);

        // Accretion disk.
        for (let i = 0; i < 35; i++) {
            const v = r * (1.05 + i * 0.032);

            ctx.strokeStyle =
                `rgba(210,225,255,${0.08 + Math.sin(i*0.09)*0.18})`;

            ctx.lineWidth = 1.2;

            ctx.beginPath();
            ctx.ellipse(0, 0, v, v*0.3, 0, 0, Math.PI*2);
            ctx.stroke();
        }

        // Gravitational lensing visual.
        ctx.shadowColor = "#c9d9ff";
        ctx.shadowBlur = mobile ? 10 : 25;
        ctx.strokeStyle = "#b8c5eb";
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.ellipse(
            0, -r*0.03,
            r*0.89, r*0.9,
            0, Math.PI, Math.PI*2
        );
        ctx.stroke();

        ctx.shadowBlur = 0;

        // Event horizon.
        ctx.fillStyle = "#000000";
        ctx.beginPath();
        ctx.arc(0, 0, r*0.78, 0, Math.PI*2);
        ctx.fill();

        // Foreground accretion disk.
        for (let i = 0; i < 38; i++) {
            const v = r * (0.87 + i*0.034);

            const light = 0.12 +
                0.48 * Math.exp(-Math.pow((i-10)/11, 2));

            ctx.strokeStyle =
                `rgba(225,235,255,${light})`;

            ctx.lineWidth = 1.25;

            ctx.beginPath();
            ctx.ellipse(0, 0, v, v*0.29, 0, 0, Math.PI);
            ctx.stroke();
        }

        // Orbiting particles.
        const count = mobile ? 85 : 180;

        for (let i = 0; i < count; i++) {
            const a = i*2.39996 +
                orbitTime * (0.55 + (i%9)*0.04);

            const v = r * (1.02 + (i%31)*0.035);

            if (Math.sin(a) < 0 &&
                Math.hypot(
                    Math.cos(a)*v,
                    Math.sin(a)*v*0.29
                ) < r*0.8) continue;

            ctx.strokeStyle =
                `rgba(235,240,255,${0.15+(i%7)*0.08})`;

            ctx.beginPath();
            ctx.ellipse(
                0, 0, v, v*0.29, 0,
                a, a+0.035+(i%4)*0.035
            );
            ctx.stroke();
        }

        // Energy pulse after interaction.
        if (gravityPulse > 0.01) {
            ctx.strokeStyle =
                `rgba(220,235,255,${gravityPulse*0.5})`;

            ctx.lineWidth = 2;

            ctx.beginPath();
            ctx.arc(
                0, 0,
                r*(1.2+(1-gravityPulse)*3),
                0, Math.PI*2
            );
            ctx.stroke();
        }

        ctx.restore();
    }

    function render(dt) {
        boost *= Math.exp(-dt * 1.7);

        speed += (0.18 + boost - speed)
            * Math.min(1, dt * 4);

        offsetX += (mx - offsetX) * Math.min(1, dt * 3);
        offsetY += (my - offsetY) * Math.min(1, dt * 3);

        const cx = w * (w < 768 ? 0.55 : 0.68) + offsetX;
        const cy = h * 0.46 + offsetY;

        ctx.fillStyle = "#020204";
        ctx.fillRect(0, 0, w, h);

        const glow = ctx.createRadialGradient(
            cx, cy, 0, cx, cy, radius * 0.7
        );

        glow.addColorStop(0, "#080910");
        glow.addColorStop(0.4, "#050609");
        glow.addColorStop(1, "#010102");

        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);

        for (let i = 0; i < stars.length; i++) {
            let s = stars[i];

            s.z -= dt * speed * 0.48;

            if (s.z < 0.035) {
                stars[i] = createStar();
                continue;
            }

            const x = cx + s.x * radius / s.z;
            const y = cy + s.y * radius / s.z;

            if (x < -100 || x > w + 100 ||
                y < -100 || y > h + 100) {
                stars[i] = createStar();
                continue;
            }

            const trail = s.z + 0.025 + speed * 0.09;

            const px = cx + s.x * radius / trail;
            const py = cy + s.y * radius / trail;

            ctx.strokeStyle = "#e7ecff";

            ctx.globalAlpha =
                s.brightness * Math.min(1, 1.15 - s.z) * 0.8;

            ctx.lineWidth = Math.min(
                2.2, 0.35 + (1 - s.z) * 1.1
            );

            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(x, y);
            ctx.stroke();
        }

        ctx.globalAlpha = 1;

        drawSingularity(cx, cy, dt);
    }

    function frame(t) {
        if (intro && !intro.hidden) {
            running = false;
            previous = 0;
            return;
        }

        const dt = Math.min(
            0.05, previous ? (t - previous) / 1000 : 0.016
        );

        previous = t;
        render(dt);

        requestAnimationFrame(frame);
    }

    function start() {
        if (intro && !intro.hidden) return;

        if (reduced) {
            render(0);
            return;
        }

        if (running) return;

        running = true;
        boost = entered ? 3 : 0;
        requestAnimationFrame(frame);
    }

    intro?.querySelector(".v4-enter")?.addEventListener(
        "click", () => { entered = true; }
    );

    if (intro) {
        new MutationObserver(start).observe(intro, {
            attributes: true,
            attributeFilter: ["hidden"]
        });
    }

    window.addEventListener("scroll", () => {
        const delta = Math.abs(window.scrollY - scrollY);
        scrollY = window.scrollY;
        boost = Math.min(2.2, boost + delta * 0.008);
    }, { passive: true });

    window.addEventListener("pointermove", e => {
        if (e.pointerType !== "mouse") return;

        mx = (e.clientX / w - 0.5) * 80;
        my = (e.clientY / h - 0.5) * 60;
    }, { passive: true });


    window.addEventListener("pointerdown", e => {
        if (reduced || (intro && !intro.hidden)) return;

        if (e.target instanceof Element &&
            e.target.closest("button, a, input, textarea, select")) {
            return;
        }

        const distance = Math.hypot(
            e.clientX - holeX,
            e.clientY - holeY
        );

        if (distance < holeRadius * 1.7) {
            boost = 3.5;
            gravityPulse = 1;
        }
    }, { passive: true });

    window.addEventListener("resize", resize);

    resize();
    start();
})();
