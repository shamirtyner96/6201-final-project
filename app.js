(() => {
  'use strict';

  const stateSelect = document.getElementById('state-select');
  const yearButtons = [...document.querySelectorAll('[data-year]')];
  const colors = { ink: '#14243c', muted: '#718197', grid: '#e4eaf1', red: '#bb4d50', blue: '#3264a9', baseline: '#a45b22', simple: '#7441a6', multiple: '#137b70', actual: '#14243c' };
  const plotConfig = { responsive: true, displayModeBar: false, displaylogo: false };
  const fontFamily = 'Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif';
  let data;
  let selectedState = 'PENNSYLVANIA';
  let selectedYear = 2024;

  function titleCase(value) {
    return value.toLowerCase().replace(/\b[a-z]/g, letter => letter.toUpperCase());
  }

  function signed(value) {
    const n = Number(value);
    if (Math.abs(n) < 0.005) return '0.00';
    return `${n > 0 ? '+' : '−'}${Math.abs(n).toFixed(2)}`;
  }

  function electionValue(value) {
    const n = Number(value);
    if (Math.abs(n) < 0.005) return 'an even two-party margin';
    return `${Math.abs(n).toFixed(2)} points ${n > 0 ? 'Democratic' : 'Republican'}`;
  }

  function integer(value) { return Number(value).toLocaleString('en-US'); }
  function text(id, value) { document.getElementById(id).textContent = value; }

  function drawMarginMap() {
    const rows = data.margins.filter(row => row.year === 2024)
      .sort((a, b) => a.state.localeCompare(b.state));
    const tbody = document.getElementById('map-rows');
    tbody.replaceChildren();
    for (const row of rows) {
      const tr = document.createElement('tr');
      const values = [titleCase(row.state), signed(row.margin), row.margin > 0 ? 'Democratic' : row.margin < 0 ? 'Republican' : 'Tie'];
      for (const value of values) {
        const td = document.createElement('td');
        td.textContent = value;
        tr.append(td);
      }
      tbody.append(tr);
    }
    const mapError = document.getElementById('map-error');
    const mapConfig = { ...plotConfig, topojsonURL: './' };
    // Plotly's Natural Earth USA topology is bundled locally as usa_110m.json.
    Promise.resolve().then(() => Plotly.react('actual-margin-map', [{
      type: 'choropleth', locationmode: 'USA-states', locations: rows.map(row => row.state_po),
      z: rows.map(row => row.margin), customdata: rows.map(row => titleCase(row.state)),
      zmin: -50, zmax: 50, zmid: 0,
      colorscale: [[0, '#bb4d50'], [0.5, '#f7f7f5'], [1, '#3264a9']],
      marker: { line: { color: '#ffffff', width: 1 } }, showscale: false,
      hovertemplate: '%{customdata}<br>Actual Democratic margin: %{z:+.2f} points<extra></extra>'
    }], {
      paper_bgcolor: 'rgba(0,0,0,0)',
      font: { family: fontFamily, color: colors.ink, size: 13 },
      margin: { l: 8, r: 8, t: 8, b: 8 },
      geo: { scope: 'usa', projection: { type: 'albers usa' }, bgcolor: 'rgba(0,0,0,0)', showlakes: false, showland: true, landcolor: '#e6edf4' },
      hoverlabel: { bgcolor: '#fff', font: { color: colors.ink } }
    }, mapConfig)).then(() => { mapError.hidden = true; }).catch(error => {
      console.error('Unable to draw the 2024 margin map:', error);
      mapError.hidden = false;
    });
  }

  function drawOverview() {
    const closest = data.margins.filter(row => row.year === 2024 && Math.abs(row.margin) <= 5)
      .sort((a, b) => Math.abs(a.margin) - Math.abs(b.margin));
    const names = closest.map(row => titleCase(row.state));
    Plotly.react('overview-chart', [{
      type: 'bar', orientation: 'h', x: closest.map(row => row.margin), y: names,
      marker: { color: closest.map(row => row.margin >= 0 ? colors.blue : colors.red) },
      text: closest.map(row => signed(row.margin)), textposition: 'outside',
      textfont: { size: 14, color: '#53687f' }, cliponaxis: false,
      hovertemplate: '%{y}<br>Democratic margin: %{x:+.2f} points<extra></extra>'
    }], {
      paper_bgcolor: 'rgba(0,0,0,0)', plot_bgcolor: 'rgba(0,0,0,0)',
      font: { family: fontFamily, color: colors.muted, size: 14 },
      margin: { l: 114, r: 46, t: 8, b: 27 }, bargap: 0.5,
      xaxis: { range: [-6.3, 6.3], tickvals: [-5, 0, 5], ticksuffix: '', gridcolor: '#dbe5ef', zeroline: true, zerolinecolor: '#a8b9cb', fixedrange: true },
      yaxis: { autorange: 'reversed', showgrid: false, automargin: true, fixedrange: true },
      hoverlabel: { bgcolor: '#fff', font: { color: colors.ink } }
    }, plotConfig);
  }

  function drawAccuracyRanking(accuracyModel) {
    const baselineError = row => Math.abs(row.baseline_margin - row.actual_margin);
    const regressionError = row => Math.abs(row.predicted_margin - row.actual_margin);
    const rankError = accuracyModel === 'baseline' ? baselineError : regressionError;
    const rankingName = accuracyModel === 'baseline' ? 'baseline' : 'simple regression';
    const field = accuracyModel === 'baseline' ? 'baseline_margin' : 'predicted_margin';
    const label = accuracyModel === 'baseline' ? 'Baseline prediction' : 'Simple regression prediction';
    const predictionColor = accuracyModel === 'baseline' ? colors.baseline : colors.simple;
    const qualifying = data.test.filter(row => rankError(row) <= 5)
      .sort((a, b) => rankError(a) - rankError(b) || a.state.localeCompare(b.state));
    const top = qualifying.slice(0, 10);
    const names = top.map(row => titleCase(row.state));
    const trace = (label, color, symbol, offset, field) => ({
      name: label, type: 'scatter', mode: 'markers', x: top.map(row => row[field]),
      y: top.map((row, index) => index + offset), customdata: names,
      marker: { color, symbol, size: 13, line: { color: '#fff', width: 1 } },
      hovertemplate: `${label}<br>%{customdata}: %{x:+.2f} points<extra></extra>`
    });
    const bound = Math.max(5, ...top.flatMap(row => [Math.abs(row.actual_margin), Math.abs(row[field])])) + 5;
    Plotly.react(`accuracy-chart-${accuracyModel}`, [
      trace('Actual margin', colors.actual, 'circle', 0, 'actual_margin'),
      trace(label, predictionColor, 'diamond', 0.22, field)
    ], {
      paper_bgcolor: 'rgba(0,0,0,0)', plot_bgcolor: 'rgba(0,0,0,0)',
      font: { family: fontFamily, color: '#61738a', size: 13 },
      margin: { l: 130, r: 55, t: 15, b: 72 },
      legend: { orientation: 'h', x: 0, y: -0.14 },
      xaxis: { range: [-bound, bound], title: { text: 'Margin (percentage points)' }, gridcolor: colors.grid, zeroline: true, zerolinecolor: '#9aabba', fixedrange: true },
      yaxis: { range: [top.length - 0.35, -0.65], tickvals: names.map((name, index) => index), ticktext: names, showgrid: true, gridcolor: colors.grid, automargin: true, fixedrange: true },
      hoverlabel: { bgcolor: '#fff', font: { color: colors.ink } }
    }, plotConfig);
    text(`accuracy-summary-${accuracyModel}`, `Error is the distance between the prediction and actual margin. ${qualifying.length} states had ${rankingName} errors of 5 points or less. The chart shows the 10 smallest.`);
    const tbody = document.getElementById(`accuracy-rows-${accuracyModel}`);
    tbody.replaceChildren();
    for (const [index, row] of top.entries()) {
      const tr = document.createElement('tr');
      const labels = ['Rank · State', 'Actual margin', 'Predicted margin', 'Absolute error'];
      const values = [`${index + 1}. ${titleCase(row.state)}`, signed(row.actual_margin), signed(row[field]), rankError(row).toFixed(2)];
      for (const [i, value] of values.entries()) {
        const td = document.createElement('td');
        td.setAttribute('data-label', labels[i]);
        td.textContent = value;
        tr.append(td);
      }
      tbody.append(tr);
    }
  }

  function drawHistory(stateRows, target, predictions) {
    const stateName = titleCase(selectedState);
    const years = stateRows.map(row => row.year);
    const margins = stateRows.map(row => row.margin);
    const bound = Math.max(5, ...margins.map(value => Math.abs(value)), ...predictions.map(item => Math.abs(item.value))) + 5;
    const selected = stateRows.find(row => row.year === target);
    const predictionTraces = predictions.map((prediction, index) => ({
      type: 'scatter', mode: 'markers', x: [target + 0.38 + index * 0.38], y: [prediction.value],
      marker: { color: prediction.color, symbol: ['x', 'diamond', 'triangle-up'][index], size: 14, line: { color: '#fff', width: 1 } },
      hovertemplate: `${target} ${prediction.label} prediction<br>Predicted margin: %{y:+.2f} points<extra></extra>`,
      showlegend: false
    }));
    Plotly.react('history-chart', [{
      type: 'scatter', mode: 'lines+markers', x: years, y: margins,
      customdata: stateRows.map(row => [row.dem_votes, row.rep_votes]),
      line: { color: colors.blue, width: 3, shape: 'linear' },
      marker: { color: colors.blue, size: 7, line: { color: '#fff', width: 1.5 } },
      hovertemplate: `${stateName}, %{x}<br>Democratic margin: %{y:+.2f} points<br>Democratic votes: %{customdata[0]:,.0f}<br>Republican votes: %{customdata[1]:,.0f}<extra></extra>`
    }, {
      type: 'scatter', mode: 'markers', x: [target], y: [selected.margin],
      marker: { color: '#fff', size: 13, line: { color: colors.blue, width: 3 } },
      hovertemplate: `${target} actual margin: %{y:+.2f} points<extra></extra>`, showlegend: false
    }, ...predictionTraces], {
      paper_bgcolor: 'rgba(0,0,0,0)', plot_bgcolor: 'rgba(0,0,0,0)',
      font: { family: fontFamily, color: colors.muted, size: 14 },
      margin: { l: 52, r: 24, t: 12, b: 48 }, showlegend: false, hovermode: 'closest',
      xaxis: { range: [1974.5, 2026.0], tickvals: [1976, 1984, 1992, 2000, 2008, 2016, 2024], tickformat: 'd', showgrid: false, zeroline: false, fixedrange: true },
      yaxis: { range: [-bound, bound], ticksuffix: '', gridcolor: colors.grid, zeroline: true, zerolinewidth: 1.5, zerolinecolor: '#9aabba', fixedrange: true },
      shapes: [{ type: 'line', x0: target, x1: target, y0: -bound, y1: bound, line: { color: '#a8b8c9', width: 1, dash: 'dot' }, layer: 'below' }],
      hoverlabel: { bgcolor: '#fff', font: { color: colors.ink } }
    }, plotConfig);
  }

  function getPredictions(row, year) {
    const options = [
      { label: 'Baseline', key: 'baseline', value: year === 2020 ? row.baseline : row.baseline_margin, color: colors.baseline },
      { label: 'Simple regression', key: 'simple', value: year === 2020 ? row.simple : row.predicted_margin, color: colors.simple }
    ];
    if (year === 2020) options.push({ label: 'Multiple regression', key: 'multiple', value: row.multiple, color: colors.multiple });
    return options;
  }

  function drawComparison(row, year, predictions) {
    const all = [...predictions, { label: 'Actual result', key: 'actual', value: row.actual_margin, color: colors.actual }];
    const bound = Math.max(5, ...all.map(item => Math.abs(item.value))) * 1.25 + 1;
    Plotly.react('comparison-chart', [{
      type: 'bar', orientation: 'h', x: all.map(item => item.value), y: all.map(item => item.label),
      marker: { color: all.map(item => item.color) },
      text: all.map(item => signed(item.value)), textposition: 'outside', textfont: { size: 14, color: colors.ink }, cliponaxis: false,
      hovertemplate: '%{y}<br>Margin: %{x:+.2f} points<extra></extra>'
    }], {
      paper_bgcolor: 'rgba(0,0,0,0)', plot_bgcolor: 'rgba(0,0,0,0)',
      font: { family: fontFamily, color: '#61738a', size: 14 },
      margin: { l: 155, r: 50, t: 8, b: 34 }, bargap: .55,
      xaxis: { range: [-bound, bound], gridcolor: colors.grid, zeroline: true, zerolinecolor: '#94a6b8', zerolinewidth: 1.5, fixedrange: true },
      yaxis: { autorange: 'reversed', showgrid: false, automargin: true, fixedrange: true },
      hoverlabel: { bgcolor: '#fff', font: { color: colors.ink } }
    }, plotConfig);
  }

  function drawPredictionTable(row, predictions) {
    const tbody = document.getElementById('prediction-rows');
    tbody.replaceChildren();
    for (const prediction of predictions) {
      const tr = document.createElement('tr');
      const approach = document.createElement('td');
      approach.setAttribute('data-label', 'Approach');
      const dot = document.createElement('span');
      dot.className = 'model-dot';
      dot.style.background = prediction.color;
      dot.setAttribute('aria-hidden', 'true');
      approach.append(dot, document.createTextNode(prediction.label));
      tr.append(approach);
      const values = [signed(prediction.value), signed(row.actual_margin), Math.abs(prediction.value - row.actual_margin).toFixed(2)];
      const labels = ['Predicted margin', 'Actual margin', 'Absolute error'];
      for (const [index, value] of values.entries()) {
        const td = document.createElement('td');
        td.setAttribute('data-label', labels[index]);
        td.textContent = value;
        tr.append(td);
      }
      tbody.append(tr);
    }
  }

  function updateHistoryTable(rows) {
    const tbody = document.getElementById('history-rows');
    tbody.replaceChildren();
    for (const row of rows) {
      const tr = document.createElement('tr');
      for (const value of [row.year, integer(row.dem_votes), integer(row.rep_votes), signed(row.margin)]) {
        const td = document.createElement('td');
        td.textContent = value;
        tr.append(td);
      }
      tbody.append(tr);
    }
  }

  function drawMetrics(year) {
    const scores = year === 2020 ? [
      { label: 'Baseline', value: data.metrics.validation_mae.baseline, color: '#899db7' },
      { label: 'Simple regression', value: data.metrics.validation_mae.simple, color: '#86acd9' },
      { label: 'Multiple regression', value: data.metrics.validation_mae.multiple, color: '#ae9cda' }
    ] : [
      { label: 'Baseline', value: data.metrics.test_baseline_mae, color: '#899db7' },
      { label: 'Simple regression', value: data.metrics.test_mae, color: '#86acd9' }
    ];
    text('metrics-kicker', year === 2020 ? '2020 VALIDATION' : '2024 FINAL TEST');
    Plotly.react('metrics-chart', [{
      type: 'bar', orientation: 'h', x: scores.map(score => score.value), y: scores.map(score => score.label),
      marker: { color: scores.map(score => score.color) }, text: scores.map(score => score.value.toFixed(2)),
      textposition: 'outside', textfont: { size: 14, color: '#fff' }, cliponaxis: false,
      hovertemplate: '%{y}<br>Average absolute error: %{x:.2f} points<extra></extra>'
    }], {
      paper_bgcolor: 'rgba(0,0,0,0)', plot_bgcolor: 'rgba(0,0,0,0)',
      font: { family: fontFamily, color: '#d4dfeb', size: 14 },
      margin: { l: 155, r: 50, t: 7, b: 32 }, bargap: .55,
      xaxis: { range: [0, Math.max(...scores.map(score => score.value)) + 1.4], gridcolor: '#334660', zeroline: false, fixedrange: true },
      yaxis: { autorange: 'reversed', showgrid: false, automargin: true, fixedrange: true },
      hoverlabel: { bgcolor: '#fff', font: { color: colors.ink } }
    }, plotConfig);
  }

  function update() {
    const rows = data.margins.filter(row => row.state === selectedState).sort((a, b) => a.year - b.year);
    const actual = rows.find(row => row.year === selectedYear);
    const row = (selectedYear === 2020 ? data.validation : data.test).find(item => item.state === selectedState);
    if (!actual || !row) throw new Error('The selected state is missing election data.');
    const stateName = titleCase(selectedState);
    const predictions = getPredictions(row, selectedYear);
    const previousYear = selectedYear - 4;
    const olderYear = selectedYear - 8;
    text('history-state', stateName);
    text('compare-state', stateName);
    text('compare-year', selectedYear);
    text('compare-context', selectedYear === 2020 ? '2020 validation · models trained on 1984–2016.' : '2024 final test · selected model retrained through 2020.');
    text('previous-year-label', previousYear);
    text('swing-year-label', `${olderYear} to ${previousYear}`);
    text('previous-margin', signed(row.previous_margin));
    text('previous-swing', signed(row.previous_swing));
    const direction = Math.abs(row.previous_swing) < 0.005 ? 'remained essentially unchanged' : `moved ${Math.abs(row.previous_swing).toFixed(2)} points toward ${row.previous_swing > 0 ? 'Democrats' : 'Republicans'}`;
    text('swing-explanation', `From ${olderYear} to ${previousYear}, the margin ${direction}.`);
    text('actual-margin', signed(row.actual_margin));
    text('actual-explanation', `${electionValue(row.actual_margin)}. Democratic votes: ${integer(actual.dem_votes)}; Republican votes: ${integer(actual.rep_votes)}.`);
    text('table-note', selectedYear === 2020
      ? 'Absolute error is the distance between prediction and actual result, in percentage points. Displayed values are rounded; errors use unrounded values. The lowest 2020 average error selected the model.'
      : 'Absolute error is the distance between prediction and actual result, in percentage points. Displayed values are rounded; errors use unrounded values. Multiple regression was not selected for the final 2024 test.');
    document.getElementById('history-chart').setAttribute('aria-label', `${stateName} actual Democratic two-party margins from 1976 to 2024 and ${selectedYear} prediction markers for ${predictions.map(item => item.label).join(', ')}. Prediction values and errors appear in the table above.`);
    document.getElementById('multiple-key').hidden = selectedYear !== 2020;
    document.getElementById('comparison-chart').setAttribute('aria-label', `${stateName} ${selectedYear} baseline and regression predictions compared with the actual Democratic margin`);
    document.getElementById('metrics-chart').setAttribute('aria-label', `${selectedYear} average absolute prediction errors across 50 states`);
    drawHistory(rows, selectedYear, predictions);
    updateHistoryTable(rows);
    drawComparison(row, selectedYear, predictions);
    drawPredictionTable(row, predictions);
    drawMetrics(selectedYear);
  }

  async function start() {
    try {
      if (!window.Plotly) throw new Error('Chart library did not load.');
      const response = await fetch('./data.json');
      if (!response.ok) throw new Error('Election data did not load.');
      data = await response.json();
      const states = [...new Set(data.margins.map(row => row.state))].sort((a, b) => a.localeCompare(b));
      stateSelect.replaceChildren();
      for (const state of states) {
        const option = document.createElement('option');
        option.value = state;
        option.textContent = titleCase(state);
        stateSelect.append(option);
      }
      stateSelect.value = selectedState;
      stateSelect.disabled = false;
      stateSelect.addEventListener('change', event => { selectedState = event.target.value; update(); });
      for (const button of yearButtons) button.addEventListener('click', () => {
        selectedYear = Number(button.dataset.year);
        for (const item of yearButtons) {
          const isActive = item === button;
          item.classList.toggle('active', isActive);
          item.setAttribute('aria-pressed', String(isActive));
        }
        update();
      });
      text('story-simple', Number(data.metrics.test_mae).toFixed(2));
      text('story-baseline', Number(data.metrics.test_baseline_mae).toFixed(2));
      drawMarginMap();
      drawOverview();
      drawAccuracyRanking('baseline');
      drawAccuracyRanking('regression');
      update();
    } catch (error) {
      console.error(error);
      document.getElementById('load-error').hidden = false;
    }
  }

  start();
})();
