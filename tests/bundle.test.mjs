import assert from 'node:assert/strict';
import { test, after } from 'node:test';
import { readFileSync } from 'node:fs';
import { Window } from 'happy-dom';
const window = new Window({ url: 'http://localhost' });
window.eval(readFileSync(new URL('../dist/scheduler-card.js', import.meta.url), 'utf8'));
after(() => window.happyDOM.abort());
function fixture() {
  return {
    states: { 'climate.bad': { entity_id: 'climate.bad', attributes: { friendly_name: 'Thermostat' } } },
    entities: { 'climate.bad': { device_id: 'radiator' } },
    devices: { radiator: { area_id: 'bad' } }, areas: { bad: { name: 'Bad' } },
    services: {}, language: 'de', locale: { language: 'de' }, localize: key => key,
  };
}
test('release bundle registers the compatible card and editor', () => {
  for (const tag of ['scheduler-card', 'scheduler-entity-picker', 'dialog-scheduler-editor', 'dialog-select-entities']) {
    assert.ok(window.customElements.get(tag), tag);
  }
});
test('rendered multi-select chips and searchable options show the room and retain IDs', async () => {
  const picker = window.document.createElement('scheduler-entity-picker');
  picker.firstUpdated = async () => {};
  picker.hass = fixture(); picker.value = ['climate.bad']; picker.multiple = true;
  window.document.body.append(picker); await picker.updateComplete;
  let chips = picker.shadowRoot.querySelector('scheduler-chip-set');
  assert.equal(chips.items[0].name, 'Bad · Thermostat');
  assert.equal(chips.items[0].value, 'climate.bad');
  picker.hass = { ...picker.hass, areas: { bad: { name: 'Gästebad' } } };
  await picker.updateComplete;
  chips = picker.shadowRoot.querySelector('scheduler-chip-set');
  assert.equal(chips.items[0].name, 'Gästebad · Thermostat');
  picker.value = []; await picker.updateComplete;
  const options = picker.shadowRoot.querySelector('ha-generic-picker').getItems();
  assert.equal(options[0].primary, 'Gästebad · Thermostat');
  assert.equal(options[0].secondary, 'climate.bad');
  picker.remove();
});
test('single selection renders the same area label', async () => {
  const picker = window.document.createElement('scheduler-entity-picker');
  picker.firstUpdated = async () => {}; picker.hass = fixture(); picker.value = ['climate.bad'];
  window.document.body.append(picker); await picker.updateComplete;
  const generic = picker.shadowRoot.querySelector('ha-generic-picker');
  const oldItems = generic.getItems;
  const oldRenderer = generic.valueRenderer;
  assert.equal(oldItems()[0].primary, 'Bad · Thermostat');
  assert.equal(oldItems(), oldItems(), 'the options snapshot is stable within one render');
  picker.hass = { ...picker.hass, areas: { bad: { name: 'Büro' } } };
  await picker.updateComplete;
  assert.notEqual(generic.getItems, oldItems, 'an open popup receives a new callback');
  assert.notEqual(generic.valueRenderer, oldRenderer, 'the selected field is invalidated');
  assert.equal(generic.getItems()[0].primary, 'Büro · Thermostat');
  picker.remove();
});
test('open schedule editor accepts registry arrivals and state-name updates', () => {
  const editor = window.document.createElement('dialog-scheduler-editor');
  const old = fixture(); editor.hass = { ...old, areas: { bad: { name: 'Büro' } } };
  assert.equal(editor.shouldUpdate(new Map([['hass', old]])), true);
  editor.hass = { ...old, states: { ...old.states } };
  assert.equal(editor.shouldUpdate(new Map([['hass', old]])), true);
  editor.hass = { ...old };
  assert.equal(editor.shouldUpdate(new Map([['hass', old]])), false);
});
test('card refreshes area changes and target renames even if schedule state is unchanged', () => {
  const card = window.document.createElement('scheduler-card'); const old = fixture();
  card.translationsLoaded = true;
  card.schedules = [{ entity_id: 'switch.schedule', entries: [{ slots: [{ actions: [{ target: { entity_id: 'climate.bad' } }] }] }] }];
  card.hass = { ...old, areas: { bad: { name: 'Büro' } } };
  assert.equal(card.shouldUpdate(new Map([['hass', old]])), true);
  card.hass = { ...old, states: { ...old.states, 'climate.bad': { attributes: { friendly_name: 'Heizung' } } } };
  assert.equal(card.shouldUpdate(new Map([['hass', old]])), true);
  card.hass = { ...old };
  assert.equal(card.shouldUpdate(new Map([['hass', old]])), false);
});
test('configuration selection rebuilds names when registry data changes', () => {
  const dialog = window.document.createElement('dialog-select-entities'); const old = fixture();
  dialog.hass = { ...old, areas: { bad: { name: 'Büro' } } };
  let rebuilt = 0; dialog.loadOptions = () => rebuilt++;
  assert.equal(dialog.shouldUpdate(new Map([['hass', old]])), true);
  assert.equal(rebuilt, 1);
});
