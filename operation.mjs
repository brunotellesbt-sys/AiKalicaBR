export const modes = {
  Metrô: { cost: 6, capacity: 480, speed: 72 },
  VLT: { cost: 4, capacity: 310, speed: 54 },
  Ônibus: { cost: 2, capacity: 150, speed: 38 },
};

export const districts = [
  { name: 'Mercado', x: 240, y: 310 },
  { name: 'Parque', x: 450, y: 185 },
  { name: 'Biblioteca', x: 660, y: 320 },
  { name: 'Estaleiro', x: 410, y: 440 },
  { name: 'Universidade', x: 735, y: 130 },
];

export const missions = [
  { id: 'bairros', name: 'Ligar os bairros', budget: 650, target: 350 },
  { id: 'pico', name: 'Hora de pico', budget: 515, target: 510 },
  { id: 'economia', name: 'Operação enxuta', budget: 440, target: 500 },
];

const demand = [
  [0, 3, 170], [3, 4, 170], [0, 4, 160],
  [1, 4, 130], [2, 3, 110], [1, 2, 90],
];

export const coverageRadius = 65;
export const shiftSeconds = 8;
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function shortestPath(graph, from, to, remaining) {
  const pending = new Set(graph.keys());
  const times = new Map([[from, 0]]);
  const previous = new Map();
  while (pending.size) {
    let station;
    let bestTime = Infinity;
    for (const candidate of pending) {
      if (times.get(candidate) < bestTime) {
        bestTime = times.get(candidate);
        station = candidate;
      }
    }
    if (station === undefined) return null;
    if (station === to) {
      const route = [];
      while (station !== from) {
        const step = previous.get(station);
        route.push(step.link);
        station = step.from;
      }
      return route;
    }
    pending.delete(station);
    for (const edge of graph.get(station)) {
      if (!pending.has(edge.to) || remaining.get(edge.link) <= 0) continue;
      const arrival = bestTime + edge.time;
      if (arrival >= (times.get(edge.to) ?? Infinity)) continue;
      times.set(edge.to, arrival);
      previous.set(edge.to, { from: station, link: edge.link });
    }
  }
  return null;
}

export function evaluateNetwork(scenario) {
  const stations = new Map(scenario.stations.map((station) => [station.id, station]));
  const graph = new Map(scenario.stations.map(({ id }) => [id, []]));
  const remaining = new Map();
  let cost = stations.size * 20;
  for (const link of scenario.links) {
    const mode = modes[link.mode];
    const length = distance(stations.get(link.from), stations.get(link.to));
    const time = length / mode.speed;
    cost += Math.ceil(length * mode.cost / 10);
    remaining.set(link.id, mode.capacity);
    graph.get(link.from).push({ to: link.to, link: link.id, time });
    graph.get(link.to).push({ to: link.from, link: link.id, time });
  }
  const catchments = districts.map((district) => {
    let nearest = null;
    let bestDistance = coverageRadius;
    for (const station of stations.values()) {
      const gap = distance(district, station);
      if (gap <= bestDistance) {
        nearest = station.id;
        bestDistance = gap;
      }
    }
    return nearest;
  });
  let connected = 0;
  const unseen = new Set(graph.keys());
  while (unseen.size) {
    const first = unseen.values().next().value;
    const component = new Set([first]);
    const queue = [first];
    unseen.delete(first);
    for (const station of queue) {
      for (const { to } of graph.get(station)) {
        if (!unseen.delete(to)) continue;
        queue.push(to);
        component.add(to);
      }
    }
    connected = Math.max(connected, catchments.filter((station) => component.has(station)).length);
  }
  let served = 0;
  for (const [origin, destination, trips] of demand) {
    const from = catchments[origin];
    const to = catchments[destination];
    if (from === null || to === null || from === to) continue;
    let unserved = trips;
    while (unserved > 0) {
      const route = shortestPath(graph, from, to, remaining);
      if (!route) break;
      const boarded = Math.min(unserved, ...route.map((link) => remaining.get(link)));
      for (const link of route) remaining.set(link, remaining.get(link) - boarded);
      served += boarded;
      unserved -= boarded;
    }
  }
  return { cost, served, connected, covered: catchments.filter((station) => station !== null).length };
}
