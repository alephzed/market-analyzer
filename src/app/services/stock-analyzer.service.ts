import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { ValuationData } from '../models/valuationdata';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { modelParams } from './model-params';

@Injectable({
  providedIn: 'root'
})
export class StockAnalyzerService {

  constructor(private http: HttpClient) { }

  getData(model: string | null = null): Observable<ValuationData> {
    const url = `${environment.apiUrl}/sp-data`
    return this.http.get<ValuationData>(url, { params: modelParams(model) });
  }
}
