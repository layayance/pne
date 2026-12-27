import { afterNextRender, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

const blank = () => ({
  format: 'Match', category: 'U12', opponent: '', date: '', location: '',
  note: '', picnic: false, players: '',
});
type Callup = ReturnType<typeof blank>;

@Component({
  selector: 'app-convocations',
  imports: [FormsModule],
  templateUrl: './convocations.html',
  styleUrl: './convocations.scss',
})
export class Convocations {
  readonly busy = signal(false);
  readonly message = signal('');
  readonly entries = signal<Callup[]>([]);
  draft = blank();
  editing: Callup | null = null;

  private readonly storageKey = 'pne.convocations.v1';
  readonly storageWarning = signal('');

  constructor() {
    afterNextRender(() => {
      try {
        const saved = JSON.parse(localStorage.getItem(this.storageKey) ?? '[]');
        if (!Array.isArray(saved) || !saved.every(item =>
          item && Object.entries(blank()).every(([key, value]) => typeof item[key] === typeof value)
        )) throw new Error();
        this.entries.set(saved);
      } catch {
        this.storageWarning.set('Impossible de lire les convocations locales.');
      }
    });
  }

  private persist() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.entries()));
      this.storageWarning.set('');
    } catch {
      this.storageWarning.set('Enregistrement local impossible. Les modifications seront perdues au rechargement.');
    }
  }

  edit(entry: Callup | null) {
    this.editing = entry;
    this.draft = entry ? { ...entry } : blank();
    this.message.set('');
  }

  remove(entry: Callup) {
    this.entries.update(list => list.filter(item => item !== entry));
    this.persist();
    if (this.editing === entry) this.edit(null);
    this.message.set('Convocation supprimée.');
  }

  save() {
    const players = this.draft.players.split('\n').map(name => name.trim()).filter(Boolean);
    if (!players.length || players.length > 20 || !this.draft.opponent.trim()) {
      this.message.set('Indiquez un adversaire ou un tournoi et entre 1 et 20 joueurs.');
      return;
    }
    const entry = { ...this.draft, players: players.join('\n') };
    this.entries.update(list => this.editing
      ? list.map(item => item === this.editing ? entry : item)
      : [entry, ...list]);
    this.persist();
    this.edit(null);
    this.message.set('Convocation prête. Cliquez sur PNG pour la télécharger.');
  }

  private download(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  async exportPng(callup: Callup) {
    this.busy.set(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1350;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error();
      ctx.fillStyle = '#071a35';
      ctx.fillRect(0, 0, 1080, 1350);
      ctx.fillStyle = '#dca541';
      ctx.fillRect(0, 0, 1080, 14);
      ctx.strokeStyle = '#dca541';
      ctx.strokeRect(35, 35, 1010, 1280);
      const logo = new Image();
      logo.src = '/images/logo_pne.jpeg';
      await logo.decode();
      ctx.drawImage(logo, 70, 65, 125, 125);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 48px Arial';
      ctx.fillText('PARIS NORD ÉLITE', 225, 120, 770);
      ctx.fillStyle = '#dca541';
      ctx.font = '24px Arial';
      const tournament = callup.format === 'Tournoi';
      ctx.fillText(
        'CONVOCATION · ' + (tournament ? 'TOURNOI' : 'MATCH') + ' · ' + callup.category,
        225,
        164,
      );
      const write = (text: string, y: number, size: number, color = '#ffffff') => {
        ctx.fillStyle = color;
        ctx.font = `${size}px Arial`;
        ctx.fillText(text, 75, y, 930);
      };
      write((tournament ? '' : 'PARIS NORD ÉLITE / ') + callup.opponent, 255, 36);
      write(
        new Date(callup.date).toLocaleString('fr-FR', { dateStyle: 'full', timeStyle: 'short' }),
        310,
        26,
      );
      write(callup.location || 'Lieu à confirmer', 355, 26, '#dca541');
      // Consignes sous le lieu, avant la liste des joueurs.
      const note = callup.note.trim();
      const picnic = tournament && callup.picnic;
      if (note || picnic) {
        ctx.fillStyle = '#dca541';
        ctx.fillRect(65, 382, 950, 154);
        ctx.fillStyle = '#071a35';
        ctx.font = 'bold 23px Arial';
        ctx.fillText('À PRÉVOIR', 90, 416);
        ctx.font = 'bold 30px Arial';
        const words = (note.charAt(0).toLocaleUpperCase('fr') + note.slice(1)).split(/\s+/);
        let line = '';
        let y = 454;
        for (const word of words) {
          if (line && y === 454 && ctx.measureText(line + ' ' + word).width > 900) {
            ctx.fillText(line, 90, y, 900);
            y += 35;
            line = '';
          }
          line = line ? line + ' ' + word : word;
        }
        if (line) ctx.fillText(line, 90, y, 900);
        if (picnic) ctx.fillText('Prévoir un pique-nique', 90, line ? y + 35 : y, 900);
      }
      const top = note || picnic ? 555 : 400;
      ctx.fillStyle = '#17304f';
      ctx.fillRect(65, top, 950, 1180 - top);
      write('ÉQUIPE CONVOQUÉE', top + 48, 25, '#dca541');
      const players = callup.players
        .split('\n')
        .map((p) => p.trim())
        .filter(Boolean)
        .slice(0, 20);
      players.forEach((name, i) => {
        const column = i >= 10 ? 1 : 0;
        ctx.fillStyle = '#ffffff';
        ctx.font = '27px Arial';
        ctx.fillText(
          `${String(i + 1).padStart(2, '0')}   ${name}`,
          90 + column * 465,
          top + 105 + (i % 10) * 54,
          420,
        );
      });
      ctx.save();
      ctx.fillStyle = '#dca541';
      ctx.fillRect(65, 1190, 950, 60);
      ctx.fillStyle = '#000000';
      ctx.font = 'bold 15px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('Par respect pour le collectif et afin de faciliter l’organisation,', 540, 1215);
      ctx.fillText('merci de me prévenir au plus tôt en cas d’absence ou de retard.', 540, 1236);
      ctx.restore();
      write('PNE · FUTSAL', 1289, 22, '#dca541');
      ctx.textAlign = 'right';
      ctx.font = '18px Arial';
      ctx.fillStyle = '#bac8da';
      ctx.fillText('PARIS NORD ÉLITE', 1005, 1289);
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error())), 'image/png'),
      );
      this.download(blob, `convocation-pne-${callup.category}.png`);
      this.message.set('Convocation PNG téléchargée.');
    } catch {
      this.message.set('Impossible de générer le PNG. Réessayez.');
    } finally {
      this.busy.set(false);
    }
  }
}
