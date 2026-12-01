/** The month of an earnings row's event_time ("2026-10-01 00:00:00-06:00") as "2026/10/01". */
export function monthOf(eventTime: string): string {
    return (eventTime ?? '').slice(0, 10).replace(/-/g, '/');
}

export interface HistoricalEarnings {
    calculated_earnings: number;
    calculated_price: number;
    future_earnings: number;
    blended_earnings: number;
    max_earnings: number;
    future_price: number;
    blended_price: number;
    max_price: number;
    treasury_yield: number;
    dividend: number;
    event_time: string;
    current_price: number;
    model: string;
    /** Valued on request for a month not saved yet (the backend never stores it). */
    provisional?: boolean;
    /** Trailing EPS growth vs a year earlier (%), and its change over 3 months (pts). */
    yoy_growth?: number | null;
    yoy_acceleration?: number | null;
    /** Trailing EPS growth over 3 months, annualized (%), and its change vs last month (pts). */
    ann3_growth?: number | null;
    ann3_acceleration?: number | null;
}