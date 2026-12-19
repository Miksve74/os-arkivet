import assert from 'node:assert/strict';
import { chronologicalHosts, filterPlaces, timelineYears, clusterPlaces } from '../public/world-map.mjs';

const host = (id, year, season = 'Summer', city = id, secondary = false, status = 'held') =>
  ({ id, raw: { year: String(year), season }, city, secondary, status });
const hosts = [
  host('Stockholm 1912', 1912), host('Aten 1896', 1896), host('London 1908', 1908),
  host('St. Louis 1904', 1904), host('Paris 1900', 1900, 'Summer', 'Paris'),
  host('Paris 1924', 1924, 'Summer', 'Paris'), host('Chamonix 1924', 1924, 'Winter'),
  host('Milano 2026', 2026, 'Winter'), host('Cortina 2026', 2026, 'Winter', 'Cortina', true),
  host('Brisbane 2032', 2032, 'Summer', 'Brisbane', false, 'future'),
];
const base = { from: 1896, to: 1912, query: '', season: '', status: '' };
const at = (opts) => chronologicalHosts(filterPlaces(hosts, { ...base, ...opts })).map(p => p.id);
assert.deepEqual(at({}), ['Stockholm 1912', 'London 1908', 'St. Louis 1904', 'Paris 1900', 'Aten 1896']);
assert.deepEqual(at({ to: 1904 }), ['St. Louis 1904', 'Paris 1900', 'Aten 1896']);
assert.deepEqual(at({ to: 1924 }).slice(0, 3), ['Chamonix 1924', 'Paris 1924', 'Stockholm 1912']);
assert.deepEqual(at({ to: 1924, query: 'paris' }), ['Paris 1924', 'Paris 1900']);
assert.deepEqual(at({ to: 2026, season: 'Winter' }), ['Milano 2026', 'Cortina 2026', 'Chamonix 1924']);
assert.deepEqual(at({ to: 2034, status: 'future' }), ['Brisbane 2032']);
assert.deepEqual(timelineYears(hosts, { ...base, to: 2034 }), [1896, 1900, 1904, 1908, 1912, 1924, 2026, 2032]);
assert.deepEqual(at({ query: 'no matches' }), []);
assert.equal(hosts[0].id, 'Stockholm 1912', 'Sorting leaves the source array intact');
console.log('World map: verified host chronology, repeated hosts, same-year ties and filters');

const nearby=[{coord:[59.33,18.07]},{coord:[59.91,10.75]}];
assert.equal(clusterPlaces(nearby,1).length,1,'nearby places cluster on globe');
assert.equal(clusterPlaces(nearby,5).length,2,'regional zoom separates hosts');
