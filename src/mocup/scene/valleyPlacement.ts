import { VALLEY } from '../../game/model/valley';
import { setPlacementTerrain } from '../../game/systems/placement';
import { sampleRiverHit } from '../blockout/valleyElevation';
import { distanceToRiver, sampleValleyHeight, type ValleyHeightfield } from '../blockout/valleyHeight';

export function bindValleyPlacementTerrain(field: ValleyHeightfield): void {
  setPlacementTerrain({
    heightAt: (x, z) => sampleValleyHeight(field, x, z),
    riverDistance: (x, z) => distanceToRiver(x, z),
    onCampBank: (x, z) => x > sampleRiverHit(x, z).x && Math.hypot(x, z) <= VALLEY.buildRadius,
  });
}
