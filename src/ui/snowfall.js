/**
 * Lightweight animated snowfall background canvas
 */
export function startSnowfall(canvas, reducedMotion = false) {
  if (!canvas) return () => {};
  const ctx = canvas.getContext('2d');
  let animId = null;
  let stopped = false;

  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener('resize', resize);

  if (reducedMotion) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    return () => {
      window.removeEventListener('resize', resize);
    };
  }

  const flakes = Array.from({ length: 65 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: 1.5 + Math.random() * 2.5,
    vy: 0.4 + Math.random() * 1.1,
    vx: (Math.random() - 0.5) * 0.4,
  }));

  const tick = () => {
    if (stopped) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(244, 247, 251, 0.72)';
    for (const f of flakes) {
      ctx.fillRect(Math.round(f.x), Math.round(f.y), Math.ceil(f.r), Math.ceil(f.r));
      f.y += f.vy;
      f.x += f.vx;
      if (f.y > canvas.height) {
        f.y = -4;
        f.x = Math.random() * canvas.width;
      }
      if (f.x < 0) f.x = canvas.width;
      if (f.x > canvas.width) f.x = 0;
    }
    animId = requestAnimationFrame(tick);
  };
  tick();

  return () => {
    stopped = true;
    if (animId) cancelAnimationFrame(animId);
    window.removeEventListener('resize', resize);
  };
}
