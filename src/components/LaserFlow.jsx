// src/components/PortfolioLoader.jsx
import { useEffect, useRef, useState } from 'react';

const STAGES = ['Discovery', 'Design', 'Build', 'Launch'];
const EXIT_MS = 800;

// Survives route changes, resets on a full page refresh.
let hasPlayed = false;

export default function PortfolioLoader({
  onComplete,
  minDisplayTime = 1800,
  maxDisplayTime = 6000,
}) {
  const [progress, setProgress] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(hasPlayed);
  const skipRef = useRef(false);
  const doneRef = useRef(onComplete);
  doneRef.current = onComplete;

  // Progress: creeps to 92% while loading, finishes once page and fonts are ready.
  useEffect(() => {
    if (gone || leaving) return;
    let ready = false;
    let frame;
    let value = 0;
    const start = performance.now();
    let last = start;

    const markPageLoaded = () => {
      (document.fonts?.ready ?? Promise.resolve()).then(() => {
        ready = true;
      });
    };
    if (document.readyState === 'complete') markPageLoaded();
    else window.addEventListener('load', markPageLoaded, { once: true });

    const tick = (now) => {
      const elapsed = now - start;
      const dt = Math.max(0, now - last);
      last = now;

      const finishing =
        skipRef.current ||
        elapsed >= maxDisplayTime ||
        (ready && elapsed >= minDisplayTime);
      const target = finishing ? 100 : 92 * (1 - Math.exp(-elapsed / 900));
      value += (target - value) * (1 - Math.exp(-dt / (finishing ? 110 : 250)));

      if (finishing && value > 99.4) {
        setProgress(100);
        setLeaving(true);
        return;
      }
      setProgress(value);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('load', markPageLoaded);
    };
  }, [gone, leaving, minDisplayTime, maxDisplayTime]);

  // Remove after the exit animation.
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => {
      hasPlayed = true;
      setGone(true);
      doneRef.current?.();
    }, EXIT_MS + 250);
    return () => clearTimeout(timer);
  }, [leaving]);

  // Lock scroll and allow Esc to skip.
  useEffect(() => {
    if (gone) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') skipRef.current = true;
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [gone]);

  if (gone) return null;

  const percent = Math.round(progress);
  const stage = Math.min(STAGES.length - 1, Math.floor(progress / 25));

  return (
    <div className={`pl ${leaving ? 'pl-leave' : ''}`}>
      <div className="pl-box">
        <div className="pl-logo" aria-hidden="true">
          <span className="pl-l">&lt;</span>
          <span className="pl-name">
            D<b>rev</b>
          </span>
          <span className="pl-r">/&gt;</span>
        </div>

        <div
          className="pl-track"
          role="progressbar"
          aria-label="Loading portfolio"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <div className="pl-fill" style={{ transform: `scaleX(${progress / 100})` }} />
        </div>

        <ol className="pl-stages" aria-hidden="true">
          {STAGES.map((name, i) => (
            <li key={name} className={i <= stage ? 'on' : ''}>
              {name}
            </li>
          ))}
        </ol>

        <div className="pl-status">
          <span>{percent === 100 ? 'Ready to ship' : 'Loading portfolio'}</span>
          <span className="pl-num">{percent}%</span>
        </div>
      </div>

      <button type="button" className="pl-skip" onClick={() => (skipRef.current = true)}>
        Skip intro
      </button>

      <style>{css}</style>
    </div>
  );
}

const css = `
.pl {
  position: fixed; inset: 0; z-index: 9999;
  display: grid; place-items: center; padding: 24px;
  color: #e7e9f5;
  background:
    radial-gradient(60% 50% at 80% 15%, rgba(139,92,246,.22), transparent 70%),
    radial-gradient(55% 45% at 15% 85%, rgba(59,130,246,.18), transparent 70%),
    #07060f;
  transition: transform ${EXIT_MS}ms cubic-bezier(.76,0,.24,1);
}
.pl::after {
  content: ''; position: absolute; left: 0; right: 0; top: 100%; height: 2px;
  background: linear-gradient(90deg, #3b82f6, #8b5cf6, #ec4899);
  box-shadow: 0 0 24px #8b5cf6;
}
.pl-leave { transform: translateY(-101%); }
.pl-box { width: min(420px, 100%); transition: opacity .3s, transform .5s; }
.pl-leave .pl-box { opacity: 0; transform: translateY(40px); }

.pl-logo {
  display: flex; justify-content: center; align-items: baseline;
  font-size: clamp(3rem, 13vw, 4.5rem); font-weight: 800;
  line-height: 1; margin-bottom: 48px;
}
.pl-l, .pl-r { color: #a78bfa; animation: pl-open-l .9s cubic-bezier(.2,.8,.2,1) both; }
.pl-r { animation-name: pl-open-r; }
.pl-name { animation: pl-reveal .8s .25s cubic-bezier(.2,.8,.2,1) both; }
.pl-name b {
  background: linear-gradient(90deg, #60a5fa, #a78bfa, #f472b6);
  -webkit-background-clip: text; background-clip: text; color: transparent;
}

.pl-track { height: 4px; border-radius: 4px; background: rgba(255,255,255,.08); overflow: hidden; }
.pl-fill {
  height: 100%; transform-origin: left;
  background: linear-gradient(90deg, #3b82f6, #8b5cf6 45%, #ec4899 75%, #2dd4bf);
}
.pl-stages {
  display: grid; grid-template-columns: repeat(4, 1fr);
  list-style: none; margin: 12px 0 0; padding: 0;
  font-size: .75rem; color: #555a75;
}
.pl-stages li { transition: color .4s; }
.pl-stages li:nth-child(2), .pl-stages li:nth-child(3) { text-align: center; }
.pl-stages li:last-child { text-align: right; }
.pl-stages li.on { color: #e7e9f5; }

.pl-status {
  display: flex; justify-content: space-between; margin-top: 32px;
  font-size: .875rem; color: #9aa0bd;
}
.pl-num { color: #e7e9f5; font-variant-numeric: tabular-nums; font-weight: 600; }

.pl-skip {
  position: absolute; bottom: calc(24px + env(safe-area-inset-bottom, 0px));
  background: none; border: 0; padding: 8px 12px; border-radius: 8px;
  color: #7c829f; font-size: .8125rem; cursor: pointer;
}
.pl-skip:hover { color: #fff; }
.pl-skip:focus-visible { outline: 2px solid #a78bfa; }

@keyframes pl-open-l { from { opacity: 0; transform: translateX(1.1em); } }
@keyframes pl-open-r { from { opacity: 0; transform: translateX(-1.1em); } }
@keyframes pl-reveal { from { opacity: 0; clip-path: inset(0 50%); } to { opacity: 1; clip-path: inset(0 0); } }

@media (prefers-reduced-motion: reduce) {
  .pl-l, .pl-r, .pl-name { animation: none; }
  .pl, .pl-box { transition: opacity .3s; }
  .pl-leave { transform: none; opacity: 0; }
}
`;