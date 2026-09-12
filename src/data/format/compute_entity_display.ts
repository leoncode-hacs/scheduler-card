import { computeEntity } from "../../lib/entity";
import { isDefined } from "../../lib/is_defined";
import { matchPattern } from "../../lib/patterns";
import { HomeAssistant } from "../../lib/types";
import { CustomConfig } from "../../types";

export const entityDisplayContextChanged = (previous: HomeAssistant | undefined, current: HomeAssistant): boolean =>
  !previous || previous.entities !== current.entities || previous.devices !== current.devices || previous.areas !== current.areas;

export const computeEntityDisplay = (entityId: string, hass: HomeAssistant, customize?: CustomConfig): string => {
  const customNames = Object.entries(customize || {})
    .filter(([key, value]) => matchPattern(key, entityId) && value.name)
    .map(([, value]) => value.name)
    .filter(isDefined);
  if (customNames.length) return customNames[0];

  const name = hass.states[entityId]?.attributes.friendly_name || computeEntity(entityId).replace(/_/g, " ");
  const entity = hass.entities?.[entityId];
  const areaId = entity?.area_id || (entity?.device_id ? hass.devices?.[entity.device_id]?.area_id : undefined);
  const areaName = areaId ? hass.areas?.[areaId]?.name.trim() : undefined;
  if (!areaName) return name;

  // Preserve names that already start with the complete area name, but do not
  // confuse e.g. the area "Bad" with the entity name "Badezimmer Thermostat".
  const normalizedName = name.trim().toLocaleLowerCase();
  const normalizedArea = areaName.toLocaleLowerCase();
  if (normalizedName.startsWith(normalizedArea)) {
    const suffix = normalizedName.slice(normalizedArea.length);
    if (!suffix || /^[\s·:–—-]/.test(suffix)) return name;
  }
  return `${areaName} · ${name}`;
};
