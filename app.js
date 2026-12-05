import { coverageRadius, distance, districts, evaluateNetwork, missions, modes, shiftSeconds } from './operation.mjs';

const get = (id) => document.getElementById(id);
const map = get('map');
const context = map.getContext('2d');
const stationForm = get('station');
const linkForm = get('link');
const scenarioSelect = get('scenario');
const compareSelect = get('compare');
const missionSelect = get('mission');
const runButton = get('run');
const storageKey = 'tracado-network-v1';
const colors = { Metrô: '#16705e', VLT: '#914623', Ônibus: '#5546a5' };

let scenarios = [{
  id: 'base',
  name: 'Rede inicial',
  stations: [
    { id: 'a', name: 'Mercado', x: 240, y: 310 },
    { id: 'b', name: 'Parque', x: 450, y: 185 },
    { id: 'c', name: 'Biblioteca', x: 660, y: 320 },
  ],
  links: [
    { id: 'ab', from: 'a', to: 'b', mode: 'Metrô' },
    { id: 'bc', from: 'b', to: 'c', mode: 'VLT' },
  ],
}];
let active = scenarios[0].id;
let missionId = missions[0].id;
let animation = null;
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved?.scenarios?.length && saved.scenarios.some((item) => item.id === saved.active)) {
    ({ scenarios, active } = saved);
    if (missions.some(({ id }) => id === saved.missionId)) missionId = saved.missionId;
  }
} catch {
  announce('O armazenamento local está indisponível. A rede inicial foi carregada.');
}

function announce(message) {
  get('status').textContent = message;
}

function current() {
  return scenarios.find((item) => item.id === active);
}

function options(select, items, selected) {
  select.replaceChildren(...items.map(({ name, id }) => new Option(name, id)));
  if (items.some(({ id }) => id === selected)) select.value = selected;
}

function stats(scenario) {
  const stations = new Map(scenario.stations.map((station) => [station.id, station]));
  return [
    stations.size,
    scenario.links.length,
    Math.round(scenario.links.reduce((sum, link) => {
      const from = stations.get(link.from);
      const to = stations.get(link.to);
      return sum + Math.hypot(to.x - from.x, to.y - from.y);
    }, 0)),
  ];
}

function draw(scenario, elapsed = null) {
  context.clearRect(0, 0, map.width, map.height);
  context.beginPath();
  context.strokeStyle = '#dce5d6';
  context.lineWidth = 1;
  for (let x = 20; x < map.width; x += 20) {
    context.moveTo(x, 0);
    context.lineTo(x, map.height);
  }
  for (let y = 20; y < map.height; y += 20) {
    context.moveTo(0, y);
    context.lineTo(map.width, y);
  }
  context.stroke();
  context.font = '600 15px system-ui';
  context.textAlign = 'center';
  for (const district of districts) {
    context.beginPath();
    context.arc(district.x, district.y, coverageRadius, 0, 2 * Math.PI);
    context.fillStyle = '#e5ecd9';
    context.fill();
    context.fillStyle = '#405943';
    context.fillText(district.name, district.x, district.y + 37);
  }
  const stations = new Map(scenario.stations.map((station) => [station.id, station]));
  for (const link of scenario.links) {
    const from = stations.get(link.from);
    const to = stations.get(link.to);
    context.beginPath();
    context.moveTo(from.x, from.y);
    context.lineTo(to.x, to.y);
    context.lineWidth = 7;
    context.lineCap = 'round';
    context.strokeStyle = colors[link.mode];
    context.stroke();
    if (elapsed !== null) {
      const travel = elapsed * modes[link.mode].speed / distance(from, to) % 2;
      const fraction = travel <= 1 ? travel : 2 - travel;
      context.beginPath();
      context.arc(from.x + (to.x - from.x) * fraction, from.y + (to.y - from.y) * fraction, 7, 0, 2 * Math.PI);
      context.fillStyle = '#f9bc55';
      context.fill();
      context.lineWidth = 2;
      context.strokeStyle = '#16332e';
      context.stroke();
    }
  }
  context.font = '600 17px system-ui';
  for (const station of stations.values()) {
    context.beginPath();
    context.arc(station.x, station.y, 8, 0, 2 * Math.PI);
    context.fillStyle = '#fffdf6';
    context.fill();
    context.lineWidth = 3;
    context.strokeStyle = '#16332e';
    context.stroke();
    context.textAlign = station.x > 650 ? 'right' : 'left';
    context.fillStyle = '#16332e';
    context.fillText(station.name, station.x + (station.x > 650 ? -12 : 12), station.y + 6, 220);
  }
}

function inventoryRow(label, remove) {
  const row = document.createElement('li');
  const button = document.createElement('button');
  button.textContent = 'Remover';
  button.setAttribute('aria-label', 'Remover ' + label);
  button.addEventListener('click', remove);
  row.append(label, button);
  return row;
}

function render() {
  const scenario = current();
  options(scenarioSelect, scenarios, active);
  options(compareSelect, [{ id: '', name: 'Nenhum' }, ...scenarios.filter(({ id }) => id !== active)], compareSelect.value);
  const placeholders = [{ id: '', name: 'Selecione uma estação' }, ...scenario.stations];
  for (const name of ['from', 'to']) {
    const select = linkForm.elements.namedItem(name);
    options(select, placeholders, select.value);
  }
  draw(scenario);
  renderMission(scenario);
  const reference = scenarios.find(({ id }) => id === compareSelect.value);
  const baseline = reference ? stats(reference) : null;
  get('metrics').replaceChildren(...stats(scenario).map((value, index) => {
    const metric = document.createElement('span');
    const label = ['Estações', 'Trechos', 'Extensão (un.)'][index];
    const delta = baseline ? value - baseline[index] : 0;
    metric.textContent = label + ': ' + value + (baseline ? ' (' + (delta > 0 ? '+' : '') + delta + ')' : '');
    return metric;
  }));
  const names = new Map(scenario.stations.map(({ id, name }) => [id, name]));
  get('inventory').replaceChildren(
    ...scenario.stations.map(({ id, name }) => inventoryRow(name, () => {
      scenario.stations = scenario.stations.filter((station) => station.id !== id);
      scenario.links = scenario.links.filter(({ from, to }) => from !== id && to !== id);
      save('Estação e seus trechos removidos.');
    })),
    ...scenario.links.map(({ id, from, to, mode }) => inventoryRow(mode + ' · ' + names.get(from) + ' ↔ ' + names.get(to), () => {
      scenario.links = scenario.links.filter((link) => link.id !== id);
      save('Trecho removido.');
    })),
  );
}

function renderMission(scenario) {
  const mission = missions.find(({ id }) => id === missionId);
  const { cost, covered } = evaluateNetwork(scenario);
  get('objective').textContent = 'Conecte os cinco bairros e transporte ' + mission.target + ' passageiros em um turno.';
  const balance = mission.budget - cost;
  get('budget').textContent = 'Custo: ' + cost + ' / ' + mission.budget + ' créditos · Bairros com estação: ' + covered + '/' + districts.length;
  get('budget').classList.toggle('over-budget', balance < 0);
}

function stopShift() {
  if (animation !== null) cancelAnimationFrame(animation);
  animation = null;
  runButton.disabled = false;
  get('result').textContent = '';
}

function save(message) {
  stopShift();
  try {
    localStorage.setItem(storageKey, JSON.stringify({ scenarios, active, missionId }));
  } catch {
    message += ' O navegador não conseguiu salvar esta alteração.';
  }
  render();
  announce(message);
}

map.addEventListener('click', (event) => {
  const bounds = map.getBoundingClientRect();
  stationForm.elements.x.value = Math.max(15, Math.min(885, Math.round((event.clientX - bounds.left) * map.width / bounds.width)));
  stationForm.elements.y.value = Math.max(15, Math.min(545, Math.round((event.clientY - bounds.top) * map.height / bounds.height)));
  stationForm.elements.namedItem('name').focus();
  announce('Posição selecionada. Dê um nome à estação e adicione-a.');
});

stationForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const fields = new FormData(stationForm);
  const name = fields.get('name').trim();
  const x = Number(fields.get('x'));
  const y = Number(fields.get('y'));
  if (!name) return announce('Digite um nome para a estação.');
  if (current().stations.some((station) => Math.hypot(station.x - x, station.y - y) < 15)) {
    return announce('Escolha uma posição a pelo menos 15 unidades de outra estação.');
  }
  current().stations.push({ id: crypto.randomUUID(), name, x, y });
  stationForm.reset();
  save('Estação adicionada.');
});

linkForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const { from, to, mode } = Object.fromEntries(new FormData(linkForm));
  if (from === to) return announce('Selecione estações diferentes.');
  const scenario = current();
  if (scenario.links.some((link) => (link.from === from && link.to === to) || (link.from === to && link.to === from))) {
    return announce('Já existe um trecho entre essas estações.');
  }
  scenario.links.push({ id: crypto.randomUUID(), from, to, mode });
  linkForm.reset();
  save('Trecho adicionado.');
});

scenarioSelect.addEventListener('change', () => {
  active = scenarioSelect.value;
  save('Cenário selecionado.');
});
compareSelect.addEventListener('change', render);
options(missionSelect, missions, missionId);
missionSelect.addEventListener('change', () => {
  missionId = missionSelect.value;
  save('Desafio selecionado.');
});
runButton.addEventListener('click', () => {
  const scenario = current();
  const mission = missions.find(({ id }) => id === missionId);
  const result = get('result');
  const { cost, served, connected } = evaluateNetwork(scenario);
  if (cost > mission.budget) {
    result.textContent = 'Orçamento excedido em ' + (cost - mission.budget) + ' créditos. Ajuste a rede para operar.';
    return;
  }
  if (!scenario.links.length) {
    result.textContent = 'Construa pelo menos um trecho para iniciar a operação.';
    return;
  }
  runButton.disabled = true;
  result.textContent = 'Turno em andamento…';
  const start = performance.now();
  function frame(now) {
    const elapsed = (now - start) / 1000;
    draw(scenario, elapsed);
    if (elapsed < shiftSeconds) {
      animation = requestAnimationFrame(frame);
      return;
    }
    animation = null;
    runButton.disabled = false;
    const won = connected === districts.length && served >= mission.target;
    result.textContent = (won ? 'Missão concluída! ' : 'Meta pendente. ') +
      served + ' de ' + mission.target + ' passageiros necessários e ' + connected + '/' + districts.length + ' bairros interligados.';
  }
  animation = requestAnimationFrame(frame);
});
get('duplicate').addEventListener('click', () => {
  const previous = current();
  const copy = structuredClone(previous);
  copy.id = crypto.randomUUID();
  copy.name = 'Variante ' + scenarios.length;
  scenarios.push(copy);
  active = copy.id;
  save('Variante criada. Edite a rede para comparar as alterações.');
  compareSelect.value = previous.id;
  render();
});
get('export').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify({ version: 1, active, scenarios }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const download = document.createElement('a');
  download.href = url;
  download.download = 'tracado-redes.json';
  download.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  announce('Exportação JSON iniciada.');
});
render();
