import { Component, ElementRef, inject, OnDestroy, signal, ViewChild } from '@angular/core';
import { HttpErrorResponse, HttpEventType } from '@angular/common/http';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { PlayerComponent } from '../player/player';
import { Track } from '../../shared/models/track.model';
import { TrackService } from '../../shared/services/track.service';

const MAX_FILE_SIZE = 25 * 1024 * 1024;
const ALLOWED_AUDIO_TYPES = new Set([
  'audio/mpeg',
  'audio/wav',
  'audio/x-wav',
  'audio/ogg',
  'audio/mp4',
  'audio/x-m4a',
]);

@Component({
  imports: [ReactiveFormsModule, MatSnackBarModule, PlayerComponent],
  templateUrl: './tracks-page.html',
  styleUrl: './tracks-page.css',
})
export class TracksPageComponent implements OnDestroy {
  private readonly service = inject(TrackService);
  private readonly snackBar = inject(MatSnackBar);
  @ViewChild('fileInput') private fileInput?: ElementRef<HTMLInputElement>;

  readonly tracks = signal<Track[]>([]);
  readonly totalTracks = signal(0);
  readonly page = signal(1);
  readonly pages = signal(1);
  readonly loading = signal(false);
  readonly loadingError = signal('');
  readonly uploading = signal(false);
  readonly uploadProgress = signal<number | null>(null);
  readonly uploadError = signal('');
  readonly uploadSuccess = signal('');
  readonly audioUrl = signal('');
  readonly currentTrack = signal<Track | null>(null);
  readonly audioLoading = signal(false);
  readonly audioError = signal('');
  readonly deletingTrackId = signal<string | null>(null);
  readonly title = new FormControl('', { nonNullable: true });
  readonly search = new FormControl('', { nonNullable: true });
  file?: File;
  private reloadAfterLoad = false;

  constructor() {
    this.load();
  }

  choose(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    this.uploadError.set('');
    this.uploadSuccess.set('');
    this.file = undefined;

    if (!file) return;
    if (!ALLOWED_AUDIO_TYPES.has(file.type)) {
      this.uploadError.set('Format non accepté. Choisissez un fichier MP3, WAV, OGG ou M4A.');
      input.value = '';
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      this.uploadError.set('Le fichier dépasse la taille maximale de 25 Mo.');
      input.value = '';
      return;
    }

    this.file = file;
  }

  load(): void {
    if (this.loading()) return;
    this.loadingError.set('');
    this.loading.set(true);
    this.service.list(this.page(), 5, this.search.value).subscribe({
      next: (response) => {
        this.tracks.set(response.items);
        this.totalTracks.set(response.total);
        this.pages.set(response.pages);
        this.finishLoad();
      },
      error: () => {
        this.loadingError.set('Impossible de charger les pistes. Veuillez réessayer.');
        this.finishLoad();
      },
    });
  }

  go(page: number): void {
    if (this.loading() || page < 1 || page > this.pages() || page === this.page()) return;
    this.page.set(page);
    this.load();
  }

  pageNumbers(): number[] {
    const visiblePageCount = 5;
    const firstPage = Math.max(
      1,
      Math.min(this.page() - Math.floor(visiblePageCount / 2), this.pages() - visiblePageCount + 1),
    );
    const lastPage = Math.min(this.pages(), firstPage + visiblePageCount - 1);
    return Array.from({ length: lastPage - firstPage + 1 }, (_, index) => firstPage + index);
  }

  searchTracks(): void {
    this.page.set(1);
    this.load();
  }

  clearSearch(): void {
    this.search.setValue('');
    this.searchTracks();
  }

  upload(): void {
    const file = this.file;
    if (!file || this.uploading()) return;

    this.uploadError.set('');
    this.uploadSuccess.set('');
    this.uploading.set(true);
    this.uploadProgress.set(0);
    this.service.upload(file, this.title.value.trim() || file.name).subscribe({
      next: (event) => {
        if (event.type === HttpEventType.UploadProgress) {
          this.uploadProgress.set(
            event.total ? Math.round((event.loaded / event.total) * 100) : null,
          );
          return;
        }
        if (event.type !== HttpEventType.Response) return;

        const track = event.body;
        if (!track) {
          this.uploading.set(false);
          this.uploadProgress.set(null);
          this.uploadError.set('Le serveur a terminé l’envoi sans retourner la piste.');
          return;
        }

        this.uploading.set(false);
        this.uploadProgress.set(100);
        this.uploadSuccess.set(`« ${track.title} » a bien été ajouté.`);
        this.snackBar.open('Piste ajoutée avec succès.', 'Fermer', {
          duration: 4000,
          panelClass: ['gpc-snackbar-success'],
        });
        this.title.setValue('');
        this.file = undefined;
        if (this.fileInput) this.fileInput.nativeElement.value = '';
        this.page.set(1);
        if (this.loading()) this.reloadAfterLoad = true;
        else this.load();
      },
      error: (error: unknown) => {
        this.uploading.set(false);
        this.uploadProgress.set(null);
        const message = this.getErrorMessage(error, 'Échec de l’envoi du fichier.');
        this.uploadError.set(message);
        this.snackBar.open(message, 'Fermer', {
          duration: 5000,
          panelClass: ['gpc-snackbar-error'],
        });
      },
    });
  }

  deleteTrack(track: Track): void {
    if (this.deletingTrackId()) return;
    if (!window.confirm(`Supprimer définitivement « ${track.title} » ?`)) return;

    this.deletingTrackId.set(track.id);
    this.service.delete(track.id).subscribe({
      next: () => {
        const remainingTracks = this.tracks().filter((item) => item.id !== track.id);
        this.tracks.set(remainingTracks);
        if (remainingTracks.length === 0 && this.page() > 1) {
          this.page.update((page) => page - 1);
        }
        this.snackBar.open(`« ${track.title} » a été supprimé.`, 'Fermer', {
          duration: 4000,
          panelClass: ['gpc-snackbar-success'],
        });
        this.deletingTrackId.set(null);
        this.reloadTracks();
      },
      error: (error: unknown) => {
        this.deletingTrackId.set(null);
        const message = error instanceof HttpErrorResponse && error.status === 404
          ? 'Cette piste est introuvable ou vous n’êtes pas autorisé à la supprimer.'
          : this.getErrorMessage(error, 'Impossible de supprimer cette piste.');
        this.snackBar.open(message, 'Fermer', {
          duration: 5000,
          panelClass: ['gpc-snackbar-error'],
        });
        if (error instanceof HttpErrorResponse && error.status === 404) this.reloadTracks();
      },
    });
  }

  play(track: Track): void {
    if (this.audioLoading()) return;
    this.audioError.set('');
    this.audioLoading.set(true);
    this.service.audio(track.id).subscribe({
      next: (blob) => {
        const previousUrl = this.audioUrl();
        if (previousUrl) URL.revokeObjectURL(previousUrl);
        this.audioUrl.set(URL.createObjectURL(blob));
        this.currentTrack.set(track);
        this.audioLoading.set(false);
      },
      error: (error: unknown) => {
        this.audioLoading.set(false);
        this.audioError.set(this.getErrorMessage(error, 'Impossible de charger ce morceau.'));
      },
    });
  }

  formatSize(bytes: number): string {
    return `${(bytes / (1024 * 1024)).toFixed(2)} Mo`;
  }

  formatAudioType(mimeType: string): string {
    switch (mimeType) {
      case 'audio/mpeg': return 'MP3';
      case 'audio/wav':
      case 'audio/x-wav': return 'WAV';
      case 'audio/ogg': return 'OGG';
      case 'audio/mp4':
      case 'audio/x-m4a': return 'M4A';
      default: return mimeType.replace('audio/', '').toUpperCase();
    }
  }

  formatDate(value: string): string {
    return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(new Date(value));
  }

  ngOnDestroy(): void {
    const url = this.audioUrl();
    if (url) URL.revokeObjectURL(url);
  }

  private getErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      const message = error.error?.message;
      if (typeof message === 'string' && message.trim()) return message;
    }
    return fallback;
  }

  private finishLoad(): void {
    this.loading.set(false);
    if (this.reloadAfterLoad) {
      this.reloadAfterLoad = false;
      this.load();
    }
  }

  private reloadTracks(): void {
    if (this.loading()) this.reloadAfterLoad = true;
    else this.load();
  }
}
