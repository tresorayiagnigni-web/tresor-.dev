import { api } from "./api";

// ============================================
// TYPES DU STOCK D'ŒUFS
// ============================================

export interface ConversionOeufs {
  cartons: number;
  alveoles_restantes: number;
}

export interface StockOeufs {
  exploitation: {
    id: number;
    nom: string;
  };
  date_debut_suivi: string;
  date_calcul: string;
  stock_initial: number;
  production: number;
  sorties: number;
  stock_disponible: number;
  cartons: number;
  alveoles_restantes: number;
}

// ============================================
// TYPES DES FICHES HEBDOMADAIRES
// ============================================

export type StatutFicheOeufs = "EN_COURS" | "TERMINEE";

export interface FicheHebdomadaireOeufs {
  id: number;
  date_debut: string;
  date_fin: string;
  statut: StatutFicheOeufs;
  stock_initial: number;
  production: number;
  sorties: number;
  stock_final: number;
  conversion: {
    stock_initial: ConversionOeufs;
    production: ConversionOeufs;
    sorties: ConversionOeufs;
    stock_final: ConversionOeufs;
  };
}

export interface ReponseFichesOeufs {
  exploitation: {
    id: number;
    nom: string;
  };
  date_debut_suivi: string;
  nombre_fiches: number;
  fiches: FicheHebdomadaireOeufs[];
}

// ============================================
// TYPES DES SORTIES D'ŒUFS
// ============================================

export interface EnregistrerSortieOeufsData {
  farmId: number;
  quantite_alveoles: number;
  date_mouvement: string;
  motif?: string;
}

export interface ReponseSortieOeufs {
  message: string;
  mouvement: {
    id: number;
    quantite_alveoles: number;
    date_mouvement: string;
    motif?: string | null;
  };
  stock_restant: {
    stock_disponible: number;
    cartons: number;
    alveoles_restantes: number;
  };
}

// ============================================
// CONSULTER LE STOCK D'UNE EXPLOITATION
// ============================================

export const getStockOeufs = async (farmId: number): Promise<StockOeufs> => {
  const response = await api.get<StockOeufs>(`/oeufs/stock/${farmId}`);
  return response.data;
};

// ============================================
// CONSULTER LES FICHES HEBDOMADAIRES
// ============================================

export const getFichesHebdomadairesOeufs = async (
  farmId: number,
): Promise<ReponseFichesOeufs> => {
  const response = await api.get<ReponseFichesOeufs>(`/oeufs/fiches/${farmId}`);
  return response.data;
};

// ============================================
// ENREGISTRER UNE SORTIE D'ŒUFS
// ============================================

export const enregistrerSortieOeufs = async (
  data: EnregistrerSortieOeufsData,
): Promise<ReponseSortieOeufs> => {
  const response = await api.post<ReponseSortieOeufs>("/oeufs/sorties", data);
  return response.data;
};
