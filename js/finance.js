(function () {
  const pv = (x, r, n) => x / (1 + r) ** n;
  const fv = (x, r, n) => x * (1 + r) ** n;

  const npv = (c, flows, r) =>
    flows.reduce((a, x, i) => a + pv(x, r, i + 1), -c);

  const bestMix = (projects, budget, r) => {
    let best = { names: [], cost: 0, value: 0 };

    for (let mask = 0; mask < 2 ** projects.length; mask++) {
      const ps = projects.filter((p, i) => mask & (1 << i));

      const cost = ps.reduce((a, p) => a + p.cost, 0);
      const value = ps.reduce(
        (a, p) => a + npv(p.cost, p.flows, r), 0
      );

      if (
        cost <= budget + Number.EPSILON * Math.max(1, budget) &&
        (
          value > best.value + 1e-9 ||
          (
            Math.abs(value - best.value) < 1e-9 &&
            cost < best.cost
          )
        )
      ) {
        best = {
          names: ps.map(p => p.name),
          cost,
          value
        };
      }
    }

    return best;
  };

  const rounded = value => Math.sign(value) *
    Math.round((Math.abs(value) + Math.abs(value) * Number.EPSILON) * 100) / 100;

  const answerMatches = (guess, expected) =>
    Number.isFinite(guess) && rounded(guess) === rounded(expected);

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { pv, fv, npv, bestMix, answerMatches };
    return;
  }

  const $ = id => document.getElementById(id);

  const text = (id, x) => {
    $(id).textContent = x;
  };

  const money = x =>
    `${rounded(x) < 0 ? '−' : ''}$${Math.abs(rounded(x)).toFixed(2)}M`;

  function row(id, values) {
    const tr = document.createElement('tr');

    for (const x of values) {
      const td = document.createElement('td');
      td.textContent = x;
      tr.append(td);
    }

    $(id).append(tr);
  }

  function chart(id, points) {
    const max = Math.max(...points.map(point => Math.abs(point.value)));
    $(id).replaceChildren();
    for (const { label, value } of points) {
      const line = document.createElement('div');
      const track = document.createElement('span');
      const bar = document.createElement('i');
      const amount = document.createElement('span');
      line.className = 'plot-row';
      track.className = 'track';
      track.setAttribute('aria-hidden', 'true');
      bar.className = value < 0 ? 'outflow' : 'inflow';
      bar.style.width = (max ? Math.abs(value) / max * 50 : 0) + '%';
      amount.textContent = money(value);
      track.append(bar);
      line.append(label, track, amount);
      $(id).append(line);
    }
  }

  if ($('lab')) {
    const presets = [
      { name: 'Driver simulator', cost: 10, rate: 10, flows: [3, 3, 3, 3, 3] },
      { name: 'Pit equipment', cost: 7, rate: 8, flows: [1, 2, 3, 4] },
      { name: 'Temporary test facility', cost: 5, rate: 12, flows: [4, 4, -3] }
    ];
    const form = $('lab');
    let draft;
    for (const preset of presets) $('preset').add(new Option(preset.name));

    function fields() {
      const years = $('years').valueAsNumber;
      if (!$('years').validity.valid) return;
      $('flows').replaceChildren();
      for (let i = 0; i < years; i++) {
        const label = document.createElement('label');
        const input = document.createElement('input');
        label.textContent = 'Year ' + (i + 1);
        input.type = 'number';
        input.min = -1000;
        input.max = 1000;
        input.step = 'any';
        input.required = true;
        input.dataset.flow = i;
        input.value = draft[i] ?? 0;
        label.append(input);
        $('flows').append(label);
      }
    }

    function update() {
      const invalid = form.querySelector('input:invalid');
      $('lab-detail').hidden = Boolean(invalid);
      if (invalid) {
        const label = invalid.labels[0].textContent.trim();
        text('lab-error', `${label}: enter ${invalid.id === 'years' ? 'a whole number' : 'a number'} from ${invalid.min} to ${invalid.max}.`);
        text('npv', '—');
        text('decision', '');
        return;
      }
      const cost = $('cost').valueAsNumber;
      const percent = $('rate').valueAsNumber;
      const rate = percent / 100;
      const flows = Array.from($('flows').querySelectorAll('input'), input => input.valueAsNumber);
      const result = npv(cost, flows, rate);
      const timeline = [-cost, ...flows];
      text('lab-error', '');
      text('npv', money(result));
      const precision = Number.EPSILON * Math.max(cost, ...flows.map(Math.abs)) * timeline.length;
      const sign = Math.abs(result) <= precision ? 0 : Math.sign(result);
      $('npv').className = sign < 0 ? 'negative' : sign > 0 ? 'positive' : '';
      text('decision', sign > 0 ? 'The project adds value at this rate.' : sign < 0 ? 'The project costs more than its future cash flows are worth today.' : 'The project breaks even at this rate.');
      chart('bars', timeline.map((value, year) => ({ label: 'Y' + year, value })));
      $('cash-table').replaceChildren();
      timeline.forEach((value, year) => row('cash-table', [year, money(value), money(pv(value, rate, year))]));
      const futureFlowsToday = npv(0, flows, rate);
      text('formula', `Future cash flows are worth ${money(futureFlowsToday)} today. Subtract the ${money(cost)} upfront cost to get ${money(result)} NPV. Values shown are rounded.`);
      const rates = new Set([Math.max(0, percent - 5), percent, Math.min(100, percent + 5)]);
      chart('sensitivity', Array.from(rates, p => ({
        label: p.toLocaleString('en-US', { maximumSignificantDigits: 6 }) + '%',
        value: npv(cost, flows, p / 100)
      })));
    }

    function loadPreset() {
      const preset = presets[$('preset').selectedIndex];
      draft = preset.flows.slice();
      $('cost').value = preset.cost;
      $('rate').value = preset.rate;
      $('years').value = draft.length;
      fields();
      update();
    }

    form.addEventListener('input', ({ target }) => {
      if (target.id === 'preset') return;
      if (target.dataset.flow !== undefined) draft[target.dataset.flow] = target.value;
      if (target.id === 'years') fields();
      update();
    });
    $('preset').addEventListener('change', loadPreset);
    form.addEventListener('submit', event => event.preventDefault());
    form.addEventListener('reset', event => {
      event.preventDefault();
      loadPreset();
    });
    loadPreset();
  }

  if ($('projects')) {
    const rate = .1;
    const projects = [
      ['Driver simulator', 9, 3],
      ['Factory equipment', 12, 4.5],
      ['Telemetry systems', 7, 2.4],
      ['Logistics upgrade', 5, 1]
    ].map(([name, cost, annual]) => ({ name, cost, flows: Array(4).fill(annual) }));

    projects.forEach((project, i) => {
      const card = document.createElement('label');
      const input = document.createElement('input');
      const name = document.createElement('strong');
      const metrics = document.createElement('span');
      card.className = 'project';
      input.type = 'checkbox';
      input.value = i;
      name.textContent = project.name;
      metrics.className = 'project-data';
      for (const [title, value] of [['Cost', project.cost], ['Annual flow', project.flows[0]], ['NPV', npv(project.cost, project.flows, rate)]]) {
        const item = document.createElement('span');
        const amount = document.createElement('b');
        amount.textContent = money(value);
        item.append(title, amount);
        metrics.append(item);
      }
      card.append(input, name, metrics);
      $('projects').append(card);
    });

    function selection() {
      const selected = Array.from($('projects').querySelectorAll(':checked'), input => projects[input.value]);
      return {
        budget: $('budget').valueAsNumber,
        cost: selected.reduce((sum, p) => sum + p.cost, 0),
        value: selected.reduce((sum, p) => sum + npv(p.cost, p.flows, rate), 0)
      };
    }

    function update() {
      const { budget, cost, value } = selection();
      const valid = $('budget').validity.valid;
      text('best', '');
      text('used', money(cost));
      text('total', money(value));
      text('remaining', valid ? money(budget - cost) : '—');
      $('remaining').className = valid && cost > budget ? 'negative' : '';
      $('optimize').disabled = !valid;
      $('usage').max = budget > 0 ? budget : 1;
      $('usage').value = valid ? Math.min(cost, $('usage').max) : 0;
      $('usage').setAttribute('aria-valuetext', valid ? `${money(cost)} spent out of ${money(budget)}` : 'Enter a valid budget');
      text('budget-status', !valid ? 'Enter a budget from 0 to 60 million dollars.'
        : cost > budget ? `Over budget by ${money(cost - budget)}. Remove a project or increase the budget.`
        : cost === 0 ? 'No projects selected.' : 'This selection fits your budget.');
    }

    $('budget').addEventListener('input', update);
    $('projects').addEventListener('change', update);
    $('clear-projects').addEventListener('click', () => {
      $('projects').querySelectorAll('input').forEach(input => { input.checked = false; });
      update();
    });
    $('optimize').addEventListener('click', () => {
      const { budget, cost, value } = selection();
      const best = bestMix(projects, budget, rate);
      const comparison = cost > budget ? 'Your current selection exceeds the budget.'
        : Math.abs(value - best.value) < 1e-8 ? 'Your selection already earns this NPV.'
        : `This adds ${money(best.value - value)} more than your selection.`;
      text('best', `${best.names.join(' + ') || 'Choose no projects'}: ${money(best.cost)} spent for ${money(best.value)} NPV. ${comparison}`);
    });
    update();
  }

  if ($('quiz')) {
    const key = 'f1FinanceGarage.practice.v1';
    let records = { correct: 0, total: 0 };
    function loadRecord() {
      try {
        const saved = JSON.parse(localStorage.getItem(key));
        const valid = saved && Number.isSafeInteger(saved.total) && Number.isSafeInteger(saved.correct)
          && saved.correct >= 0 && saved.total >= saved.correct;
        records = valid ? saved : { correct: 0, total: 0 };
      } catch {
        text('storage-note', 'Your saved record could not be read. You can still practice.');
      }
    }

    window.addEventListener('storage', event => {
      if (event.key === key || event.key === null) {
        loadRecord();
        stats(false);
      }
    });

    function stats(save) {
      text('practice-score', `${records.correct} / ${records.total}`);
      if (!save) return;
      try {
        localStorage.setItem(key, JSON.stringify(records));
        text('storage-note', '');
      } catch {
        text('storage-note', 'Your record is available for this session only.');
      }
    }

    const topics = { pv: 'Present value', fv: 'Future value', npv: 'Net present value' };
    const randomInt = size => Math.floor(Math.random() * size);
    let previousPrompt = '';
    let question;
    let answered;

    function make(topic, amount, percent, years, cost) {
      const rate = percent / 100;
      const period = years === 1 ? '1 year' : years + ' years';
      const growth = `(1 + ${rate})^${years}`;
      if (topic === 'pv') return {
        prompt: `A sponsor will pay the team $${amount}M in ${period}. What is that payment worth today at ${percent}% a year?`,
        answer: pv(amount, rate, years), hint: 'Start with the future payment and divide by the growth factor.',
        formula: `${amount} ÷ ${growth}`
      };
      if (topic === 'fv') return {
        prompt: `The team sets aside $${amount}M for a new simulator. At ${percent}% interest compounded annually, how much will it have in ${period}?`,
        answer: fv(amount, rate, years), hint: 'Start with the balance today and multiply by the growth factor.',
        formula: `${amount} × ${growth}`
      };
      return {
        prompt: `A pit upgrade costs $${cost}M today and saves $${amount}M at each year end for ${period}. What is its NPV at ${percent}%?`,
        answer: npv(cost, Array(years).fill(amount), rate), hint: 'Discount each year’s savings separately, add them up, then subtract the upfront cost.',
        formula: `−${cost} + ${Array.from({length: years}, (_, i) => `${amount} ÷ (1 + ${rate})^${i + 1}`).join(' + ')}`
      };
    }

    function show() {
      const topic = $('topic').value === 'mixed' ? Object.keys(topics)[randomInt(3)] : $('topic').value;
      const amount = 2 + randomInt(15);
      const percent = [5, 8, 10, 12][randomInt(4)];
      const years = 1 + randomInt(4);
      const cost = 5 + randomInt(15);
      question = make(topic, amount, percent, years, cost);
      if (question.prompt === previousPrompt) question = make(topic, amount + 1, percent, years, cost);
      previousPrompt = question.prompt;
      answered = false;
      text('quiz-meta', topics[topic]);
      text('question', question.prompt);
      for (const id of ['answer', 'check', 'hint']) $(id).disabled = false;
      $('answer').value = '';
      text('feedback', '');
    }

    $('topic').addEventListener('change', show);
    $('hint').addEventListener('click', () => {
      text('feedback', question.hint);
      $('hint').disabled = true;
      $('answer').focus();
    });
    $('answer-form').addEventListener('submit', event => {
      event.preventDefault();
      if (answered || !$('answer').validity.valid) return;
      answered = true;
      const correct = answerMatches($('answer').valueAsNumber, question.answer);
      records.correct += Number(correct);
      records.total++;
      stats(true);
      text('feedback', `${correct ? 'Correct.' : 'Not quite.'} ${question.formula} ≈ ${money(question.answer)}. ${question.hint}`);
      for (const id of ['answer', 'check', 'hint']) $(id).disabled = true;
      $('next').focus();
    });
    $('next').addEventListener('click', () => {
      show();
      $('answer').focus();
    });
    $('clear-records').addEventListener('click', () => {
      if (!confirm('Reset your practice count to zero?')) return;
      records.correct = 0;
      records.total = 0;
      stats(true);
    });
    loadRecord();
    stats(false);
    show();
  }
})();
