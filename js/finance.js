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
        cost <= budget + 1e-9 &&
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

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { pv, fv, npv, bestMix };
    return;
  }

  const $ = id => document.getElementById(id);

  const text = (id, x) => {
    $(id).textContent = x;
  };

  const money = x =>
    `${x < 0 ? '−' : ''}$${Math.abs(x).toFixed(2)}M`;

  function row(id, values) {
    const tr = document.createElement('tr');

    for (const x of values) {
      const td = document.createElement('td');
      td.textContent = x;
      tr.append(td);
    }

    $(id).append(tr);
  }

  if ($('lab')) {
    let values = [3, 3, 3, 3, 3];
    const form = $('lab');

    function collect() {
      document.querySelectorAll('[data-flow]').forEach(e => {
        values[+e.dataset.flow] = e.value;
      });
    }

    function fields() {
      const n = $('years').valueAsNumber;

      if (!Number.isInteger(n) || n < 1 || n > 10) {
        return;
      }

      collect();
      $('flows').replaceChildren();

      for (let i = 0; i < n; i++) {
        const label = document.createElement('label');
        const input = document.createElement('input');

        label.textContent = `Year ${i + 1} net cash flow ($M)`;

        input.type = 'number';
        input.min = -1000;
        input.max = 1000;
        input.step = 'any';
        input.required = true;
        input.dataset.flow = i;
        input.value = values[i] ?? 3;

        label.append(input);
        $('flows').append(label);
      }
    }

    function update() {
      const n = $('years').valueAsNumber;

      if (
        !form.checkValidity() ||
        document.querySelectorAll('[data-flow]').length !== n
      ) {
        text(
          'lab-error',
          'Correct the inputs. Results show the last valid calculation.'
        );

        return;
      }

      collect();

      const cost = $('cost').valueAsNumber;
      const r = $('rate').valueAsNumber / 100;
      const flows = values.slice(0, n).map(Number);

      const result = npv(cost, flows, r);

      const discounted = flows.map(
        (x, i) => pv(x, r, i + 1)
      );

      text('lab-error', '');
      text('npv', money(result));

      $('npv').className = result < 0 ? 'bad' : 'good';

      text(
        'decision',
        result > 1e-7
          ? 'Positive NPV: accept under the model assumptions.'
          : result < -1e-7
            ? 'Negative NPV: reject under the model assumptions.'
            : 'Zero NPV: financially indifferent at this discount rate.'
      );

      $('cash-table').replaceChildren();
      $('bars').replaceChildren();

      row('cash-table', [
        '0',
        money(-cost),
        money(-cost)
      ]);

      const max = Math.max(
        1,
        ...discounted.map(Math.abs)
      );

      discounted.forEach((x, i) => {
        row('cash-table', [
          i + 1,
          money(flows[i]),
          money(x)
        ]);

        const div = document.createElement('div');
        const title = document.createElement('span');
        const track = document.createElement('span');
        const bar = document.createElement('span');
        const label = document.createElement('span');

        div.className = 'bar-row';

        title.textContent = `Y${i + 1}`;
        track.className = 'track';

        bar.className =
          'bar' + (x < 0 ? ' negative' : '');

        bar.style.width =
          `${Math.abs(x) / max * 100}%`;

        track.append(bar);

        label.textContent = money(x);

        div.append(title, track, label);

        $('bars').append(div);
      });

      text(
        'formula',
        `NPV = ${money(-cost)} + (${discounted.map(money).join(' + ')}) = ${money(result)} (rounded for display)`
      );

      $('sensitivity').replaceChildren();

      const rates = [
        ...new Set(
          [
            Math.max(0, r - .05),
            r,
            Math.min(1, r + .05)
          ].map(x => Math.round(x * 1e8) / 1e8)
        )
      ];

      for (const rate of rates) {
        row('sensitivity', [
          `${+(rate * 100).toFixed(4)}%`,
          money(npv(cost, flows, rate))
        ]);
      }
    }

    form.addEventListener('submit', e => {
      e.preventDefault();
      update();
    });

    form.addEventListener('input', e => {
      if (e.target.id === 'years') {
        fields();
      }

      update();
    });

    form.addEventListener('reset', e => {
      e.preventDefault();

      $('cost').value = 10;
      $('rate').value = 10;
      $('years').value = 5;

      $('flows').replaceChildren();

      values = [3, 3, 3, 3, 3];

      fields();
      update();
    });

    fields();
    update();
  }

  if ($('projects')) {
    const rate = .1;

    const projects = [
      ['Driver simulator', 9, 3],
      ['Factory equipment', 12, 4.5],
      ['Telemetry systems', 7, 2.4],
      ['Logistics upgrade', 5, 1]
    ].map(([name, cost, cash]) => ({
      name,
      cost,
      flows: Array(4).fill(cash)
    }));

    projects.forEach((p, i) => {
      const label = document.createElement('label');
      const input = document.createElement('input');
      const div = document.createElement('div');
      const title = document.createElement('strong');
      const description = document.createElement('p');

      label.className = 'project';

      input.type = 'checkbox';
      input.value = i;

      title.textContent = p.name;

      description.textContent =
        `Cost ${money(p.cost)} · Annual savings ${money(p.flows[0])} · NPV ${money(npv(p.cost, p.flows, rate))}`;

      div.append(title, description);
      label.append(input, div);

      $('projects').append(label);
    });

    function selection() {
      const ps = [
        ...$('projects').querySelectorAll(':checked')
      ].map(e => projects[+e.value]);

      return {
        budget: $('budget').valueAsNumber,

        cost: ps.reduce(
          (a, p) => a + p.cost,
          0
        ),

        value: ps.reduce(
          (a, p) => a + npv(p.cost, p.flows, rate),
          0
        )
      };
    }

    function update() {
      const { budget, cost, value } = selection();

      text('best', '');

      if (!$('budget').checkValidity()) {
        ['used', 'total', 'remaining'].forEach(id => {
          text(id, '—');
        });

        text(
          'budget-status',
          'Enter a budget from 0 to 60.'
        );

        $('optimize').disabled = true;

        return;
      }

      $('optimize').disabled = false;

      text('used', money(cost));
      text('total', money(value));
      text('remaining', money(budget - cost));

      $('remaining').className =
        cost > budget ? 'bad' : 'good';

      text(
        'budget-status',
        cost > budget
          ? 'Over budget. Remove a project.'
          : 'Within budget. Compare alternative combinations.'
      );
    }

    $('budget').addEventListener('input', update);
    $('projects').addEventListener('change', update);

    $('clear-projects').addEventListener('click', () => {
      $('projects').querySelectorAll('input').forEach(e => {
        e.checked = false;
      });

      update();
    });

    $('optimize').addEventListener('click', () => {
      const { budget, cost, value } = selection();

      if (!$('budget').checkValidity()) {
        return;
      }

      const b = bestMix(projects, budget, rate);

      text(
        'best',
        `Best feasible mix: ${b.names.join(', ') || 'No projects'}. Cost ${money(b.cost)}, NPV ${money(b.value)}. ${
          cost > budget
            ? 'Your selection is over budget.'
            : Math.abs(value - b.value) < 1e-8
              ? 'Your selection is optimal.'
              : `Additional NPV available: ${money(b.value - value)}.`
        }`
      );
    });

    update();
  }

  if ($('quiz')) {
    const key = 'f1FinanceGarage.practice.v1';

    const blank = () => ({
      baseline: null,
      final: null,
      correct: 0,
      total: 0
    });

    let records = blank();

    try {
      const v = JSON.parse(localStorage.getItem(key));

      if (v) {
        for (const m of ['baseline', 'final']) {
          if (
            Number.isInteger(v[m]) &&
            v[m] >= 0 &&
            v[m] <= 6
          ) {
            records[m] = v[m];
          }
        }

        if (
          Number.isInteger(v.correct) &&
          Number.isInteger(v.total) &&
          v.correct >= 0 &&
          v.correct <= v.total
        ) {
          records.correct = v.correct;
          records.total = v.total;
        }
      }
    } catch {
      text(
        'storage-note',
        'Storage unavailable; practice still works for this session.'
      );
    }

    function save() {
      try {
        localStorage.setItem(
          key,
          JSON.stringify(records)
        );
      } catch {
        text(
          'storage-note',
          'Records could not be saved.'
        );
      }
    }

    function make(t, x, r, n, c = 0) {
      const q = r / 100;

      if (t === 'pv') {
        return {
          prompt:
            `A sponsor will pay $${x}M in ${n} year(s). What is its present value at ${r}%?`,

          answer: pv(x, q, n),

          hint:
            'Divide by the growth factor for all years.',

          formula:
            `${x} / (1 + ${q})^${n}`
        };
      }

      if (t === 'fv') {
        return {
          prompt:
            `The team saves $${x}M today at ${r}% annually. What is its value in ${n} year(s)?`,

          answer: fv(x, q, n),

          hint:
            'Multiply by the growth factor for all years.',

          formula:
            `${x} × (1 + ${q})^${n}`
        };
      }

      return {
        prompt:
          `An upgrade costs $${c}M today and generates $${x}M of end-of-year net cash flows for ${n} years. What is NPV at ${r}%?`,

        answer:
          npv(c, Array(n).fill(x), q),

        hint:
          'Discount each cash flow separately, then subtract the cost.',

        formula:
          `−${c} + ${Array.from(
            { length: n },
            (_, i) => `${x}/(1+${q})^${i + 1}`
          ).join(' + ')}`
      };
    }

    const baseline = [
      make('pv', 11, 10, 1),
      make('fv', 10, 10, 2),
      make('pv', 20, 8, 3),
      make('fv', 6, 5, 3),
      make('npv', 3, 10, 4, 9),
      make('npv', 2, 10, 3, 6)
    ];

    const final = [
      make('pv', 12, 20, 1),
      make('fv', 8, 10, 2),
      make('pv', 24, 8, 3),
      make('fv', 7, 5, 3),
      make('npv', 4, 10, 4, 12),
      make('npv', 3, 10, 3, 9)
    ];

    let mode = '';
    let i = 0;
    let score = 0;
    let q;
    let answered = false;

    function stats() {
      for (const m of ['baseline', 'final']) {
        text(
          m + '-score',
          records[m] === null
            ? 'Not taken'
            : `${records[m]}/6`
        );
      }

      text(
        'practice-score',
        `${records.correct}/${records.total}`
      );

      text(
        'comparison',
        records.baseline !== null &&
        records.final !== null
          ? `Change: ${records.final - records.baseline >= 0 ? '+' : ''}${records.final - records.baseline} correct out of 6 (first completed attempts).`
          : ''
      );
    }

    function random() {
      const t = ['pv', 'fv', 'npv'][
        Math.floor(Math.random() * 3)
      ];

      return make(
        t,
        2 + Math.floor(Math.random() * 15),
        [5, 8, 10, 12][Math.floor(Math.random() * 4)],
        1 + Math.floor(Math.random() * 4),
        5 + Math.floor(Math.random() * 15)
      );
    }

    function show() {
      q = mode === 'practice'
        ? random()
        : (mode === 'baseline' ? baseline : final)[i];

      answered = false;

      $('quiz').hidden = false;
      $('answer-form').hidden = false;

      text(
        'quiz-meta',
        mode === 'practice'
          ? 'Practice / unlimited'
          : `${mode} / ${i + 1} of 6`
      );

      text('question', q.prompt);

      $('answer').value = '';
      $('answer').disabled = false;

      $('check').disabled = false;

      $('hint').hidden = mode !== 'practice';
      $('hint').disabled = false;

      $('next').hidden = true;

      text('feedback', '');

      $('feedback').className = 'result';

      $('answer').focus();
    }

    document.querySelectorAll('[data-mode]').forEach(b => {
      b.addEventListener('click', () => {
        if (
          mode &&
          mode !== 'practice' &&
          i < 6 &&
          !confirm(
            'Leave this unfinished quiz? Its score will not be saved.'
          )
        ) {
          return;
        }

        mode = b.dataset.mode;
        i = 0;
        score = 0;

        show();
      });
    });

    $('hint').addEventListener('click', () => {
      text('feedback', q.hint);
      $('hint').disabled = true;
    });

    $('answer-form').addEventListener('submit', e => {
      e.preventDefault();

      if (answered || !$('answer').checkValidity()) {
        return;
      }

      const val = $('answer').valueAsNumber;

      if (!Number.isFinite(val)) {
        return;
      }

      answered = true;

      const good =
        Math.abs(val - q.answer) <= .00500001;

      score += +good;

      if (mode === 'practice') {
        records.total++;
        records.correct += +good;

        save();
        stats();
      }

      text(
        'feedback',
        `${good ? 'Correct!' : 'Not quite.'} ${q.formula} = ${money(q.answer)}. ${q.hint}`
      );

      $('feedback').className =
        'result ' + (good ? 'good' : 'bad');

      $('answer').disabled = true;
      $('check').disabled = true;
      $('hint').disabled = true;

      $('next').hidden = false;

      text(
        'next',
        mode !== 'practice' && i === 5
          ? 'Finish quiz'
          : 'Next question'
      );

      $('next').focus();
    });

    $('next').addEventListener('click', () => {
      if (!answered) {
        return;
      }

      i++;

      if (mode !== 'practice' && i === 6) {
        const first = records[mode] === null;

        if (first) {
          records[mode] = score;
          save();
        }

        stats();

        text('quiz-meta', 'Results');

        text(
          'question',
          `Score: ${score}/6. ${
            first
              ? 'First completed score saved.'
              : 'Original comparison score retained.'
          }`
        );

        $('answer-form').hidden = true;

        text('feedback', '');

        mode = '';

        return;
      }

      show();
    });

    $('clear-records').addEventListener('click', () => {
      if (
        !confirm(
          'Delete your finance practice and quiz records in this browser?'
        )
      ) {
        return;
      }

      records = blank();

      save();
      stats();

      mode = '';

      $('quiz').hidden = true;
    });

    stats();
  }
})();