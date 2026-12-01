import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, catchError, distinctUntilChanged, map, of, shareReplay } from 'rxjs';
import { environment } from 'src/environments/environment';
import { ValuationModel, ValuationModels } from '../models/valuationmodel';

const STORAGE_KEY = 'valuationModel';

/**
 * Which fair-value model the app shows. The choices come from the backend's
 * /models endpoint; the selection is remembered in this browser.
 */
@Injectable({
  providedIn: 'root'
})
export class ModelService {

  /** The models the backend offers; empty if /models can't be reached. */
  readonly models$: Observable<ValuationModel[]>;

  private readonly selected = new BehaviorSubject<string | null>(readStored());

  /**
   * The selected model's name, or null for the backend's default. Pages pass
   * it to their data services and refetch when it changes.
   */
  readonly selected$: Observable<string | null> = this.selected.pipe(distinctUntilChanged());

  constructor(private http: HttpClient) {
    this.models$ = this.http.get<ValuationModels>(`${environment.apiUrl}/models`).pipe(
      map((response) => response.models),
      catchError((error) => {
        console.error('Could not load valuation models', error);
        return of([]);
      }),
      shareReplay(1)
    );

    // Drop a remembered model the backend no longer offers.
    this.models$.subscribe((models) => {
      const current = this.selected.value;
      if (current && models.length && !models.some((m) => m.name === current)) {
        this.select(null);
      }
    });
  }

  get current(): string | null {
    return this.selected.value;
  }

  select(name: string | null): void {
    try {
      if (name) {
        localStorage.setItem(STORAGE_KEY, name);
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Storage can be unavailable (e.g. private mode); the choice still applies for this session.
    }
    this.selected.next(name);
  }
}

function readStored(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}
