/** A fair-value model the backend can value the market with (GET /models). */
export interface ValuationModel {
    name: string,
    label: string,
    description: string,
    default: boolean
}

export interface ValuationModels {
    default: string,
    models: ValuationModel[]
}
