
import React, { useEffect, useRef } from 'react';
import './PriyontorLoadingScreen.css';

type PriyontorLoadingScreenProps = {
  onComplete: () => void;
};

const LOGO_SRC = 'assets/loadsrceen.png';

export function PriyontorLoadingScreen({
  onComplete,
}: PriyontorLoadingScreenProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLBElement>(null);
  const percentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const mandala = host.querySelector<SVGGElement>('#mandala');
    const dots = host.querySelector<SVGGElement>('#dots');

    if (!mandala || !dots) return;

    const ns = 'http://www.w3.org/2000/svg';

    // MANDALA PETAL ANIMATION
    const rings: [number, number, number, number][] = [
      [0, 62, 9, 17],
      [58, 52, 13, 15],
      [104, 46, 17, 12.5],
      [146, 42, 23, 10],
      [184, 34, 29, 8],
    ];

    rings.forEach(([radius, height, count, width], ringIndex) => {
      for (let k = 0; k < count; k++) {
        const angle =
          -84 + 168 * (count === 1 ? 0.5 : k / (count - 1));

        const radians = (angle * Math.PI) / 180;
        const x = Math.sin(radians) * radius;
        const y = Math.cos(radians) * radius + 4;

        const petal = document.createElementNS(ns, 'path');

        petal.setAttribute(
          'd',
          `M0,0 C${-width},${height * 0.35} ${
            -width * 0.55
          },${height * 0.8} 0,${height} C${width * 0.55},${
            height * 0.8
          } ${width},${height * 0.35} 0,0Z`
        );

        petal.setAttribute(
          'transform',
          `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${-angle})`
        );

        petal.setAttribute('class', 'draw');

        petal.style.animationDelay =
          `${0.5 + ringIndex * 0.35 + k * 0.03}s`;

        mandala.appendChild(petal);

        if (height > 40) {
          const vein = document.createElementNS(ns, 'path');

          vein.setAttribute(
            'd',
            `M0,${height * 0.18} L0,${height * 0.68}`
          );

          vein.setAttribute(
            'transform',
            petal.getAttribute('transform') || ''
          );

          vein.setAttribute('class', 'draw');
          vein.style.opacity = '0.55';

          vein.style.animationDelay =
            `${0.9 + ringIndex * 0.35 + k * 0.03}s`;

          mandala.appendChild(vein);
        }
      }
    });

    // DECORATIVE DOTS
    let dotIndex = 0;

    const addDot = (x: number, y: number) => {
      const circle = document.createElementNS(ns, 'circle');

      circle.setAttribute('cx', String(x));
      circle.setAttribute('cy', String(y));
      circle.setAttribute('r', '1.7');

      circle.style.animationDelay = `${1 + dotIndex * 0.025}s`;

      dots.appendChild(circle);
      dotIndex++;
    };

    for (let t = 0; t <= 1; t += 0.05) {
      addDot(-60 * t, -48 + 44 * t - 14 * Math.sin(t * 3.1));
      addDot(60 * t, -48 + 44 * t - 14 * Math.sin(t * 3.1));
    }

    for (let t = 0; t <= 1; t += 0.045) {
      const x = -60 - 190 * t;
      const y = -14 + 12 * t * t - 26 * Math.sin(t * 1.5) + 18 * t;

      addDot(x, y);
      addDot(-x, y);
    }

    // FLOATING SPARKLES
    const sparklePositions: [number, number, number][] = [
      [18, 22, 16],
      [82, 18, 14],
      [50, 12, 12],
      [12, 70, 18],
      [88, 64, 16],
      [34, 86, 12],
      [66, 82, 14],
      [24, 40, 10],
      [76, 38, 10],
    ];

    sparklePositions.forEach(([left, top, size], index) => {
      const sparkle = document.createElement('div');

      sparkle.className = 'sp';

      sparkle.style.cssText = `
        left:${left}%;
        top:${top}%;
        --s:${size}px;
        --d:${2.4 + (index % 4) * 0.6}s;
        --t:${index * 0.55}s;
      `;

      sparkle.innerHTML = '<i></i>';
      host.appendChild(sparkle);
    });

    // LOADING PROGRESS
    const startedAt = performance.now();

    let animationFrame = 0;

    const updateProgress = (now: number) => {
      const progress = Math.min((now - startedAt) / 4000, 1);

      if (fillRef.current) {
        fillRef.current.style.width = `${progress * 100}%`;
      }

      if (percentRef.current) {
        percentRef.current.textContent =
          `${Math.round(progress * 100)}%`;
      }

      if (progress < 1) {
        animationFrame =
          window.requestAnimationFrame(updateProgress);
      }
    };

    animationFrame =
      window.requestAnimationFrame(updateProgress);

    const timeout = window.setTimeout(onComplete, 4000);

    return () => {
      window.clearTimeout(timeout);
      window.cancelAnimationFrame(animationFrame);

      sparklePositions.forEach(() => {
        const sparkles = host.querySelectorAll('.sp');
        sparkles.forEach((sparkle) => sparkle.remove());
      });
    };
  }, [onComplete]);

  return (
    <div className="priyontor-loader-root">
      <div
        id="loader"
        ref={hostRef}
        role="status"
        aria-live="polite"
        aria-label="Loading Priyontor website"
      >
        {/* BACKGROUND */}
        <div className="loader-background" aria-hidden="true" />

        {/* TOP: GOLDEN MANDALA */}
        <div className="loader-top">
          <svg
            className="orn"
            viewBox="-300 -70 600 330"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id="g"
                x1="0"
                y1="0"
                x2="1"
                y2="1"
              >
                <stop offset="0" stopColor="#f6dd9c" />
                <stop offset=".5" stopColor="#c9a15a" />
                <stop offset="1" stopColor="#8f6a2c" />
              </linearGradient>
            </defs>

            <path
              className="fan"
              d="
                M-300,60
                Q-250,0 -150,-4
                L-60,-4
                L0,-48
                L60,-4
                L150,-4
                Q250,0 300,60
                L300,330
                L-300,330Z
              "
            />

            <g className="dotring" id="dots" />

            <g id="mandala" transform="translate(0,0)" />
          </svg>
        </div>

        {/* MIDDLE: DECORATIVE SPACE */}
        <div className="loader-middle" aria-hidden="true">
          <div
            className="sp apex"
            style={{
              left: '50%',
              bottom: 0,
              '--d': '2.6s',
              '--t': '1.4s',
            } as React.CSSProperties}
          >
            <i />
          </div>
        </div>

        {/* BOTTOM: LOGO AND LOADING */}
        <div className="loader-bottom">

          {/* BRAND LOGO */}
          <div className="logo">
            <img
              src={LOGO_SRC}
              alt="Priyontor"
            />
          </div>

          {/* LOADING PROGRESS */}
          <div className="meta">
            <div className="t">Loading</div>

            <div
              className="bar"
              role="progressbar"
              aria-label="Website loading progress"
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <b ref={fillRef} />
            </div>

            <div
              className="pct"
              ref={percentRef}
            >
              0%
            </div>
          </div>

          <div className="loader-footer-text">
            PRIYONTOR · ATELIER · HERITAGE
          </div>

        </div>
      </div>
    </div>
  );
}
