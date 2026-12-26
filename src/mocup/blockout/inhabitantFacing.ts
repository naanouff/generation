import { canWalkAlongHeading } from './inhabitantGait';
import { BODY_TURN_RATE, turnToward } from './inhabitantLook';
import { wrapAngle } from './navPath';
import type { InhabitantPoint } from './inhabitantSeparation';

export const FACE_RANGE = 2.4;
const FACE_CLEAR = FACE_RANGE + 0.5;
const FACE_DOT = 0.55;

export type FacingAgent = {
  id: number;
  x: number;
  z: number;
  yaw: number;
  walking: boolean;
};

export type FacingYield = {
  reverseYaw: number;
  partnerId: number;
};

export type FacingTurnBackInput = {
  position: InhabitantPoint;
  yaw: number;
  reverseYaw: number;
  speed: number;
  deltaTime: number;
  turnRate?: number;
};

export type FacingTurnBackResult = {
  position: InhabitantPoint;
  yaw: number;
  translating: boolean;
};

export function agentsFaceEachOther(
  a: FacingAgent,
  b: FacingAgent,
  range = FACE_RANGE
): boolean {
  if (!a.walking || !b.walking) return false;
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const distance = Math.hypot(dx, dz);
  if (distance < 1e-5 || distance > range) return false;
  const nx = dx / distance;
  const nz = dz / distance;
  return headingDot(a.yaw, nx, nz) >= FACE_DOT && headingDot(b.yaw, -nx, -nz) >= FACE_DOT;
}

export function chooseFacingYielders(agents: readonly FacingAgent[]): Set<number> {
  const yielders = new Set<number>();
  for (let i = 0; i < agents.length; i += 1) {
    for (let j = i + 1; j < agents.length; j += 1) {
      const left = agents[i]!;
      const right = agents[j]!;
      if (!agentsFaceEachOther(left, right)) continue;
      yielders.add(Math.max(left.id, right.id));
    }
  }
  return yielders;
}

export function refreshFacingYields(
  agents: readonly FacingAgent[],
  active: Map<number, FacingYield>
): void {
  const byId = new Map(agents.map((agent) => [agent.id, agent]));

  for (const [id, current] of [...active.entries()]) {
    const self = byId.get(id);
    const partner = byId.get(current.partnerId);
    if (!self || !partner || Math.hypot(partner.x - self.x, partner.z - self.z) > FACE_CLEAR) {
      active.delete(id);
    }
  }

  for (const id of chooseFacingYielders(agents)) {
    if (active.has(id)) continue;
    const self = byId.get(id);
    if (!self) continue;
    const partner = facingPartner(self, agents);
    if (!partner) continue;
    active.set(id, {
      reverseYaw: wrapAngle(self.yaw + Math.PI),
      partnerId: partner.id,
    });
  }
}

export function stepFacingTurnBack(input: FacingTurnBackInput): FacingTurnBackResult {
  const turnRate = input.turnRate ?? BODY_TURN_RATE;
  const yaw = turnToward(input.yaw, input.reverseYaw, turnRate * input.deltaTime);
  if (!canWalkAlongHeading(yaw, input.reverseYaw)) {
    return {
      position: { x: input.position.x, z: input.position.z },
      yaw,
      translating: false,
    };
  }

  const step = input.speed * input.deltaTime;
  return {
    position: {
      x: input.position.x + Math.sin(input.reverseYaw) * step,
      z: input.position.z + Math.cos(input.reverseYaw) * step,
    },
    yaw,
    translating: true,
  };
}

function facingPartner(self: FacingAgent, agents: readonly FacingAgent[]): FacingAgent | null {
  let best: FacingAgent | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const other of agents) {
    if (other.id === self.id || !agentsFaceEachOther(self, other)) continue;
    const distance = Math.hypot(other.x - self.x, other.z - self.z);
    if (distance >= bestDistance) continue;
    bestDistance = distance;
    best = other;
  }
  return best;
}

function headingDot(yaw: number, nx: number, nz: number): number {
  return Math.sin(yaw) * nx + Math.cos(yaw) * nz;
}
