import { TestBed } from '@angular/core/testing';
import {
  HttpEvent,
  HttpEventType,
  provideHttpClient,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Page } from '../models/page.model';
import { Track } from '../models/track.model';
import { TrackService } from './track.service';


describe('TrackService', () => {
  let service: TrackService;
  let httpTesting: HttpTestingController;

  const track: Track = {
    id: 'track-1',
    title: 'Blues',
    originalName: 'blues.mp3',
    mimeType: 'audio/mpeg',
    size: 1024,
    createdAt: '2026-10-08T00:00:00.000Z',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), TrackService],
    });
    service = TestBed.inject(TrackService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('transmet la page et la limite dans la requête GET de pagination', () => {
    let result: Page<Track> | undefined;

    service.list(3, 10).subscribe((response) => (result = response));

    const request = httpTesting.expectOne(
      (candidate) => candidate.url === '/api/tracks',
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('page')).toBe('3');
    expect(request.request.params.get('limit')).toBe('10');
    request.flush({ items: [track], page: 3, limit: 10, total: 21, pages: 3 });
    expect(result?.items).toEqual([track]);
  });

  it('transmet le terme de recherche sans espaces superflus', () => {
    service.list(1, 5, '  blues  ').subscribe();

    const request = httpTesting.expectOne(
      (candidate) => candidate.url === '/api/tracks',
    );
    expect(request.request.params.get('q')).toBe('blues');
    request.flush({ items: [track], page: 1, limit: 5, total: 1, pages: 1 });
  });

  it('n’ajoute pas de critère de recherche vide', () => {
    service.list().subscribe();

    const request = httpTesting.expectOne(
      (candidate) => candidate.url === '/api/tracks',
    );
    expect(request.request.params.has('q')).toBe(false);
    request.flush({ items: [], page: 1, limit: 5, total: 0, pages: 1 });
  });

  it('envoie DELETE vers la ressource piste demandée', () => {
    let completed = false;

    service.delete('track-1').subscribe(() => (completed = true));

    const request = httpTesting.expectOne('/api/tracks/track-1');
    expect(request.request.method).toBe('DELETE');
    request.flush(null);
    expect(completed).toBe(true);
  });

  it('envoie les champs multipart et émet les événements de progression', () => {
    const file = new File(['audio bytes'], 'blues.mp3', { type: 'audio/mpeg' });
    const events: HttpEvent<Track>[] = [];

    service.upload(file, 'Blues').subscribe((event) => events.push(event));

    const request = httpTesting.expectOne('/api/tracks');
    expect(request.request.method).toBe('POST');
    expect(request.request.reportProgress).toBe(true);
    expect(request.request.body).toBeInstanceOf(FormData);
    const body = request.request.body as FormData;
    expect(body.get('audio')).toBe(file);
    expect(body.get('title')).toBe('Blues');

    request.event({ type: HttpEventType.UploadProgress, loaded: 50, total: 100 });
    request.flush(track);

    expect(events.map((event) => event.type)).toContain(HttpEventType.UploadProgress);
    const response = events.find((event) => event.type === HttpEventType.Response);
    expect(response?.type === HttpEventType.Response ? response.body : null).toEqual(track);
  });

  it('propage une réponse HTTP en erreur pendant l’upload', () => {
    let status = 0;

    service.upload(new File(['audio'], 'bad.mp3', { type: 'audio/mpeg' }), 'Bad').subscribe({
      error: (error: { status: number }) => (status = error.status),
    });

    const request = httpTesting.expectOne('/api/tracks');
    request.flush(
      { message: 'Format audio non accepté' },
      { status: 400, statusText: 'Bad Request' },
    );
    expect(status).toBe(400);
  });
});
