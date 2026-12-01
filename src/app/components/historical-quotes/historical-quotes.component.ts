import { Component, OnChanges, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HistoricalQuote } from 'src/app/models/valuationdata';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { HistoricalDataService } from 'src/app/services/historical-data.service';
import { MatTabsModule } from '@angular/material/tabs';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { Store } from '@ngrx/store';
import { Observable, Subscription, switchMap } from 'rxjs';
import { AppState } from 'src/app/store/reducers';
import { QuoteState } from 'src/app/store/reducers/quote.reducer';
import { HistoricalChartComponent } from "../../charts/historical-chart/historical-chart.component";
import { HistoricalObserverService } from 'src/app/services/historical-observer.service';
import { ModelService } from 'src/app/services/model.service';

@Component({
    selector: 'app-historical-quotes',
    standalone: true,
    templateUrl: './historical-quotes.component.html',
    styleUrl: './historical-quotes.component.scss',
    imports: [CommonModule, MatTableModule, MatTabsModule, MatSortModule, MatPaginatorModule, MatSlideToggleModule, HistoricalChartComponent]
})
export class HistoricalQuotesComponent implements OnInit, OnChanges, OnDestroy {
  private static readonly COLUMNS = ['date', 'price', 'fairvalue', 'dividend', 'earnings', 'rate_gs10', 'valuation', 'actualprice', 'actualdividend', 'actualearnings'];
  private static readonly GROWTH_COLUMNS = ['earnings_yoy_growth', 'earnings_yoy_acceleration'];

  public displayedColumns: string[] = HistoricalQuotesComponent.COLUMNS;

  /** Show the growth and acceleration of Shiller's reported earnings (table and graph). */
  showGrowth = false;

  setShowGrowth(show: boolean): void {
    this.showGrowth = show;
    this.displayedColumns = show
      ? [...HistoricalQuotesComponent.COLUMNS, ...HistoricalQuotesComponent.GROWTH_COLUMNS]
      : HistoricalQuotesComponent.COLUMNS;
  }

  public historicalData! : HistoricalQuote[];

  quoteItem$!: Observable<QuoteState>;
  val!: string;

  dataSource = new MatTableDataSource<HistoricalQuote>();

   sort!: MatSort;

  @ViewChild(MatSort) 
  set matSort(ms: MatSort) {
    this.sort = ms;
    this.sort.direction = 'desc';
    this.sort.active = 'date';
    this.setDataSourceAttributes();
  }
 
  @ViewChild('paginator')
  set matPaginator(mp: MatPaginator) {
    this.paginator = mp;
    this.setDataSourceAttributes();
  }
  
  paginator!: MatPaginator;

  setDataSourceAttributes() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }   

  private dataSubscription?: Subscription;

  constructor(private historicalDataService: HistoricalDataService, private store: Store<AppState>,
              private historicalObserverService: HistoricalObserverService, private modelService: ModelService) {}

  ngOnDestroy(): void {
    this.dataSubscription?.unsubscribe();
  }

  ngOnInit(): void {
    this.quoteItem$ = this.store.select((store) => store.quote);
    this.quoteItem$.subscribe((s) => {
      this.val = s.quote.name;
    });
    // Reload whenever a different model is picked.
    this.dataSubscription = this.modelService.selected$.pipe(
      switchMap((model) => this.historicalDataService.getData(this.val, model))
    ).subscribe( res => {
      res.calculated_price_fairvalue.forEach( x => {
        var histQuote = <HistoricalQuote>{};
        histQuote.dividend = x.dividend
        histQuote.earnings = x.calculated_earnings
        histQuote.fairvalue = x.calculated_price
        histQuote.date = x.event_time
        histQuote.price = x.current_price
        histQuote.rate_gs10 = x.treasury_yield
        histQuote.actualdividend = x.dividend
        histQuote.actualearnings = x.calculated_earnings
        histQuote.actualprice = x.current_price
        histQuote.valuation = x.current_price / x.calculated_price
        histQuote.provisional = x.provisional
        res.price_fairvalue.push(histQuote)
      });
      
      
      // HistoricalQuote historicalQuote = new HistoricalQuote(); 
      this.dataSource.data = res.price_fairvalue;
      this.historicalObserverService.setHistoricalData(res.price_fairvalue);
    });
    this.dataSource.sort = this.sort;
    this.dataSource.paginator = this.paginator;
  }

  ngOnChanges(): void {
    this.historicalObserverService.setHistoricalData(this.dataSource.data);
  }
}
