import { Component, OnDestroy, OnInit } from '@angular/core';
import { EChartsOption, SeriesOption } from 'echarts';
import { NgxEchartsDirective, provideEchartsCore } from 'ngx-echarts';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { Subscription } from 'rxjs';
import { HistoricalEarnings, monthOf } from 'src/app/models/earningsdata';
import { EarningsObserverService } from 'src/app/services/earnings-observer.service';
import { GROWTH_COLORS, accelerationBarColor, formatPercent, formatPoints, legendItems } from 'src/app/charts/growth-style';

@Component({
  selector: 'app-earnings-chart',
  standalone: true,
  imports: [NgxEchartsDirective, MatSlideToggleModule],
  templateUrl: './earnings-chart.component.html',
  styleUrl: './earnings-chart.component.scss',
  providers: [
    provideEchartsCore({
      echarts: () => import('echarts')
    }),
  ]
})
export class EarningsChartComponent implements OnInit, OnDestroy {

  /**
   * The chart's full options, rebuilt whenever the data or the growth toggle
   * changes. ngx-echarts redraws (replacing, not merging) only when this
   * input changes to a new object, which also lets the toggle remove series.
   */
  options: EChartsOption = {};

  showGrowth = false;

  private earnings: HistoricalEarnings[] = [];
  private dataSubscription?: Subscription;

  constructor(private earningsObserverService: EarningsObserverService) {}

  ngOnInit(): void {
    this.dataSubscription = this.earningsObserverService.selectedEarningsData$.subscribe((s) => {
      // The shared stream starts out as {} until the first data arrives.
      if (Array.isArray(s)) {
        this.earnings = s;
        this.options = this.buildOptions();
      }
    });
  }

  ngOnDestroy(): void {
    this.dataSubscription?.unsubscribe();
  }

  setShowGrowth(show: boolean): void {
    this.showGrowth = show;
    this.options = this.buildOptions();
  }

  private buildOptions(): EChartsOption {
    const earnings = this.earnings;
    const dollars = (pick: (e: HistoricalEarnings) => number) => earnings.map((e) => round(pick(e)));
    const series: SeriesOption[] = [
      { name: 'Trailing Earnings', type: 'line', data: dollars((e) => e.calculated_earnings) },
      { name: 'Blended Earnings', type: 'line', data: dollars((e) => e.blended_earnings) },
      { name: 'Future Earnings', type: 'line', data: dollars((e) => e.future_earnings) },
      { name: 'Max Earnings', type: 'line', data: dollars((e) => e.max_earnings) },
      { name: 'Dividends', type: 'line', data: dollars((e) => e.dividend) },
    ];
    const yAxis: EChartsOption['yAxis'] = [{ type: 'value', name: 'EPS ($)' }];

    if (this.showGrowth) {
      const pct = (pick: (e: HistoricalEarnings) => number | null | undefined) =>
        earnings.map((e) => { const v = pick(e); return v == null ? null : round(v); });
      yAxis.push({
        type: 'value', name: 'Growth % / accel. pts', position: 'right',
        nameTextStyle: { align: 'right' }, splitLine: { show: false }
      });
      series.push(
        { name: 'YoY growth', type: 'line', yAxisIndex: 1, data: pct((e) => e.yoy_growth),
          itemStyle: { color: GROWTH_COLORS.yoyGrowth }, tooltip: { valueFormatter: formatPercent } },
        { name: '3-mo annualized growth', type: 'line', yAxisIndex: 1, data: pct((e) => e.ann3_growth),
          lineStyle: { type: 'dashed' }, itemStyle: { color: GROWTH_COLORS.ann3Growth },
          tooltip: { valueFormatter: formatPercent } },
        { name: 'YoY acceleration', type: 'bar', yAxisIndex: 1, data: pct((e) => e.yoy_acceleration),
          barMaxWidth: 14, itemStyle: { color: accelerationBarColor }, tooltip: { valueFormatter: formatPoints } },
        { name: '3-mo acceleration', type: 'line', yAxisIndex: 1, data: pct((e) => e.ann3_acceleration),
          lineStyle: { type: 'dotted', width: 1.5 }, symbol: 'none', itemStyle: { color: GROWTH_COLORS.ann3Acceleration },
          tooltip: { valueFormatter: formatPoints } },
      );
    }

    return {
      title: { text: 'Earnings Trends' },
      tooltip: { trigger: 'axis', confine: true },
      legend: { top: 28, type: 'scroll', data: legendItems(series) },
      grid: { left: '3%', right: '4%', top: 80, bottom: '3%', containLabel: true },
      toolbox: { feature: { saveAsImage: {} } },
      xAxis: { type: 'category', boundaryGap: this.showGrowth, data: earnings.map((e) => monthOf(e.event_time)) },
      yAxis,
      series,
    };
  }
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}
