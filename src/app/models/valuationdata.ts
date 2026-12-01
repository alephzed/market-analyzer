import { HistoricalEarnings } from "./earningsdata"

export interface Earnings {
    earnings: number,
    earnings_type: string,
    calculated_price: number,
    valuation: string
}

export interface StockValuation {
    dividend: number,
    current_earnings: Earnings,
    future_earnings: Earnings,
    blended_earnings: Earnings,
    max_earnings: Earnings
}

export interface MarketData {
    pe_ratio: number,
    div_yield: number,
    treasury_yield: number
}

export interface MarketQuote {
    open: number,
    high: number,
    low: number,
    close: number,
    time: string
}

export interface EquationCoefficients {
    name: string,
    model: string,
    intercept: number,
    dividend: number,
    earnings: number,
    treasury: number,
    price_fairvalue: HistoricalQuote[]
}

export interface HistoricalQuote {
    date: string,
    price: number,
    fairvalue: number,
    dividend: number,
    earnings: number,
    rate_gs10: number,
    actualvalue: number,
    actualdividend: number,
    actualearnings: number,
    actualprice: number,
    valuation: number,
    /** Valued on request for a month not saved yet. */
    provisional?: boolean,
    /** Shiller's reported earnings vs a year earlier (%), and that growth's change over 3 months (pts). */
    earnings_yoy_growth?: number | null,
    earnings_yoy_acceleration?: number | null
}

export interface ValuationData {
    model: string,
    stock_valuation: StockValuation,
    market_data: MarketData,
    equation_coefficients: EquationCoefficients
}

/** NYSE hours as of the quote (times are ISO 8601). */
export interface MarketStatus {
    is_open: boolean,
    next_open: string,
    next_close: string,
    last_close: string
}

export interface QuoteData {
    market_quote: MarketQuote,
    market_status?: MarketStatus
}

export interface HistoricalQuoteData {
    model: string,
    price_fairvalue: HistoricalQuote[],
    calculated_price_fairvalue: HistoricalEarnings[]
}

