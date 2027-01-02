import { TransformComponent, type Engine, type World } from '@naanouff/w3dts-core';
import type { mat4 } from 'gl-matrix';
import { agentMarkHeadOffset } from '../../gameView/agentMarks';
import { cameraViewProjection, projectWorldToScreen, type ScreenPoint } from './valleyPick';

export function projectAgentMarkAnchor(
  viewProjection: mat4,
  position: readonly [number, number, number],
  scale: number,
  width: number,
  height: number
): ScreenPoint | null {
  const screen = projectWorldToScreen(
    viewProjection,
    [position[0], position[1] + agentMarkHeadOffset(scale), position[2]],
    width,
    height
  );
  if (!screen) return null;
  if (screen.x < 0 || screen.y < 0 || screen.x > width || screen.y > height) return null;
  return screen;
}

export function projectColonyAgentMarks(
  engine: Engine,
  canvas: HTMLCanvasElement,
  world: World,
  people: readonly { id: string }[],
  entities: readonly (number | undefined)[],
  shown: readonly boolean[]
): Map<string, ScreenPoint | null> {
  const anchors = new Map<string, ScreenPoint | null>();
  const viewProjection = cameraViewProjection(engine);
  if (!viewProjection) return anchors;
  const width = canvas.clientWidth || canvas.width;
  const height = canvas.clientHeight || canvas.height;
  people.forEach((person, index) => {
    if (!shown[index]) {
      anchors.set(person.id, null);
      return;
    }
    const entity = entities[index];
    const transform = entity === undefined ? null : world.getComponent(entity, TransformComponent);
    if (!transform) {
      anchors.set(person.id, null);
      return;
    }
    anchors.set(
      person.id,
      projectAgentMarkAnchor(
        viewProjection,
        [transform.position[0], transform.position[1], transform.position[2]],
        transform.scale[1] ?? 1,
        width,
        height
      )
    );
  });
  return anchors;
}
