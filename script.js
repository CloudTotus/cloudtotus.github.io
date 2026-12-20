/* CloudTotus preview interactions.
   The contact form submission (reCAPTCHA v3, then GET to the n8n webhook)
   works exactly as on the current site. */

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Before / after compare ---------- */
(() => {
  const root = document.querySelector('[data-compare]');
  if (!root) return;
  const stage = root.querySelector('[data-stage]');
  const range = root.querySelector('input[type="range"]');

  const set = (v) => {
    const value = Math.max(0, Math.min(100, v));
    range.value = Math.round(value);
    stage.style.setProperty('--cut', value + '%');
  };
  range.addEventListener('input', () => set(+range.value));

  const fromPointer = (e) => {
    const r = stage.getBoundingClientRect();
    set(((e.clientX - r.left) / r.width) * 100);
  };
  stage.addEventListener('pointerdown', (e) => {
    stage.setPointerCapture(e.pointerId);
    fromPointer(e);
    intro.stop();
  });
  stage.addEventListener('pointermove', (e) => {
    if (stage.hasPointerCapture(e.pointerId)) fromPointer(e);
  });

  // One short sweep on first view so people see it moves. Stops on any input.
  const intro = {
    frame: 0,
    stop() { cancelAnimationFrame(this.frame); this.frame = 0; },
    run() {
      if (reduced) return;
      const keys = [50, 22, 78, 50];
      const each = 650;
      const start = performance.now();
      const ease = (t) => t * t * (3 - 2 * t);
      const tick = (now) => {
        const t = (now - start) / each;
        const i = Math.floor(t);
        if (i >= keys.length - 1) { set(50); this.frame = 0; return; }
        set(keys[i] + (keys[i + 1] - keys[i]) * ease(t - i));
        this.frame = requestAnimationFrame(tick);
      };
      this.frame = requestAnimationFrame(tick);
    }
  };
  range.addEventListener('pointerdown', () => intro.stop());
  range.addEventListener('keydown', () => intro.stop());

  const io = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) { setTimeout(() => intro.run(), 500); io.disconnect(); }
  }, { threshold: 0.5 });
  io.observe(stage);
  set(50);
})();

/* ---------- Topics: problem links and form chips ---------- */
const topicNames = { devops: 'DevOps', cloud: 'Cloud Infrastructure', cost: 'Cost Management', ai: 'AI Services' };
(() => {
  const chips = [...document.querySelectorAll('.topic[data-topic]')];
  const msg = document.getElementById('message');
  if (!chips.length || !msg) return;

  function writeTopics() {
    const chosen = chips.filter((c) => c.getAttribute('aria-pressed') === 'true').map((c) => topicNames[c.dataset.topic]);
    const rest = msg.value.replace(/^Topic: .*\n*/, '');
    msg.value = chosen.length ? 'Topic: ' + chosen.join(', ') + '\n' + rest : rest;
  }
  chips.forEach((c) => c.addEventListener('click', () => {
    c.setAttribute('aria-pressed', String(c.getAttribute('aria-pressed') !== 'true'));
    writeTopics();
  }));

  // "Start with the problem you have" links select the matching chip.
  document.querySelectorAll('.problem[data-topic]').forEach((link) => link.addEventListener('click', () => {
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.topic === link.dataset.topic)));
    writeTopics();
    setTimeout(() => msg.focus({ preventScroll: true }), 600);
  }));
})();

/* ---------- Two-step form ---------- */
const form = document.getElementById('contact-form');
const steps = [...form.querySelectorAll('fieldset.step')];
const stepLabel = form.querySelector('[data-step-label]');
const stepFill = form.querySelector('[data-step-fill]');
const errorBox = form.querySelector('[data-error]');

function checkStep(step) {
  const fields = [...step.querySelectorAll('input, select, textarea')];
  let first = null;
  fields.forEach((f) => {
    const ok = f.checkValidity();
    f.setAttribute('aria-invalid', String(!ok));
    if (!ok && !first) first = f;
  });
  if (first) { first.reportValidity(); first.focus(); return false; }
  return true;
}
function goTo(n) {
  steps.forEach((s, i) => { s.hidden = i !== n; });
  steps[n].classList.remove('step-in'); void steps[n].offsetWidth; steps[n].classList.add('step-in');
  stepLabel.textContent = 'Step ' + (n + 1) + ' of 2';
  stepFill.style.width = n ? '100%' : '50%';
  steps[n].querySelector('input, textarea').focus({ preventScroll: true });
  form.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
}
form.querySelector('[data-next]').addEventListener('click', () => { if (checkStep(steps[0])) goTo(1); });
form.querySelector('[data-back]').addEventListener('click', () => goTo(0));
form.addEventListener('input', (e) => { if (e.target.getAttribute('aria-invalid') === 'true' && e.target.checkValidity()) e.target.setAttribute('aria-invalid', 'false'); });
form.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.tagName === 'INPUT') {
    e.preventDefault();
    if (!steps[0].hidden) form.querySelector('[data-next]').click(); else submitForm();
  }
});

/* ---------- Sticky phone CTA ---------- */
(() => {
  const cta = document.querySelector('[data-sticky-cta]');
  const hero = document.querySelector('.opening');
  const contact = document.getElementById('contact');
  if (!cta || !('IntersectionObserver' in window)) return;
  let heroVisible = true, contactVisible = false;
  const update = () => cta.classList.toggle('show', !heroVisible && !contactVisible);
  new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; update(); }).observe(hero);
  new IntersectionObserver(([e]) => { contactVisible = e.isIntersecting; update(); }, { threshold: 0.05 }).observe(contact);
})();

/* ---------- What we do: scroll story ---------- */
function playDemo(root) {
  const demo = root && root.querySelector('.demo');
  if (!demo) return;
  demo.classList.remove('play');
  void demo.offsetWidth;
  demo.classList.add('play');
  const typer = demo.querySelector('[data-type]');
  if (typer) {
    clearInterval(typer._t);
    const full = typer.dataset.type;
    if (reduced) { typer.textContent = full; return; }
    typer.textContent = '';
    let n = 0;
    setTimeout(() => {
      typer._t = setInterval(() => {
        n += 2;
        typer.textContent = full.slice(0, n);
        if (n >= full.length) clearInterval(typer._t);
      }, 28);
    }, 700);
  }
}

(() => {
  const story = document.querySelector('[data-story]');
  if (!story) return;
  const pin = story.querySelector('.story-pin');
  const steps = [...story.querySelectorAll('.story-step')];
  const names = [...story.querySelectorAll('.story-name')];
  const demosEl = [...story.querySelectorAll('.story-demo')];
  const dots = [...story.querySelectorAll('.story-dots li')];
  const wide = matchMedia('(min-width: 961px)');
  let current = -1, frame = 0, played = false;

  function show(i) {
    if (i === current) return;
    current = i;
    [names, demosEl, dots].forEach((list) => list.forEach((el, j) => el.toggleAttribute('data-on', i === j)));
    steps.forEach((el, j) => {
      el.toggleAttribute('data-on', i === j);
      el.toggleAttribute('data-past', j < i);
    });
    playDemo(demosEl[i]);
  }
  // Progress through the pinned stretch picks the service: four equal parts.
  function update() {
    frame = 0;
    if (!wide.matches) return;
    const top = parseFloat(getComputedStyle(pin).top) || 0;
    const r = story.getBoundingClientRect();
    if (!played && r.top > innerHeight) return;
    played = true;
    const travel = r.height - pin.offsetHeight;
    const p = travel > 0 ? Math.min(1, Math.max(0, (top - r.top) / travel)) : 0;
    const raw = p * steps.length;
    let next = Math.min(steps.length - 1, Math.floor(raw));
    // Small dead band at each boundary so stopping on it doesn't flicker.
    if (current >= 0 && Math.abs(raw - Math.round(raw)) < 0.06 && Math.abs(next - current) === 1) next = current;
    show(next);
  }
  const measure = () => story.style.setProperty('--pin-h', pin.offsetHeight + 'px');
  const request = () => { if (!frame) frame = requestAnimationFrame(update); };
  measure();
  update();
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', () => { measure(); request(); });
})();

// "Talk to us about X" uses the same behavior as the problem links.
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-ask-topic]');
  if (!a) return;
  const link = document.querySelector('.problem[data-topic="' + a.dataset.askTopic + '"]');
  if (link) { e.preventDefault(); link.click(); }
});

/* ---------- Draw the process line and run the pipeline bars once ---------- */
(() => {
  const targets = [document.querySelector('[data-route]'), document.querySelector('.versus')].filter(Boolean);
  if (!('IntersectionObserver' in window) || reduced) {
    targets.forEach((t) => t.classList.add(t.matches('[data-route]') ? 'drawn' : 'in'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add(e.target.matches('[data-route]') ? 'drawn' : 'in');
      io.unobserve(e.target);
    });
  }, { threshold: 0.4 });
  targets.forEach((t) => io.observe(t));
})();

/* ---------- Privacy dialog ---------- */
const privacy = document.getElementById('privacy-modal');
function showPrivacy() { privacy.showModal(); }
function closePrivacy() { privacy.close(); }
privacy.addEventListener('click', (e) => { if (e.target === privacy) closePrivacy(); });
window.showPrivacy = showPrivacy;
window.closePrivacy = closePrivacy;

/* ---------- Contact form submission (unchanged behavior) ----------
   Same as the current site: reCAPTCHA v3, then GET to the n8n webhook. */
function submitForm() {
  if (!checkStep(steps[0])) { goTo(0); return; }
  if (!checkStep(steps[1])) return;
  const send = form.querySelector('[data-send]');
  send.setAttribute('aria-busy', 'true');
  send.textContent = 'Sending...';
  errorBox.hidden = true;
  const fail = () => {
    send.removeAttribute('aria-busy');
    send.textContent = 'Send message';
    errorBox.textContent = 'We could not send your message. Check your connection and try again.';
    errorBox.hidden = false;
  };
  if (typeof grecaptcha === 'undefined') { fail(); return; }
  grecaptcha.ready(function () {
    grecaptcha
      .execute('6LeBPdgrAAAAAGH4s-DRmxTmsozkCmHpmvVYsAQH', { action: 'submit' })
      .then(function () { form.submit(); }, fail);
  });
}
window.submitForm = submitForm;

function onSubmit() {
  form.submit();
}
window.onSubmit = onSubmit;
