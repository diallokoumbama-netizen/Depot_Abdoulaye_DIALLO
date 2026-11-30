import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Track } from '../../shared/models/track.model';
import { TrackService } from '../../shared/services/track.service';
import { TracksPageComponent } from './tracks-page';

describe('TracksPageComponent', () => {
  const track: Track = {
    id: 'track-1',
    title: 'Blues',
    originalName: 'blues.mp3',
    mimeType: 'audio/mpeg',
    size: 1024,
    createdAt: '2026-10-08T00:00:00.000Z',
  };
  const tracksService = {
    list: vi.fn(),
    delete: vi.fn(),
    upload: vi.fn(),
    audio: vi.fn(),
  };
  const snackBar = { open: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    tracksService.list.mockReturnValue(
      of({ items: [track], page: 1, limit: 5, total: 1, pages: 1 }),
    );
    tracksService.delete.mockReturnValue(of(void 0));
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    TestBed.configureTestingModule({
      imports: [TracksPageComponent],
      providers: [{ provide: TrackService, useValue: tracksService }],
    });
    TestBed.overrideProvider(MatSnackBar, { useValue: snackBar });
  });

  it('confirme la suppression, appelle le service et recharge la page', () => {
    const component = TestBed.createComponent(TracksPageComponent).componentInstance;
    expect(tracksService.list).toHaveBeenCalledTimes(1);

    component.deleteTrack(track);

    expect(window.confirm).toHaveBeenCalledWith('Supprimer définitivement « Blues » ?');
    expect(tracksService.delete).toHaveBeenCalledWith('track-1');
    expect(tracksService.list).toHaveBeenCalledTimes(2);
    expect(snackBar.open).toHaveBeenCalledWith(
      '« Blues » a été supprimé.',
      'Fermer',
      expect.objectContaining({ panelClass: ['gpc-snackbar-success'] }),
    );
  });

  it('affiche le nombre total de pistes renvoyé par l’API', () => {
    const component = TestBed.createComponent(TracksPageComponent).componentInstance;

    expect(component.totalTracks()).toBe(1);
  });

  it('affiche une action de suppression dans chaque carte', () => {
    const fixture = TestBed.createComponent(TracksPageComponent);
    fixture.detectChanges();

    const deleteButton = fixture.nativeElement.querySelector(
      'button[aria-label="Supprimer Blues"]',
    );
    expect(deleteButton).not.toBeNull();
  });

  it('ne supprime pas la piste si la confirmation est refusée', () => {
    vi.mocked(window.confirm).mockReturnValue(false);
    const component = TestBed.createComponent(TracksPageComponent).componentInstance;

    component.deleteTrack(track);

    expect(tracksService.delete).not.toHaveBeenCalled();
    expect(snackBar.open).not.toHaveBeenCalled();
  });

  it('empêche les doubles clics pendant la suppression', () => {
    const deletion = new Subject<void>();
    tracksService.delete.mockReturnValue(deletion);
    const component = TestBed.createComponent(TracksPageComponent).componentInstance;

    component.deleteTrack(track);
    component.deleteTrack(track);

    expect(tracksService.delete).toHaveBeenCalledTimes(1);
    expect(component.deletingTrackId()).toBe(track.id);

    deletion.next();
    deletion.complete();

    expect(component.deletingTrackId()).toBeNull();
  });

  it('signale une piste absente ou non autorisée et actualise la liste', () => {
    tracksService.delete.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 404 })),
    );
    const component = TestBed.createComponent(TracksPageComponent).componentInstance;

    component.deleteTrack(track);

    expect(component.deletingTrackId()).toBeNull();
    expect(snackBar.open).toHaveBeenCalledWith(
      'Cette piste est introuvable ou vous n’êtes pas autorisé à la supprimer.',
      'Fermer',
      expect.objectContaining({ panelClass: ['gpc-snackbar-error'] }),
    );
    expect(tracksService.list).toHaveBeenCalledTimes(2);
  });

  it('affiche une erreur de suppression générique et libère l’état de suppression', () => {
    tracksService.delete.mockReturnValue(
      throwError(() => new Error('Network error')),
    );
    const component = TestBed.createComponent(TracksPageComponent).componentInstance;

    component.deleteTrack(track);

    expect(component.deletingTrackId()).toBeNull();
    expect(snackBar.open).toHaveBeenCalledWith(
      'Impossible de supprimer cette piste.',
      'Fermer',
      expect.objectContaining({ panelClass: ['gpc-snackbar-error'] }),
    );
    expect(tracksService.list).toHaveBeenCalledTimes(1);
  });

  it('recherche dans la bibliothèque à partir de la première page', () => {
    const component = TestBed.createComponent(TracksPageComponent).componentInstance;
    component.page.set(3);
    component.search.setValue(' blues ');

    component.searchTracks();

    expect(component.page()).toBe(1);
    expect(tracksService.list).toHaveBeenLastCalledWith(1, 5, ' blues ');
  });

  it('affiche les numéros autour de la page active et limite la plage à cinq pages', () => {
    const component = TestBed.createComponent(TracksPageComponent).componentInstance;
    component.pages.set(12);
    component.page.set(7);

    expect(component.pageNumbers()).toEqual([5, 6, 7, 8, 9]);

    component.page.set(1);
    expect(component.pageNumbers()).toEqual([1, 2, 3, 4, 5]);

    component.page.set(12);
    expect(component.pageNumbers()).toEqual([8, 9, 10, 11, 12]);
  });

  it('permet d’aller directement à un numéro de page', () => {
    const component = TestBed.createComponent(TracksPageComponent).componentInstance;
    component.pages.set(3);

    component.go(2);

    expect(component.page()).toBe(2);
    expect(tracksService.list).toHaveBeenLastCalledWith(2, 5, '');
  });
});
