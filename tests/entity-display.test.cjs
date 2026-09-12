const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
}).outputText, filename);
const { computeEntityDisplay, entityDisplayContextChanged } = require('../src/data/format/compute_entity_display.ts');
const { computeScheduleDisplay } = require('../src/data/format/compute_schedule_display.ts');

function fixture() {
  return {
    states: { 'climate.bad': { attributes: { friendly_name: 'Thermostat' } } },
    entities: { 'climate.bad': { device_id: 'radiator' } },
    devices: { radiator: { area_id: 'bathroom' } },
    areas: { bathroom: { name: 'Bad' }, office: { name: 'Büro' } }
  };
}
test('inherits the device area (Better Thermostat setup)', () => {
  assert.equal(computeEntityDisplay('climate.bad', fixture()), 'Bad · Thermostat');
});
test('explicit entity area takes precedence over the device', () => {
  const hass = fixture(); hass.entities['climate.bad'].area_id = 'office';
  assert.equal(computeEntityDisplay('climate.bad', hass), 'Büro · Thermostat');
});
test('unknown explicit area does not mislabel the entity with the device area', () => {
  const hass = fixture(); hass.entities['climate.bad'].area_id = 'deleted';
  assert.equal(computeEntityDisplay('climate.bad', hass), 'Thermostat');
});
for (const registry of ['entities', 'devices', 'areas']) {
  test(`missing ${registry} keeps the friendly name and late arrival adds the area`, () => {
    const hass = fixture(); const old = { ...hass, [registry]: undefined };
    assert.equal(computeEntityDisplay('climate.bad', old), 'Thermostat');
    assert.equal(entityDisplayContextChanged(old, hass), true);
    assert.equal(computeEntityDisplay('climate.bad', hass), 'Bad · Thermostat');
  });
}
test('custom names including wildcard matches have priority', () => {
  assert.equal(computeEntityDisplay('climate.bad', fixture(), { 'climate.*': { name: 'Mein Heizkörper' } }), 'Mein Heizkörper');
  assert.equal(computeEntityDisplay('climate.bad', fixture(), { 'climate.bad': { name: '' } }), 'Bad · Thermostat');
});
for (const name of ['Bad', 'Bad Thermostat', 'bad · Thermostat', 'Bad-Thermostat', 'Bad: Thermostat']) {
  test(`does not duplicate the existing area in ${name}`, () => {
    const hass = fixture(); hass.states['climate.bad'].attributes.friendly_name = name;
    assert.equal(computeEntityDisplay('climate.bad', hass), name);
  });
}
test('does not mistake a partial word for an existing area', () => {
  const hass = fixture(); hass.states['climate.bad'].attributes.friendly_name = 'Badezimmer Thermostat';
  assert.equal(computeEntityDisplay('climate.bad', hass), 'Bad · Badezimmer Thermostat');
});
test('handles missing entities and friendly names', () => {
  const hass = fixture(); delete hass.states['climate.bad'].attributes.friendly_name;
  assert.equal(computeEntityDisplay('climate.bad', hass), 'bad');
  assert.equal(computeEntityDisplay('climate.missing_entity', hass), 'missing entity');
});
test('area rename, reassignment, removal and stable registry snapshots', () => {
  const previous = fixture(); const current = { ...previous, areas: { bathroom: { name: 'Gästebad' } } };
  assert.equal(entityDisplayContextChanged(previous, current), true);
  assert.equal(computeEntityDisplay('climate.bad', current), 'Gästebad · Thermostat');
  const moved = { ...previous, devices: { radiator: { area_id: 'office' } } };
  assert.equal(computeEntityDisplay('climate.bad', moved), 'Büro · Thermostat');
  assert.equal(computeEntityDisplay('climate.bad', { ...previous, devices: {} }), 'Thermostat');
  assert.equal(entityDisplayContextChanged(previous, { ...previous }), false);
});
test('overview formats multiple targets with their own areas without changing IDs', () => {
  const hass = fixture(); hass.states['climate.office'] = { attributes: { friendly_name: 'Thermostat' } };
  hass.entities['climate.office'] = { area_id: 'office' };
  const schedule = { next_entries: [0], entries: [{ slots: [{ actions: [{ service: 'climate.set_temperature', target: { entity_id: ['climate.bad', 'climate.office'] } }] }] }] };
  const before = JSON.stringify(schedule);
  assert.deepEqual(computeScheduleDisplay(schedule, 'entity', hass), ['Bad · Thermostat, Büro · Thermostat']);
  assert.equal(JSON.stringify(schedule), before);
});
