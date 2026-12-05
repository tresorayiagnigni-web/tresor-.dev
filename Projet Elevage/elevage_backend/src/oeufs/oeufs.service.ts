import {
  Injectable,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';

import { StockOeufs } from './entities/stock-oeuf.entity.js';
import { MouvementOeufs } from './entities/mouvement-oeufs.entity.js';
import {
  FicheHebdomadaireOeufs,
  StatutFicheOeufs,
} from './entities/fiche-hebdomadaire-oeufs.entity.js';

import { Farm } from '../farms/entities/farm.entity.js';
import { Band } from '../bands/entities/band.entity.js';
import { BandRecord } from '../band-records/entities/band-record.entity.js';

import { User, UserRole } from '../users/entities/user.entity.js';

import { InitialiserStockOeufsDto } from './dto/initialiser-stock-oeufs.dto.js';
import { EnregistrerSortieOeufsDto } from './dto/enregistrer-sortie-oeufs.dto.js';

interface UtilisateurConnecte {
  id: number;
  email: string;
  role: UserRole;
}

interface MouvementJournalier {
  date: string;
  total: string | null;
}

@Injectable()
export class OeufsService {
  constructor(
    @InjectRepository(Band)
    private readonly bandRepository: Repository<Band>,

    private readonly dataSource: DataSource,
  ) {}

  // --------------------------------------------------
  // OUTILS DE DATE ET DE CALCUL
  // --------------------------------------------------

  private dateAujourdhui(): string {
    return new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'Africa/Douala',
    }).format(new Date());
  }

  private ajouterJours(date: string, nombreJours: number): string {
    const resultat = new Date(`${date}T00:00:00.000Z`);

    resultat.setUTCDate(resultat.getUTCDate() + nombreJours);

    return resultat.toISOString().slice(0, 10);
  }

  private arrondir(valeur: number): number {
    return Number(valeur.toFixed(2));
  }

  private convertirEnCartons(quantite: number) {
    const valeur = this.arrondir(quantite);

    return {
      cartons: Math.floor(valeur / 12),
      alveoles_restantes: this.arrondir(valeur % 12),
    };
  }

  private verifierAdministrateur(utilisateur: UtilisateurConnecte): void {
    if (utilisateur.role !== UserRole.ADMIN) {
      throw new ForbiddenException(
        'Seul un administrateur peut effectuer cette opération.',
      );
    }
  }

  // --------------------------------------------------
  // VÉRIFICATION DES DROITS D'ACCÈS
  // --------------------------------------------------

  private async verifierAccesExploitation(
    farmId: number,
    utilisateur: UtilisateurConnecte,
    manager?: EntityManager,
  ): Promise<void> {
    if (utilisateur.role === UserRole.ADMIN) {
      return;
    }

    if (utilisateur.role !== UserRole.EMPLOYEE) {
      throw new ForbiddenException('Accès refusé.');
    }

    const repository = manager
      ? manager.getRepository(Band)
      : this.bandRepository;

    const bande = await repository
      .createQueryBuilder('bande')
      .innerJoin('bande.farm', 'exploitation')
      .innerJoin('bande.employees', 'employe')
      .where('exploitation.id = :farmId', { farmId })
      .andWhere('employe.id = :userId', {
        userId: utilisateur.id,
      })
      .getOne();

    if (!bande) {
      throw new ForbiddenException(
        "Vous n'êtes pas affecté à cette exploitation.",
      );
    }
  }

  // --------------------------------------------------
  // INITIALISATION DU STOCK
  // --------------------------------------------------

  async initialiserStock(
    dto: InitialiserStockOeufsDto,
    utilisateur: UtilisateurConnecte,
  ) {
    this.verifierAdministrateur(utilisateur);

    if (dto.date_debut_suivi > this.dateAujourdhui()) {
      throw new BadRequestException(
        'La date de début du suivi ne peut pas être dans le futur.',
      );
    }

    return this.dataSource.transaction(async (manager) => {
      const ferme = await manager.getRepository(Farm).findOne({
        where: { id: dto.farmId },
      });

      if (!ferme) {
        throw new NotFoundException('Exploitation introuvable.');
      }

      const stockRepository = manager.getRepository(StockOeufs);

      const stockExistant = await stockRepository.findOne({
        where: { farm: { id: dto.farmId } },
      });

      if (stockExistant) {
        throw new ConflictException(
          'Un stock initial existe déjà pour cette exploitation.',
        );
      }

      const stock = stockRepository.create({
        farm: ferme,
        stock_initial: dto.stock_initial,
        date_debut_suivi: dto.date_debut_suivi,
        actif: true,
      });

      const stockEnregistre = await stockRepository.save(stock);

      return {
        message: 'Stock initialisé avec succès.',
        stock: stockEnregistre,
        conversion: this.convertirEnCartons(dto.stock_initial),
      };
    });
  }

  // --------------------------------------------------
  // CALCUL DE LA PRODUCTION D'UNE PÉRIODE
  // --------------------------------------------------

  private async calculerProduction(
    manager: EntityManager,
    farmId: number,
    dateDebut: string,
    dateFin: string,
  ): Promise<number> {
    const resultat = await manager
      .getRepository(BandRecord)
      .createQueryBuilder('releve')
      .innerJoin('releve.band', 'bande')
      .innerJoin('bande.farm', 'exploitation')
      .select('COALESCE(SUM(releve.alveoles_collectees), 0)', 'total')
      .where('exploitation.id = :farmId', { farmId })
      .andWhere('bande.suivi_ponte_actif = :suiviActif', {
        suiviActif: true,
      })
      .andWhere('bande.date_debut_ponte IS NOT NULL')
      .andWhere('releve.date_releve >= bande.date_debut_ponte')
      .andWhere('releve.date_releve >= :dateDebut', {
        dateDebut,
      })
      .andWhere('releve.date_releve <= :dateFin', {
        dateFin,
      })
      .getRawOne<{ total: string | null }>();

    return this.arrondir(Number(resultat?.total ?? 0));
  }

  // --------------------------------------------------
  // CALCUL DES SORTIES D'UNE PÉRIODE
  // --------------------------------------------------

  private async calculerSorties(
    manager: EntityManager,
    stockId: number,
    dateDebut: string,
    dateFin: string,
  ): Promise<number> {
    const resultat = await manager
      .getRepository(MouvementOeufs)
      .createQueryBuilder('mouvement')
      .select('COALESCE(SUM(mouvement.quantite_alveoles), 0)', 'total')
      .innerJoin('mouvement.stock', 'stock')
      .where('stock.id = :stockId', {
        stockId,
      })
      .andWhere('mouvement.date_mouvement >= :dateDebut', {
        dateDebut,
      })
      .andWhere('mouvement.date_mouvement <= :dateFin', {
        dateFin,
      })
      .getRawOne<{ total: string | null }>();

    return this.arrondir(Number(resultat?.total ?? 0));
  }

  // --------------------------------------------------
  // GÉNÉRATION ET CLÔTURE DES FICHES HEBDOMADAIRES
  // --------------------------------------------------

  private async actualiserFichesHebdomadaires(
    manager: EntityManager,
    stock: StockOeufs,
  ): Promise<FicheHebdomadaireOeufs[]> {
    const ficheRepository = manager.getRepository(FicheHebdomadaireOeufs);

    const aujourdHui = this.dateAujourdhui();

    let dateDebut = stock.date_debut_suivi;
    let stockInitial = Number(stock.stock_initial);

    const fiches: FicheHebdomadaireOeufs[] = [];

    // Une période commence tous les 7 jours.
    while (dateDebut <= aujourdHui) {
      const dateFin = this.ajouterJours(dateDebut, 6);

      const periodeTerminee = dateFin < aujourdHui;

      // Pour la semaine en cours, on ne calcule pas les jours futurs.
      const dateFinCalcul = periodeTerminee ? dateFin : aujourdHui;

      let fiche = await ficheRepository.findOne({
        where: {
          stock: { id: stock.id },
          date_debut: dateDebut,
        },
      });

      // Une fiche déjà clôturée ne doit jamais être recalculée.
      if (fiche && fiche.statut === StatutFicheOeufs.TERMINEE) {
        fiches.push(fiche);

        stockInitial = Number(fiche.stock_final);
        dateDebut = this.ajouterJours(dateDebut, 7);

        continue;
      }

      const production = await this.calculerProduction(
        manager,
        stock.farm.id,
        dateDebut,
        dateFinCalcul,
      );

      const sorties = await this.calculerSorties(
        manager,
        stock.id,
        dateDebut,
        dateFinCalcul,
      );

      const stockFinal = this.arrondir(stockInitial + production - sorties);

      if (stockFinal < 0) {
        throw new ConflictException(
          `Le stock devient négatif pendant la période du ${dateDebut} au ${dateFin}. Vérifiez les relevés et les sorties.`,
        );
      }

      if (!fiche) {
        fiche = ficheRepository.create({
          stock,
          date_debut: dateDebut,
          date_fin: dateFin,
          stock_initial: stockInitial,
          production,
          sorties,
          stock_final: stockFinal,
          statut: periodeTerminee
            ? StatutFicheOeufs.TERMINEE
            : StatutFicheOeufs.EN_COURS,
        });
      } else {
        fiche.stock_initial = stockInitial;
        fiche.production = production;
        fiche.sorties = sorties;
        fiche.stock_final = stockFinal;
        fiche.statut = periodeTerminee
          ? StatutFicheOeufs.TERMINEE
          : StatutFicheOeufs.EN_COURS;
      }

      const ficheEnregistree = await ficheRepository.save(fiche);

      fiches.push(ficheEnregistree);

      // Le stock final devient le stock initial de la semaine suivante.
      stockInitial = stockFinal;

      dateDebut = this.ajouterJours(dateDebut, 7);
    }

    return fiches;
  }

  // --------------------------------------------------
  // CONSULTATION DES FICHES HEBDOMADAIRES
  // --------------------------------------------------

  async consulterFichesHebdomadaires(
    farmId: number,
    utilisateur: UtilisateurConnecte,
  ) {
    await this.verifierAccesExploitation(farmId, utilisateur);

    return this.dataSource.transaction(async (manager) => {
      const stock = await manager.getRepository(StockOeufs).findOne({
        where: { farm: { id: farmId } },
        relations: { farm: true },
        lock: { mode: 'pessimistic_write' },
      });

      if (!stock || !stock.actif) {
        throw new NotFoundException(
          "Aucun stock actif n'a été initialisé pour cette exploitation.",
        );
      }

      const fiches = await this.actualiserFichesHebdomadaires(manager, stock);

      return {
        exploitation: {
          id: stock.farm.id,
          nom: stock.farm.nom,
        },
        date_debut_suivi: stock.date_debut_suivi,
        nombre_fiches: fiches.length,
        fiches: fiches.map((fiche) => ({
          id: fiche.id,
          date_debut: fiche.date_debut,
          date_fin: fiche.date_fin,
          statut: fiche.statut,

          stock_initial: Number(fiche.stock_initial),
          production: Number(fiche.production),
          sorties: Number(fiche.sorties),
          stock_final: Number(fiche.stock_final),

          conversion: {
            stock_initial: this.convertirEnCartons(Number(fiche.stock_initial)),
            production: this.convertirEnCartons(Number(fiche.production)),
            sorties: this.convertirEnCartons(Number(fiche.sorties)),
            stock_final: this.convertirEnCartons(Number(fiche.stock_final)),
          },
        })),
      };
    });
  }

  // --------------------------------------------------
  // CONSULTATION DU STOCK ACTUEL
  // --------------------------------------------------

  async consulterStock(farmId: number, utilisateur: UtilisateurConnecte) {
    await this.verifierAccesExploitation(farmId, utilisateur);

    return this.dataSource.transaction(async (manager) => {
      const stock = await manager.getRepository(StockOeufs).findOne({
        where: { farm: { id: farmId } },
        relations: { farm: true },
        lock: { mode: 'pessimistic_write' },
      });

      if (!stock || !stock.actif) {
        throw new NotFoundException(
          "Aucun stock actif n'a été initialisé pour cette exploitation.",
        );
      }

      const fiches = await this.actualiserFichesHebdomadaires(manager, stock);

      const derniereFiche = fiches[fiches.length - 1];

      if (!derniereFiche) {
        throw new NotFoundException('Aucune fiche hebdomadaire disponible.');
      }

      const stockDisponible = Number(derniereFiche.stock_final);

      if (stockDisponible < 0) {
        throw new ConflictException(
          'Le stock calculé est négatif. Vérifiez les relevés et les sorties.',
        );
      }

      return {
        exploitation: {
          id: stock.farm.id,
          nom: stock.farm.nom,
        },
        date_debut_suivi: stock.date_debut_suivi,
        date_calcul: this.dateAujourdhui(),

        stock_initial: Number(derniereFiche.stock_initial),
        production: Number(derniereFiche.production),
        sorties: Number(derniereFiche.sorties),

        stock_disponible: stockDisponible,
        ...this.convertirEnCartons(stockDisponible),
      };
    });
  }

  // --------------------------------------------------
  // VÉRIFICATION CHRONOLOGIQUE DU STOCK
  // --------------------------------------------------

  private async verifierSoldeChronologiqueSemaine(
    manager: EntityManager,
    stock: StockOeufs,
    dateDebut: string,
    dateFin: string,
    stockInitial: number,
  ): Promise<void> {
    const productions = await manager
      .getRepository(BandRecord)
      .createQueryBuilder('releve')
      .innerJoin('releve.band', 'bande')
      .innerJoin('bande.farm', 'exploitation')
      .select('DATE(releve.date_releve)', 'date')
      .addSelect('COALESCE(SUM(releve.alveoles_collectees), 0)', 'total')
      .where('exploitation.id = :farmId', {
        farmId: stock.farm.id,
      })
      .andWhere('bande.suivi_ponte_actif = :suiviActif', {
        suiviActif: true,
      })
      .andWhere('bande.date_debut_ponte IS NOT NULL')
      .andWhere('releve.date_releve >= bande.date_debut_ponte')
      .andWhere('releve.date_releve >= :dateDebut', {
        dateDebut,
      })
      .andWhere('releve.date_releve <= :dateFin', {
        dateFin,
      })
      .groupBy('DATE(releve.date_releve)')
      .getRawMany<MouvementJournalier>();

    const sorties = await manager
      .getRepository(MouvementOeufs)
      .createQueryBuilder('mouvement')
      .select('DATE(mouvement.date_mouvement)', 'date')
      .addSelect('COALESCE(SUM(mouvement.quantite_alveoles), 0)', 'total')
      .innerJoin('mouvement.stock', 'stock')
      .where('stock.id = :stockId', {
        stockId: stock.id,
      })
      .andWhere('mouvement.date_mouvement >= :dateDebut', {
        dateDebut,
      })
      .andWhere('mouvement.date_mouvement <= :dateFin', {
        dateFin,
      })
      .groupBy('DATE(mouvement.date_mouvement)')
      .getRawMany<MouvementJournalier>();

    const mouvementsParJour = new Map<
      string,
      { production: number; sorties: number }
    >();

    for (const ligne of productions) {
      const date = String(ligne.date).slice(0, 10);

      const valeur = mouvementsParJour.get(date) ?? {
        production: 0,
        sorties: 0,
      };

      valeur.production += Number(ligne.total ?? 0);

      mouvementsParJour.set(date, valeur);
    }

    for (const ligne of sorties) {
      const date = String(ligne.date).slice(0, 10);

      const valeur = mouvementsParJour.get(date) ?? {
        production: 0,
        sorties: 0,
      };

      valeur.sorties += Number(ligne.total ?? 0);

      mouvementsParJour.set(date, valeur);
    }

    const dates = [...mouvementsParJour.keys()].sort();

    let solde = stockInitial;

    for (const date of dates) {
      const mouvement = mouvementsParJour.get(date)!;

      solde = this.arrondir(solde + mouvement.production - mouvement.sorties);

      if (solde < 0) {
        throw new BadRequestException(
          `Cette sortie rendrait le stock négatif au ${date}. Vérifiez les quantités enregistrées.`,
        );
      }
    }
  }

  // --------------------------------------------------
  // ENREGISTREMENT D'UNE SORTIE D'ŒUFS
  // --------------------------------------------------

  async enregistrerSortie(
    dto: EnregistrerSortieOeufsDto,
    utilisateur: UtilisateurConnecte,
  ) {
    const aujourdHui = this.dateAujourdhui();

    if (dto.date_mouvement > aujourdHui) {
      throw new BadRequestException(
        'Une sortie ne peut pas être enregistrée dans le futur.',
      );
    }

    await this.verifierAccesExploitation(dto.farmId, utilisateur);

    return this.dataSource.transaction(async (manager) => {
      const stock = await manager.getRepository(StockOeufs).findOne({
        where: { farm: { id: dto.farmId } },
        relations: { farm: true },
        lock: { mode: 'pessimistic_write' },
      });

      if (!stock || !stock.actif) {
        throw new NotFoundException(
          'Aucun stock actif pour cette exploitation.',
        );
      }

      if (dto.date_mouvement < stock.date_debut_suivi) {
        throw new BadRequestException(
          'La date de sortie est antérieure au début du suivi.',
        );
      }

      // Actualiser et clôturer les périodes déjà terminées.
      const fiches = await this.actualiserFichesHebdomadaires(manager, stock);

      const ficheEnCours = fiches[fiches.length - 1];

      if (!ficheEnCours || ficheEnCours.statut !== StatutFicheOeufs.EN_COURS) {
        throw new ConflictException(
          'Aucune fiche hebdomadaire en cours pour cette exploitation.',
        );
      }

      // Une sortie ne peut pas modifier une ancienne fiche clôturée.
      if (dto.date_mouvement < ficheEnCours.date_debut) {
        throw new BadRequestException(
          'Cette période est déjà clôturée. Une sortie ne peut plus y être ajoutée.',
        );
      }

      const utilisateurRepository = manager.getRepository(User);

      const auteur = await utilisateurRepository.findOne({
        where: { id: utilisateur.id },
      });

      if (!auteur) {
        throw new NotFoundException('Utilisateur connecté introuvable.');
      }

      const mouvementRepository = manager.getRepository(MouvementOeufs);

      const mouvement = mouvementRepository.create({
        stock,
        quantite_alveoles: dto.quantite_alveoles,
        date_mouvement: dto.date_mouvement,
        motif: dto.motif ?? null,
        createdBy: auteur,
      });

      const mouvementEnregistre = await mouvementRepository.save(mouvement);

      // Vérifier le solde à chaque journée de la semaine.
      // Si le solde devient négatif, la transaction sera annulée.
      await this.verifierSoldeChronologiqueSemaine(
        manager,
        stock,
        ficheEnCours.date_debut,
        aujourdHui,
        Number(ficheEnCours.stock_initial),
      );

      // Recalculer la fiche de la semaine en cours.
      const fichesActualisees = await this.actualiserFichesHebdomadaires(
        manager,
        stock,
      );

      const ficheActualisee = fichesActualisees[fichesActualisees.length - 1];

      return {
        message: 'Sortie enregistrée avec succès.',
        mouvement: mouvementEnregistre,
        stock_restant: {
          stock_disponible: Number(ficheActualisee.stock_final),
          ...this.convertirEnCartons(Number(ficheActualisee.stock_final)),
        },
      };
    });
  }
}
