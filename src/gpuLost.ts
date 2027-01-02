const LOST = 'La carte graphique a cessé de répondre. La partie en cours a été enregistrée.';
const LOST_UNSAVED = 'La carte graphique a cessé de répondre. Ce navigateur ne garde pas la partie en cours.';

/** Prévient une seule fois, et jamais pour un arrêt voulu. */
export function watchGpuLoss(device: Pick<GPUDevice, 'lost'>, onLost: () => void): void {
  void device.lost.then(({ reason }) => {
    if (reason !== 'destroyed') onLost();
  });
}

/** La scène ne se refait pas sur place : tout ce qu’elle a envoyé au GPU est perdu. */
export function showGpuLost(saved: boolean): void {
  const status = document.querySelector<HTMLElement>('#status');
  if (!status) return;
  for (const cover of document.querySelectorAll<HTMLElement>('#loading, #home')) cover.hidden = true;
  const text = document.createElement('p');
  text.textContent = saved ? LOST : LOST_UNSAVED;
  const reload = document.createElement('button');
  reload.type = 'button';
  reload.className = 'hud-btn px-4';
  reload.textContent = 'Recharger le jeu';
  reload.addEventListener('click', () => location.reload());
  const box = document.createElement('div');
  box.append(text, reload);
  status.replaceChildren(box);
  status.hidden = false;
  reload.focus();
}
