import { firstPaths, paths, units } from "./glyphs";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import "./scroll-portrait.css";

const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
// Fast, deterministic random values. Reverse scrolling restores exactly the same particles.
function random(i: number) {
  i = Math.imul(i ^ (i >>> 16), 0x45d9f3b);
  i = Math.imul(i ^ (i >>> 16), 0x45d9f3b);
  return ((i ^ (i >>> 16)) >>> 0) / 4294967296;
}
type Point = {
  u: number;
  v: number;
  sx: number;
  sy: number;
  z: number;
  seed: number;
  lum: number;
  detail: number;
  wave: number;
  subject: number;
  accent: boolean;
};
type Layout = {
  w: number;
  h: number;
  left: number;
  top: number;
  pw: number;
  ph: number;
  shift: number;
  scale: number;
};
// A softly feathered region on the supplied photograph, not a generated face.
// Keep the surrounding photographic darkness while giving the hair, skin and coat
// enough definition to read as an actual portrait rather than a rectangular image grid.
const contour: number[][] = [
  [0.32, 0.243],
  [0.38, 0.224],
  [0.46, 0.222],
  [0.53, 0.244],
  [0.59, 0.274],
  [0.635, 0.315],
  [0.655, 0.367],
  [0.644, 0.435],
  [0.649, 0.478],
  [0.678, 0.503],
  [0.71, 0.532],
  [0.78, 0.559],
  [0.855, 0.605],
  [0.892, 0.638],
  [0.893, 0.924],
  [0.245, 0.924],
  [0.252, 0.832],
  [0.294, 0.723],
  [0.337, 0.667],
  [0.393, 0.625],
  [0.452, 0.588],
  [0.468, 0.563],
  [0.419, 0.552],
  [0.378, 0.519],
  [0.349, 0.478],
  [0.322, 0.439],
  [0.283, 0.412],
  [0.24, 0.389],
  [0.211, 0.35],
  [0.219, 0.315],
  [0.252, 0.276],
  [0.286, 0.256],
];
function silhouette(u: number, v: number) {
  let inside = false,
    dist = 1;
  for (let i = 0, j = contour.length - 1; i < contour.length; j = i++) {
    const [x, y] = contour[i],
      [a, b] = contour[j];
    if (y > v !== b > v && u < ((a - x) * (v - y)) / (b - y) + x)
      inside = !inside;
    const dx = a - x,
      dy = b - y,
      t = clamp(((u - x) * dx + (v - y) * dy) / (dx * dx + dy * dy));
    dist = Math.min(dist, Math.hypot(u - x - dx * t, v - y - dy * t));
  }
  return smooth(-0.024, 0.018, inside ? dist : -dist);
}
function seedPoint(
  i: number,
  u: number,
  v: number,
  lum: number,
  detail: number,
  subject: number,
): Point {
  return {
    wave: 0,
    u,
    v,
    lum,
    detail,
    subject,
    sx: random(i * 7 + 101),
    sy: random(i * 7 + 511),
    z: random(i * 7 + 919),
    seed: random(i * 7 + 2003),
    accent: random(i * 7 + 1307) > 0.975,
  };
}
function samples(img: HTMLImageElement, layout: Layout) {
  const { pw, ph } = layout,
    detailCanvas = document.createElement("canvas");
  // Approximately 2–3 CSS-pixel spacing; denser around the face and high-contrast detail.
  const spacing = layout.w < 780 ? 2.25 : 2.85;
  const cols = Math.max(50, Math.min(310, Math.ceil(pw / spacing))),
    rows = Math.max(70, Math.min(390, Math.ceil(ph / spacing)));
  detailCanvas.width = cols;
  detailCanvas.height = rows;
  const ctx = detailCanvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw Error("Canvas unavailable");
  const style = getComputedStyle(img),
    pos = style.objectPosition.split(" "),
    xp = parseFloat(pos[0]) / 100 || 0.5,
    yp = parseFloat(pos[1]) / 100 || 0.43;
  const imageScale =
    style.transform === "none" ? 1 : new DOMMatrixReadOnly(style.transform).a;
  const fit = Math.max(pw / img.naturalWidth, ph / img.naturalHeight),
    iw = img.naturalWidth * fit * imageScale,
    ih = img.naturalHeight * fit * imageScale;
  const ix =
      ((pw - img.naturalWidth * fit) * xp - pw * 0.5) * imageScale + pw * 0.5,
    iy =
      ((ph - img.naturalHeight * fit) * yp - ph * 0.5) * imageScale + ph * 0.5;
  ctx.drawImage(
    img,
    (ix / pw) * cols,
    (iy / ph) * rows,
    (iw / pw) * cols,
    (ih / ph) * rows,
  );
  const data = ctx.getImageData(0, 0, cols, rows).data;
  const rgb = (x: number, y: number) => {
    const k = (clamp(y, 0, rows - 1) * cols + clamp(x, 0, cols - 1)) * 4;
    return data[k] * 0.2126 + data[k + 1] * 0.7152 + data[k + 2] * 0.0722;
  };
  const points: Point[] = [];
  const faceX =
    layout.left + pw * 0.5 + (ix + iw * 0.45 - pw * 0.5) * layout.scale;
  layout.shift = layout.w * 0.5 - faceX;
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x,
        u = (x + 0.15 + 0.7 * random(i + 938)) / cols,
        v = (y + 0.15 + 0.7 * random(i + 431)) / rows,
        srcU = (u * pw - ix) / iw,
        srcV = (v * ph - iy) / ih;
      const raw = rgb(x, y),
        l = clamp((((raw - 128) * 1.05 + 128) * 1.24) / 255);
      const edge = clamp(
        (Math.abs(rgb(x + 1, y) - rgb(x - 1, y)) +
          Math.abs(rgb(x, y + 1) - rgb(x, y - 1))) /
          90,
      );
      const mask = silhouette(srcU, srcV);
      const field = clamp(mask + (0.9 * edge + 0.15) * 0.14);
      if (field < 0.075 && random(i + 3009) > 0.09) continue;
      // Dots in the bright midtones stay dense; sparse dark pixels preserve shadow.
      if (mask > 0.2 && raw < 20 && edge < 0.09 && random(i + 2309) > 0.63)
        continue;
      const fringe = smooth(0, 0.18, u) * (1 - smooth(0.87, 1, u));
      const tone = clamp(
        (Math.pow(l, 0.8) * 0.98 + 0.12 * edge) * (0.7 + 0.3 * fringe),
      );

      const q = seedPoint(i, u, v, tone, edge, mask);
      // Interleave arrivals across the entire portrait, independently of anatomy.
      q.wave = random(i + 73019);
      points.push(q);
    }
  return points;
}
function scatter(count: number) {
  return Array.from({ length: count }, (_, i) => seedPoint(i, 0, 0, 0.5, 0, 1));
}

/** Every position, size, opacity and chapter boundary is a pure function of scroll progress. */
export default function ScrollPortrait({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null),
    sticky = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const el = root.current,
      stage = sticky.current,
      cv = canvas.current;
    if (!el || !stage || !cv) return;
    const page = el.closest<HTMLElement>(".aw-page"),
      hero = stage.querySelector<HTMLElement>(".aw-hero"),
      photo = stage.querySelector<HTMLElement>(".hero-photo"),
      image = photo?.querySelector("img");
    if (!page || !hero || !photo || !image) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const ctx = cv.getContext("2d");
    const track = el,
      portrait = photo,
      im = image,
      content = hero,
      host = page,
      cnv = cv,
      st = stage;
    let alive = true,
      raf = 0,
      lastP = -1,
      layout: Layout | null = null,
      points: Point[] = scatter(4500),
      ready = false,
      disabled = false,
      dpr = 1;
    const buckets: number[][] = Array.from({ length: 18 }, () => []),
      colors = Array.from({ length: 16 }, (_, i) => {
        const l = Math.round(12 + i * 15.5);
        return `rgb(${l},${Math.max(0, l - 1)},${Math.max(0, l - 3)})`;
      });
    colors.push("#fc6038", "#a8472c");
    function fallback() {
      disabled = true;
      track.dataset.morphStatic = "true";
      delete host.dataset.morphIntro;
      host.style.removeProperty("--morph-header");
    }
    function enable() {
      disabled = false;
      delete track.dataset.morphStatic;
      host.dataset.morphIntro = "active";
    }
    if (!ctx) {
      fallback();
      return;
    }
    const c = ctx;
    const title = content.querySelector("h1")!,
      firstLine = title.querySelector("span>span") as HTMLElement;
    const surname = title.querySelector(".title-second>span") as HTMLElement;
    const lines = Array.from(st.querySelectorAll("svg.trace path"));
    function typeset() {
      const box = st.getBoundingClientRect(),
        style = getComputedStyle(title),
        size = parseFloat(style.fontSize);
      const marker = document.createElement("i");
      marker.style.display = "inline-block";
      firstLine.append(marker);
      const base = marker.getBoundingClientRect().top - box.top;
      marker.remove();
      function origin(line: HTMLElement, i: number) {
        const range = document.createRange();
        range.setStart(line.firstChild!, i);
        range.setEnd(line.firstChild!, i + 1);
        return range.getBoundingClientRect().left - box.left;
      }
      surname.append(marker);
      const bottom = marker.getBoundingClientRect().top - box.top;
      marker.remove();
      lines.forEach((line, i) => {
        const first = i < firstPaths.length;
        const x = first
          ? origin(firstLine, i)
          : origin(surname, i - firstPaths.length);
        line.setAttribute(
          "transform",
          "translate(" +
            x +
            " " +
            (first ? base : bottom) +
            ") scale(" +
            size / units +
            " " +
            -size / units +
            ")",
        );
      });
    }
    function prepare() {
      if (!alive || mq.matches) {
        fallback();
        return;
      }
      if (!im.naturalWidth && im.complete) {
        fallback();
        return;
      }
      enable();
      try {
        typeset();
      } catch {
        fallback();
        return;
      }
      const w = st.clientWidth,
        h = st.clientHeight,
        pw = portrait.clientWidth,
        ph = portrait.clientHeight;
      if (!w || !h || !pw || !ph) return;
      layout = {
        w,
        h,
        left: portrait.offsetLeft,
        top: portrait.offsetTop,
        pw,
        ph,
        shift: w * 0.5 - portrait.offsetLeft - pw * 0.5,
        scale: 1.025,
      };
      dpr = Math.min(w < 780 ? 1.5 : 1.65, window.devicePixelRatio || 1);
      cnv.width = Math.round(w * dpr);
      cnv.height = Math.round(h * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (im.naturalWidth) {
        try {
          points = samples(im, layout);
          ready = points.length > 100;
          if (!ready) {
            fallback();
            return;
          }
        } catch {
          fallback();
          return;
        }
      }
      lastP = -1;
      draw();
    }
    function request() {
      if (!raf && alive && !disabled) raf = requestAnimationFrame(draw);
    }
    function apply(p: number, L: Layout) {
      const depart = smooth(0.515, 0.73, p),
        shift = L.shift * (1 - depart),
        photoAlpha = smooth(0.35, 0.59, p),
        bg = smooth(0.44, 0.86, p);
      const role = smooth(0.802, 0.944, p),
        extras = smooth(0.825, 0.977, p);
      const header = smooth(0.885, 0.995, p);
      // Begin the first strokes as the portrait clears the left margin.
      const fill = smooth(0.755, 0.857, p),
        handoff = smooth(0.918, 0.952, p);
      firstLine.style.opacity = String(fill);
      surname.style.color = "transparent";
      surname.style.webkitTextStrokeColor = "rgba(238,234,227," + handoff + ")";
      lines.forEach((line, index) => {
        const first = index < firstPaths.length,
          i = first ? index : index - firstPaths.length;
        const start = (first ? 0.565 : 0.729) + i * 0.009;
        const progress = smooth(start, start + (first ? 0.149 : 0.122), p);
        line.setAttribute("stroke-dashoffset", String(1 - progress));
        line.setAttribute(
          "opacity",
          String(progress === 0 ? 0 : 1 - (first ? fill : handoff)),
        );
      });
      track.style.setProperty("--intro", String(1 - smooth(0.816, 0.884, p)));
      track.style.setProperty("--cue", String(1 - smooth(0.005, 0.08, p)));
      const style = content.style;
      style.setProperty("--morph-photo-x", `${shift}px`);
      style.setProperty("--morph-photo", `${photoAlpha}`);
      style.setProperty("--morph-backdrop", `${bg}`);
      style.setProperty("--morph-role", String(role));
      style.setProperty("--morph-role-y", `${(1 - role) * 18}px`);
      track.toggleAttribute("data-controls", extras > 0);
      style.setProperty("--morph-extra", String(extras));
      style.setProperty("--morph-extra-y", `${(1 - extras) * 18}px`);
      host.style.setProperty("--morph-header", String(header));
      host.dataset.morphIntro = header > 0.015 ? "visible" : "active";
      track.dataset.morphStage =
        p < 0.015
          ? "dots"
          : p < 0.425
            ? "assembling"
            : p < 0.52
              ? "portrait"
              : p < 0.72
                ? "shifting"
                : p < 0.985
                  ? "name"
                  : "complete";
      track.dataset.morphProgress = p.toFixed(3);
      return shift;
    }
    function draw() {
      raf = 0;
      if (!alive || disabled || !layout) return;
      const L = layout,
        rect = track.getBoundingClientRect(),
        travel = Math.max(1, track.offsetHeight - st.offsetHeight),
        p = clamp(-rect.top / travel);
      if (Math.abs(p - lastP) < 0.00005) return;
      lastP = p;
      const shift = apply(p, L),
        scan = smooth(0.35, 0.59, p);
      c.clearRect(0, 0, L.w, L.h);
      if (scan >= 1) return;
      c.globalAlpha = 1 - scan;
      for (const b of buckets) b.length = 0;
      const centerX = L.w * 0.5,
        centerY = L.h * 0.48;
      for (const q of points) {
        const a = ready
          ? smooth(
              q.wave * 0.105 + q.seed * 0.035,
              0.185 + q.wave * 0.197 + q.z * 0.022,
              p,
            )
          : 0;
        const z = 1 / (1.65 - q.z);
        const u = (q.sx - 0.5) * 1.85 * z;
        const ribbon = q.seed < 0.83;
        const row = Math.round(q.sy * 52) / 52 - 0.5;
        const sx = centerX + u * L.w,
          sy =
            (ribbon
              ? 0.5 +
                0.22 * Math.sin(6 * u + 2.8 * row + q.z * 0.26) +
                row * 0.29 * z -
                0.24 * u
              : q.sy) * L.h;
        const tx = L.left + L.pw * 0.5 + (q.u - 0.5) * L.pw * L.scale + shift,
          ty = L.top + L.ph * 0.5 + (q.v - 0.5) * L.ph * L.scale;
        // Curved, spatial convergence — not a dissolve. Each dot retains its identity all the way to the photograph.
        const bend =
          Math.sin(Math.PI * a) *
          (0.12 + 0.13 * q.z) *
          (q.seed > 0.52 ? 1 : -1);
        const x = mix(sx, tx, a) + (sy - centerY) * bend,
          y = mix(sy, ty, a) - (sx - centerX) * bend;

        const depth = 1 / (2.9 - 1.9 * q.z),
          startLum = 0.09 + 0.86 * depth * depth,
          portraitLum =
            clamp(0.08 + q.lum * 0.96 + q.detail * 0.09) *
            mix(0.15, 1, q.subject);
        const l = mix(startLum, portraitLum, a);
        if (l < 0.065 && a > 0.8) continue;
        const initRadius =
            (0.85 + q.seed * 1.45) * depth * (L.w < 780 ? 0.84 : 1),
          targetRadius =
            clamp(0.57 + q.lum * 0.82 + q.detail * 0.22, 0.7, 2.2) *
            (L.w < 780 ? 0.82 : 1);
        const r =
          mix(initRadius, targetRadius, a) *
          (q.subject < 0.15 ? mix(1, 0.54, a) : 1);
        if (x < 0 || x > L.w || y < 0 || y > L.h) continue;
        const idx =
          q.accent && a < 0.68
            ? a < 0.4
              ? 16
              : 17
            : Math.round(clamp(l) * 15);
        buckets[idx].push(x, y, r);
      }
      // Draw same-tone circles as a single path per bin, keeping scroll redraws cheap.
      for (let i = 0; i < buckets.length; i++) {
        const b = buckets[i];
        if (!b.length) continue;
        c.beginPath();
        for (let j = 0; j < b.length; j += 3) {
          const x = b[j],
            y = b[j + 1],
            r = b[j + 2];
          c.moveTo(x + r, y);
          c.arc(x, y, r, 0, Math.PI * 2);
        }
        c.fillStyle = colors[i];
        c.fill();
      }
      // Broad moving highlight with no clipping edge.
      if (scan > 0) {
        const x = L.left + shift + L.pw * (scan * 1.6 - 0.3),
          y = L.h * 0.43;
        const light = c.createRadialGradient(x, y, 0, x, y, L.pw * 0.48);
        light.addColorStop(0, "rgba(255,244,225,.085)");
        light.addColorStop(1, "rgba(255,244,225,0)");
        c.globalAlpha = Math.sin(Math.PI * scan);
        c.fillStyle = light;
        c.fillRect(0, 0, L.w, L.h);
      }
      c.globalAlpha = 1;
    }
    document.fonts
      .load("700 80px Oswald")
      .then(() => {
        if (alive) prepare();
      })
      .catch(() => {
        if (alive) fallback();
      });
    cnv.addEventListener("contextlost", fallback);
    const changed = () => {
      if (mq.matches) fallback();
      else prepare();
    };
    const error = () => fallback();
    const ro = new ResizeObserver(prepare);
    ro.observe(st);
    ro.observe(portrait);
    im.addEventListener("load", prepare);
    im.addEventListener("error", error);
    mq.addEventListener("change", changed);
    window.addEventListener("resize", prepare);
    window.addEventListener("scroll", request, { passive: true });
    prepare();
    return () => {
      alive = false;
      cnv.removeEventListener("contextlost", fallback);
      cancelAnimationFrame(raf);
      ro.disconnect();
      im.removeEventListener("load", prepare);
      im.removeEventListener("error", error);
      mq.removeEventListener("change", changed);
      window.removeEventListener("resize", prepare);
      window.removeEventListener("scroll", request);
      delete host.dataset.morphIntro;
      host.style.removeProperty("--morph-header");
    };
  }, []);
  return (
    <div id="home" className="morph-track" ref={root}>
      <div className="morph-sticky" ref={sticky}>
        <div className="intro">
          <div>
            VAIBHAV VISWANATH
            <small>AI/ML SYSTEMS ENGINEER &amp; RESEARCHER</small>
          </div>
          <nav>
            <a href="./resume.pdf" target="_blank" rel="noreferrer">
              View résumé
            </a>
          </nav>
        </div>
        <div className="cue">Scroll to reveal</div>
        {children}
        <svg className="trace" aria-hidden="true">
          {[...firstPaths, ...paths].map((d, i) => (
            <path
              key={i}
              d={d}
              pathLength="1"
              strokeDasharray="1"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
        <canvas className="morph-particles" ref={canvas} aria-hidden="true" />
      </div>
    </div>
  );
}
