import { Component, Input, OnChanges, OnDestroy, OnInit } from '@angular/core';
import { EChartsOption, SeriesOption } from 'echarts';

/** The part of the chart instance used here (ngx-echarts' chartInit type differs between echarts' type entry points). */
interface ChartInstance {
  getOption(): Record<string, unknown>;
}
import { Subscription } from 'rxjs';
import { NgxEchartsDirective, provideEchartsCore } from 'ngx-echarts';
import { HistoricalQuote } from 'src/app/models/valuationdata';
import { HistoricalObserverService } from 'src/app/services/historical-observer.service';
import { GROWTH_COLORS, accelerationBarColor, formatPercent, formatPoints, legendItems } from '../growth-style';

/** Shiller's reported earnings swing far past this after crashes (+794% in 2010), flattening the rest. */
const GROWTH_AXIS_LIMIT = 100;

@Component({
  selector: 'app-historical-chart',
  standalone: true,
  imports: [NgxEchartsDirective],
  templateUrl: './historical-chart.component.html',
  styleUrl: './historical-chart.component.scss',
  providers: [
    provideEchartsCore({
      echarts: () => import('echarts')
    }),
  ],
})
export class HistoricalChartComponent implements OnInit, OnChanges, OnDestroy {

  /** Overlay the growth and acceleration of Shiller's reported earnings. */
  @Input() showGrowth = false;

  /**
   * The chart's full options, rebuilt whenever the data or the growth toggle
   * changes. ngx-echarts redraws (replacing, not merging) only when this
   * input changes to a new object, which also lets the toggle remove series.
   */
  options: EChartsOption = {};

  private quotes: HistoricalQuote[] = [];
  private chart?: ChartInstance;
  private dataSubscription?: Subscription;

  constructor(private historicalObserverService: HistoricalObserverService) {}

  ngOnInit(): void {
    this.dataSubscription = this.historicalObserverService.selectedHistoricalData$.subscribe((value) => {
      // The shared stream starts out as {} until the first data arrives.
      if (Array.isArray(value)) {
        this.quotes = value;
        this.options = this.buildOptions();
      }
    });
  }

  ngOnChanges(): void {
    if (this.quotes.length) {
      this.options = this.buildOptions();
    }
  }

  ngOnDestroy(): void {
    this.dataSubscription?.unsubscribe();
  }

  onChartInit(chart: ChartInstance): void {
    this.chart = chart;
  }

  private buildOptions(): EChartsOption {
    const quotes = this.quotes;
    const series: SeriesOption[] = [
      { name: 'Fair value', type: 'line', areaStyle: {}, data: quotes.map((q) => q.fairvalue) },
      { name: 'Actual price', type: 'line', areaStyle: {}, data: quotes.map((q) => q.price) },
    ];
    const yAxis: EChartsOption['yAxis'] = [{ type: 'value' }];

    if (this.showGrowth) {
      const pct = (pick: (q: HistoricalQuote) => number | null | undefined) =>
        quotes.map((q) => { const v = pick(q); return v == null ? null : Math.round(v * 10) / 10; });
      yAxis.push({
        type: 'value', position: 'right', min: -GROWTH_AXIS_LIMIT, max: GROWTH_AXIS_LIMIT,
        name: `Earnings growth % / accel. pts (±${GROWTH_AXIS_LIMIT} shown)`, nameTextStyle: { align: 'right' },
        splitLine: { show: false }
      });
      // z above the shaded price areas, which would otherwise wash them out.
      series.push(
        { name: 'Earnings YoY growth', type: 'line', yAxisIndex: 1, symbol: 'none', z: 5,
          data: pct((q) => q.earnings_yoy_growth), itemStyle: { color: GROWTH_COLORS.yoyGrowth },
          lineStyle: { width: 1.5 } },
        { name: 'Earnings acceleration', type: 'bar', yAxisIndex: 1, barMaxWidth: 6, z: 4,
          data: pct((q) => q.earnings_yoy_acceleration), itemStyle: { color: accelerationBarColor } },
      );
    }

    // Keep the reader's zoom when the chart is rebuilt (e.g. by the toggle).
    const zoom = (this.chart?.getOption()?.['dataZoom'] as { start?: number, end?: number }[] | undefined)?.[0];

    return {
      title: { left: 'center', text: 'Historical Market Returns', subtext: 'Real vs Fair Value' },
      tooltip: { trigger: 'axis', axisPointer: { type: 'cross' }, confine: true, formatter: tooltip },
      legend: { top: 8, right: 16, data: legendItems(series) },
      grid: { bottom: 80 },
      xAxis: { type: 'category', boundaryGap: false, data: quotes.map((q) => q.date) },
      yAxis,
      dataZoom: [
        { type: 'inside', start: zoom?.start ?? 75, end: zoom?.end ?? 100 },
        { type: 'slider' }
      ],
      series,
    };
  }
}

/** Fair value, actual price and how far apart they are, then any growth series. */
function tooltip(params: any): string {
  const items: any[] = Array.isArray(params) ? params : [params];
  const row = (marker: string, name: string, value: string) =>
    `<span style="float: left">${marker} ${name}:</span><span style="float: right; margin-left: 20px">${value}</span><br />`;
  const fair = items.find((p) => p.seriesName === 'Fair value')?.value;
  const actual = items.find((p) => p.seriesName === 'Actual price')?.value;
  let html = `${items[0]?.axisValueLabel ?? ''}<br />`;
  for (const p of items) {
    const v = p.value;
    const text = p.seriesName === 'Earnings YoY growth' ? formatPercent(v)
      : p.seriesName === 'Earnings acceleration' ? formatPoints(v)
      : v == null ? 'n/a' : Number(v).toFixed(2);
    html += row(p.marker, p.seriesName, text);
  }
  if (fair != null && actual != null) {
    html += row('', 'valuation', `${((1 - fair / actual) * 100).toFixed(2)}%`);
  }
  return html;
}
