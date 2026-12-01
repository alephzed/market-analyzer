import { Component, OnInit } from '@angular/core';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { AppState } from './store/reducers';
import { QuoteState } from './store/reducers/quote.reducer';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { AsyncPipe } from '@angular/common';
import { ModelService } from './services/model.service';
import { ValuationModel } from './models/valuationmodel';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatToolbarModule, MatButtonModule,
            MatFormFieldModule, MatSelectModule, AsyncPipe],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnInit {

  title = 'market-analyzer';
  quoteItem$!: Observable<QuoteState>;
  val!: string;


  readonly models$: Observable<ValuationModel[]>;

  constructor(private store: Store<AppState>, private modelService: ModelService) {
    this.models$ = this.modelService.models$;
  }

  /** The model shown as selected: the user's pick, else the backend's default. */
  selectedName(models: ValuationModel[]): string | undefined {
    return this.modelService.current ?? models.find((m) => m.default)?.name;
  }

  labelOf(name: string | undefined, models: ValuationModel[]): string {
    return models.find((m) => m.name === name)?.label ?? '';
  }

  /** Picking the default stores no preference, so the app follows the backend's default. */
  selectModel(name: string, models: ValuationModel[]): void {
    const isDefault = models.find((m) => m.name === name)?.default;
    this.modelService.select(isDefault ? null : name);
  }

  ngOnInit(): void {
    this.quoteItem$ = this.store.select((store) => store.quote);
    this.quoteItem$.subscribe((s) => {
      this.val = s.quote.name;
    });
    console.log(this.val);
  }
}
