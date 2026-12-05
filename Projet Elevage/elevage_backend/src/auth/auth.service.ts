import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';

import { UsersService } from '../users/users.service.js';
import { LoginDto } from './dto/login.dto.js';

interface TokenPayload {
  sub: number;
  email: string;
  role: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  private getRefreshSecret(): string {
    const secret = this.configService.get<string>('JWT_REFRESH_SECRET');

    if (!secret) {
      throw new Error('JWT_REFRESH_SECRET est absent du fichier .env');
    }

    return secret;
  }

  // Générer les deux tokens
  private async generateTokens(user: {
    id: number;
    email: string;
    role: string;
  }) {
    const payload: TokenPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: this.getRefreshSecret(),
      expiresIn: '30d',
    });

    // Enregistrer uniquement le hash du Refresh Token
    const refreshTokenHash = await bcrypt.hash(refreshToken, 12);

    await this.usersService.updateRefreshTokenHash(user.id, refreshTokenHash);

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
    };
  }

  // ============================================
  // CONNEXION
  // ============================================

  async login(loginDto: LoginDto) {
    const email = loginDto.email.trim().toLowerCase();

    const user = await this.usersService.findByEmail(email);

    if (!user || !user.status) {
      throw new UnauthorizedException(
        'Adresse email ou mot de passe incorrect.',
      );
    }

    const passwordIsValid = await bcrypt.compare(
      loginDto.password,
      user.password,
    );

    if (!passwordIsValid) {
      throw new UnauthorizedException(
        'Adresse email ou mot de passe incorrect.',
      );
    }

    const tokens = await this.generateTokens(user);

    return {
      ...tokens,
      user: {
        id: user.id,
        nom: user.nom,
        email: user.email,
        role: user.role,
      },
    };
  }

  // ============================================
  // RENOUVELLEMENT DES TOKENS
  // ============================================

  async refresh(refreshToken: string) {
    let payload: TokenPayload;

    // Vérifier la signature et l'expiration du Refresh Token
    try {
      payload = await this.jwtService.verifyAsync<TokenPayload>(refreshToken, {
        secret: this.getRefreshSecret(),
      });
    } catch {
      throw new UnauthorizedException(
        'Session expirée ou invalide. Veuillez vous reconnecter.',
      );
    }

    if (!payload.sub || !payload.email || !payload.role) {
      throw new UnauthorizedException('Refresh Token invalide.');
    }

    // Récupérer l'utilisateur et son hash
    const user = await this.usersService.findByIdWithRefreshTokenHash(
      payload.sub,
    );

    if (
      !user ||
      !user.status ||
      !user.refresh_token_hash ||
      user.email !== payload.email ||
      user.role !== payload.role
    ) {
      throw new UnauthorizedException(
        'Session invalide. Veuillez vous reconnecter.',
      );
    }

    // Vérifier que le token présenté correspond au hash enregistré
    const tokenIsValid = await bcrypt.compare(
      refreshToken,
      user.refresh_token_hash,
    );

    if (!tokenIsValid) {
      throw new UnauthorizedException('Session invalide ou déjà renouvelée.');
    }

    // Générer un nouvel Access Token et un nouveau Refresh Token
    // L'ancien Refresh Token sera remplacé par son nouveau hash.
    const tokens = await this.generateTokens(user);

    return {
      ...tokens,
      user: {
        id: user.id,
        nom: user.nom,
        email: user.email,
        role: user.role,
      },
    };
  }

  // ============================================
  // DÉCONNEXION
  // ============================================

  async logout(refreshToken: string) {
    let payload: TokenPayload;

    try {
      payload = await this.jwtService.verifyAsync<TokenPayload>(refreshToken, {
        secret: this.getRefreshSecret(),
      });
    } catch {
      // Un token invalide ou expiré ne peut plus être utilisé.
      return {
        message: 'Déconnexion effectuée.',
      };
    }

    const user = await this.usersService.findByIdWithRefreshTokenHash(
      payload.sub,
    );

    if (user?.refresh_token_hash) {
      const tokenIsValid = await bcrypt.compare(
        refreshToken,
        user.refresh_token_hash,
      );

      if (tokenIsValid) {
        await this.usersService.updateRefreshTokenHash(user.id, null);
      }
    }

    return {
      message: 'Déconnexion effectuée.',
    };
  }
}
