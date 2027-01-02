import type { Colony } from '../../game/colony';
import { bodyOf } from '../../gameView/inhabitantBody';
import { bodyModelUrls } from '../blockout/inhabitantModels';
import { campModelUrls, LAND_MODEL_URLS } from '../blockout/modelPrefetch';
import { structureModel } from '../blockout/structureModels';
import type { InhabitantBody } from '../layout';

/** Les corps que porte une partie. */
export function runBodies(colony: Pick<Colony, 'people'>): InhabitantBody[] {
  return [...new Set(colony.people.filter(({ alive }) => alive).map(bodyOf))];
}

/** Ce qu’il faut avoir reçu pour montrer une partie : la vallée, ses habitants et leurs ouvrages. */
export function runModelUrls(colony: Pick<Colony, 'people' | 'structures'>): string[] {
  const structures = colony.structures.flatMap(({ kind }) => {
    const model = structureModel(kind);
    return model ? [model, ...(model.empty ? [model.empty] : []), ...(model.props ?? [])].map(({ url }) => url) : [];
  });
  return [...new Set([...LAND_MODEL_URLS, ...runBodies(colony).flatMap(bodyModelUrls), ...structures])];
}

/** Le reste, à charger en fond une fois la partie à l’écran. */
export function lateModelUrls(colony: Pick<Colony, 'people' | 'structures'>): string[] {
  const first = new Set(runModelUrls(colony));
  return campModelUrls().filter((url) => !first.has(url));
}
