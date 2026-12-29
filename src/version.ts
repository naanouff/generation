export type BuildSource = {
  /** Nombre de commits : il augmente à chaque livraison, sans compteur à tenir. */
  count: string;
  commit: string;
  modified: boolean;
};

/** Le « + » signale des changements non commités : le commit seul ne redonne pas ce build. */
export function formatBuild({ count, commit, modified }: BuildSource): string {
  return `${count}.${commit}${modified ? '+' : ''}`;
}

export function formatVersion(version: string, build: string): string {
  return build ? `Version ${version} · build ${build}` : `Version ${version}`;
}

export function paintVersion(root: ParentNode, version: string, build: string): void {
  for (const node of root.querySelectorAll('[data-version]')) {
    node.textContent = formatVersion(version, build);
  }
}
