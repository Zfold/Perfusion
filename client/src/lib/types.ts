export interface Suggestion {
  patientSize: string;
  arterialCannula: string;
  venousCannula: string;
  cardioplegiaType: string;
}

export interface Alternative {
  value: string;
  count: number;
}

export interface SuggestionsResponse {
  suggestions: Suggestion | null;
  alternatives: {
    patientSize: Alternative[];
    arterialCannula: Alternative[];
    venousCannula: Alternative[];
    cardioplegiaType: Alternative[];
  };
  count: number;
}
