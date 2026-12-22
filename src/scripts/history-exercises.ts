import { drawX, drawY, drawing, force, hall, length, revisionA, revisionB, type HallInput } from '../lib/hall';

// The large figure and its short explanation share one element, so a change is announced once.
function setAnswer(element: HTMLElement, figure: string, explanation: string) {
  element.querySelector('strong')!.textContent = figure;
  element.querySelector('span')!.textContent = explanation;
}

function updateElevation(svg: SVGSVGElement, input: HallInput) {
  const model = hall(input);
  const points = model.joints.map(([x, y]) => [drawX(x), drawY(y)]);
  model.schedule.forEach(member => {
    const [a, b] = member.ends.map(index => points[index - 1]);
    svg.querySelectorAll(`[data-member="${member.id}"] line`).forEach(line => {
      for (const [key, value] of Object.entries({ x1: a[0], y1: a[1], x2: b[0], y2: b[1] })) {
        line.setAttribute(key, String(value));
      }
    });
  });
  points.forEach(([x, y], index) => svg.querySelector(`[data-joint="${index + 1}"]`)?.setAttribute('transform', `translate(${x} ${y})`));
  const [[left], [ridge, top], [right, floor]] = points;
  svg.querySelector('[data-centre]')?.setAttribute('d', `M${ridge} 20V159`);
  svg.querySelector('[data-load]')?.setAttribute('d', `M${ridge} 26V${top - 9}m-4-5 4 5 4-5`);
  svg.querySelector('[data-load-text]')?.setAttribute('x', String(ridge + 10));
  svg.querySelector('[data-dim]')?.setAttribute('d', `M${left} 155H${right}m0-4v8M${left} 151v8M${ridge} 151v8`);
  const span = svg.querySelector('[data-span-text]');
  span?.setAttribute('x', String(ridge));
  if (span) span.textContent = `${input.spanM} m`;
  svg.querySelectorAll('[data-half-text]').forEach((half, side) => {
    half.setAttribute('x', String(side === 0 ? (left + ridge) / 2 : (ridge + right) / 2));
    half.textContent = `${model.run} m`;
  });
  svg.querySelector('[data-hall-drag]')?.setAttribute('transform', `translate(${right} ${floor})`);
  const mark = svg.querySelector('[data-mark]');
  mark?.setAttribute('x', String((left + ridge) / 2 - 30));
  const memberCentre = [(left + ridge) / 2, (floor + top) / 2];
  mark?.setAttribute('y', String(memberCentre[1] - 14));
  svg.querySelector('[data-mark-leader]')?.setAttribute('d',
    `M${memberCentre[0] - 8} ${memberCentre[1] - 11}l6 9`);
  svg.setAttribute('aria-label', `Hall elevation. Span ${input.spanM} metres, rise ${input.riseM} metres, ridge centred.`);
}

function setupForce(scene: HTMLElement) {
  const measure = scene.querySelector<HTMLButtonElement>('[data-measure]')!;
  const answer = scene.querySelector<HTMLElement>('[data-force-answer]')!;
  const { tie } = hall(revisionA);
  measure.addEventListener('click', () => {
    scene.removeAttribute('data-measured');
    const show = () => scene.setAttribute('data-measured', '');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) show();
    // Return the ruler to the desk first, so measuring again is visible.
    else { void scene.offsetWidth; window.setTimeout(show, measure.dataset.used === undefined ? 0 : 320); }
    measure.dataset.used = '';
    setAnswer(answer, `${tie} kN`, `${tie / 2} divisions × 2 kN, in tension`);
    measure.textContent = 'Measure again';
  });
  setAnswer(answer, '? kN', 'Hold the ruler against the red line');
  measure.hidden = false;
}

function setupAnalysis(scene: HTMLElement) {
  const buttons = [...scene.querySelectorAll<HTMLButtonElement>('[data-member-choice]')];
  const model = hall(revisionA);
  const caption = scene.querySelector<HTMLElement>('[data-member-caption]')!;
  const select = (id?: string) => {
    const member = model.schedule.find(option => option.id === id);
    if (!member) return;
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.memberChoice === id));
    for (const row of scene.querySelectorAll<HTMLElement>('[data-member-row]')) row.classList.toggle('is-selected', row.dataset.memberRow === id);
    for (const line of scene.querySelectorAll('[data-member]')) line.classList.toggle('is-selected', line.getAttribute('data-member') === id);
    for (const joint of scene.querySelectorAll('[data-joint]')) joint.classList.toggle('is-selected', member.ends.some(end => end === Number(joint.getAttribute('data-joint'))));
    setAnswer(caption, `${member.ends[0]} to ${member.ends[1]}`, `${member.name}, ${length(member.length)} m long`);
  };
  buttons.forEach(button => {
    button.addEventListener('click', () => select(button.dataset.memberChoice));
    button.hidden = false;
  });
  scene.querySelectorAll<HTMLElement>('[data-static-member]').forEach(cell => { cell.hidden = true; });
  scene.querySelectorAll('[data-member]').forEach(member => member.addEventListener('click', () => select(member.getAttribute('data-member') ?? undefined)));
}

function setupConstraints(scene: HTMLElement) {
  const range = scene.querySelector<HTMLInputElement>('#hall-width')!;
  const svg = scene.querySelector<SVGSVGElement>('[data-elevation]')!;
  const output = scene.querySelector<HTMLOutputElement>('#hall-width-readout')!;
  const update = () => {
    const spanM = range.valueAsNumber;
    updateElevation(svg, { ...revisionA, spanM });
    setAnswer(output, `${spanM / 2} + ${spanM / 2} = ${spanM} m`, 'The ridge stays in the middle');
    range.setAttribute('aria-valuetext', `${spanM} metres`);
  };
  range.addEventListener('input', update);
  scene.querySelector('[data-reset-width]')!.addEventListener('click', () => {
    range.value = String(revisionA.spanM);
    update();
  });
  const handle = svg.querySelector<SVGGElement>('[data-hall-drag]')!;
  handle.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    handle.setPointerCapture(event.pointerId);
  });
  handle.addEventListener('pointermove', event => {
    if (!handle.hasPointerCapture(event.pointerId)) return;
    const transform = svg.getScreenCTM();
    if (!transform) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(transform.inverse());
    const metres = Math.round((point.x - drawing.left) / drawing.scale);
    range.value = String(Math.min(Number(range.max), Math.max(Number(range.min), metres)));
    update();
  });
  scene.querySelector<HTMLElement>('[data-width-controls]')!.hidden = false;
  scene.dataset.interactive = '';
  // The outline becomes the hall we started from, and shows once the wall moves.
  const { joints: [left, ridge, right] } = hall(revisionA);
  svg.querySelector('[data-preview]')!.setAttribute('d', `M${drawX(left[0])} ${drawY(left[1])} L${drawX(ridge[0])} ${drawY(ridge[1])} ${drawX(right[0])} ${drawY(right[1])} V155`);
  scene.querySelector('[data-preview-note]')!.textContent = 'Left wall fixed. Ridge height 5 m. Dashed outline shows the 20 m hall.';
  update();
}

function setupSpreadsheet(scene: HTMLElement) {
  const a = hall(revisionA);
  const b = hall(revisionB);
  const controls = scene.querySelector<HTMLElement>('[data-revision-controls]')!;
  const rows = [...scene.querySelectorAll<HTMLElement>('[data-sheet-row]')];
  const heading = scene.querySelector<HTMLElement>('[data-sheet-heading]')!;
  const substitution = scene.querySelector<HTMLElement>('[data-substitution]')!;
  const feedback = scene.querySelector<HTMLElement>('[data-spreadsheet-feedback]')!;
  const update = (revision: 'A' | 'B') => {
    const model = revision === 'A' ? a : b;
    scene.dataset.revision = revision;
    heading.textContent = `Rev ${revision}`;
    for (const row of rows) {
      const key = row.dataset.sheetRow as 'spanM' | 'riseM' | 'loadKN' | 'rafter' | 'tie';
      const print = key === 'rafter' ? length : key === 'tie' ? force : String;
      row.querySelector('[data-sheet-value]')!.textContent = print(model[key]);
      row.querySelector('[data-sheet-delta]')!.textContent = revision === 'B' && b[key] !== a[key] ? `+${print(b[key] - a[key])}` : '–';
    }
    substitution.textContent = `${model.loadKN} × ${model.spanM} ÷ (4 × ${model.riseM}) = ${force(model.tie)} kN`;
    feedback.textContent = revision === 'A' ? 'The architect wants 24 m. Switch to B and watch the tie.' :
      `The architect chooses B. The hall will span 24 m, and the tie pulls ${Math.round((b.tie / a.tie - 1) * 100)}% harder.`;
  };
  controls.addEventListener('change', event => {
    const value = (event.target as HTMLInputElement).value;
    if (value === 'A' || value === 'B') update(value);
  });
  controls.hidden = false;
  scene.querySelector('[data-sheet-change]')!.textContent = 'Change';
  update(controls.querySelector<HTMLInputElement>(':checked')?.value === 'B' ? 'B' : 'A');
}

function setupFabrication(scene: HTMLElement) {
  const options = scene.querySelector<HTMLElement>('[data-profile-controls]')!;
  const svg = scene.querySelector<SVGSVGElement>('[data-elevation]')!;
  const feedback = scene.querySelector<HTMLElement>('[data-profile-feedback]')!;
  const title = scene.querySelector<HTMLElement>('[data-profile-title]')!;
  const mark = scene.querySelector<HTMLButtonElement>('[data-find-rafter]')!;
  const update = (riseM: number, announce = false) => {
    const input = { ...revisionB, riseM };
    const model = hall(input);
    updateElevation(svg, input);
    title.textContent = riseM === revisionB.riseM ? 'Hall study · Revision B' : `Hall study · ${riseM} m rise`;
    for (const member of model.schedule) {
      scene.querySelector(`[data-part="${member.mark}"] [data-part-length]`)!.textContent = `${length(member.length)} m`;
    }
    scene.querySelector('[data-rafter-length]')!.textContent = `${length(model.rafter)} m`;
    if (announce) feedback.textContent = `${riseM} metre rise. Rafter centreline length ${length(model.rafter)} metres. Tie remains 24 metres.`;
  };
  options.addEventListener('change', event => update(Number((event.target as HTMLInputElement).value), true));
  mark.addEventListener('click', () => {
    const selected = mark.getAttribute('aria-pressed') !== 'true';
    mark.setAttribute('aria-pressed', String(selected));
    scene.querySelector('[data-part="R-01"]')?.classList.toggle('is-selected', selected);
    svg.querySelector('[data-member="01"]')?.classList.toggle('is-selected', selected);
    if (selected) feedback.textContent = 'R-01 is the left rafter, between joints one and two.';
  });
  options.hidden = false;
  mark.hidden = false;
  scene.querySelector<HTMLElement>('[data-static-profiles]')!.hidden = true;
  update(Number(options.querySelector<HTMLInputElement>(':checked')?.value ?? revisionB.riseM));
}

function setupCheck(scene: HTMLElement) {
  const options = scene.querySelector<HTMLElement>('[data-check-options]')!;
  const feedback = scene.querySelector<HTMLElement>('[data-check-feedback]')!;
  const reset = scene.querySelector<HTMLButtonElement>('[data-check-reset]')!;
  const buttons = [...scene.querySelectorAll<HTMLButtonElement>('[data-check-input]')];
  for (const button of buttons) button.addEventListener('click', () => {
    const choice = button.dataset.checkInput;
    for (const option of buttons) option.setAttribute('aria-pressed', String(option === button));
    const solved = choice === 'Span';
    scene.toggleAttribute('data-solved', solved);
    reset.hidden = !solved;
    feedback.textContent = solved ? 'You found it. The brief says 24\u00a0m. The draft uses 20\u00a0m.' :
      choice === 'Rise' ? 'Both sheets have a rise of 5 m. Try another input.' :
        'Both sheets show a 12 kN ridge load. Try another input.';
  });
  reset.addEventListener('click', () => {
    scene.removeAttribute('data-solved');
    for (const button of buttons) button.setAttribute('aria-pressed', 'false');
    feedback.textContent = '';
    buttons[0].focus();
    reset.hidden = true;
  });
  options.hidden = false;
}

export function setupHistoryExercises() {
  const setup = { forces: setupForce, analysis: setupAnalysis, constraints: setupConstraints, spreadsheet: setupSpreadsheet, fabrication: setupFabrication, check: setupCheck };
  for (const [key, initialise] of Object.entries(setup)) {
    const exercise = document.querySelector<HTMLElement>(`[data-exercise="${key}"]`);
    if (exercise) initialise(exercise);
  }
}
