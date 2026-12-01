import { HttpParams } from '@angular/common/http';

/** ?model= for the backend, or no parameter so it uses its default model. */
export function modelParams(model: string | null): HttpParams {
  return model ? new HttpParams().set('model', model) : new HttpParams();
}
