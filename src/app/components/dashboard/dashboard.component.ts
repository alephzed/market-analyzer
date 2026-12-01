import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StockValuationComponent } from "../stock-valuation/stock-valuation.component";
import { CoefficientsComponent } from "../coefficients/coefficients.component";
import { EarningsComponent } from "../earnings/earnings.component";
import { StockAnalyzerService } from 'src/app/services/stock-analyzer.service';
import { ModelService } from 'src/app/services/model.service';
import { QuoteService } from 'src/app/services/quote.service';
import { Observable, Subscription, defer, repeat, retry, switchMap, timer } from 'rxjs';
import { QuoteData, ValuationData } from 'src/app/models/valuationdata';
import { Store } from '@ngrx/store';
import { AppState } from 'src/app/store/reducers';
import { QuoteState } from 'src/app/store/reducers/quote.reducer';

/** How often prices are refreshed while the market is open. */
const OPEN_POLL_MS = 5_000;
/**
 * While the market is closed, polling waits for the next open, but checks
 * at least this often in case the computer slept or its clock drifted.
 */
const CLOSED_POLL_MAX_MS = 30 * 60_000;
/** Wait before trying again after a failed request. */
const RETRY_DELAY_MS = 30_000;

@Component({
    selector: 'app-dashboard',
    standalone: true,
    templateUrl: './dashboard.component.html',
    styleUrl: './dashboard.component.scss',
    imports: [CommonModule, StockValuationComponent, CoefficientsComponent, EarningsComponent]
})
export class DashboardComponent implements OnInit, OnDestroy{
    analyzerSubscription!: Subscription;
    quoteSubscription!: Subscription;
    public valuationData!: ValuationData;
    public quoteData!: QuoteData;

    id!: string;
    quoteItem$!: Observable<QuoteState>;
    val!: string;
    
    constructor(private stockAnalyzerService: StockAnalyzerService, private quoteService: QuoteService,
        private store: Store<AppState>, private modelService: ModelService) {

    }

    ngOnDestroy(): void {
        this.analyzerSubscription.unsubscribe();
        this.quoteSubscription.unsubscribe();
    }

    ngOnInit(): void {
        this.quoteItem$ = this.store.select((store) => store.quote);
        this.quoteItem$.subscribe((s) => {
          this.val = s.quote.name;
        });
        // Restart polling right away under a newly picked model.
        this.analyzerSubscription = this.modelService.selected$
            .pipe(
                switchMap((model) => this.poll(() => this.stockAnalyzerService.getData(model)))
            ).subscribe( res => {
                this.valuationData = res
            })
        this.quoteSubscription = this.poll(() => this.quoteService.getData(this.val))
            .subscribe( res => {
                this.quoteData = res
            })
    }

    /**
     * Calls request now, then again after pollDelay() - every few seconds
     * while the market is open, rarely while it is closed. After a failed
     * request it keeps going instead of stopping for good.
     */
    private poll<T>(request: () => Observable<T>): Observable<T> {
        return defer(request).pipe(
            repeat({ delay: () => timer(this.pollDelay()) }),
            retry({ delay: () => timer(RETRY_DELAY_MS) })
        );
    }

    /** Milliseconds until the next poll, from the market hours in the latest quote. */
    private pollDelay(): number {
        const status = this.quoteData?.market_status;
        if (!status || status.is_open) {
            return OPEN_POLL_MS;
        }
        const untilOpen = Date.parse(status.next_open) - Date.now();
        return Math.min(Math.max(untilOpen, OPEN_POLL_MS), CLOSED_POLL_MAX_MS);
    }

}
