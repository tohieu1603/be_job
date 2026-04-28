import bcrypt from "bcryptjs";
import jwt, { SignOptions } from "jsonwebtoken";
import { env } from "@/config/env";
import { userRepository } from "@/repositories/user.repository";
import { User, UserRole } from "@/entities";
import { BadRequestError, ConflictError, UnauthorizedError } from "@/utils/errors";
import { logger } from "@/utils/logger";

export interface TokenPayload {
  sub: string; // user id
  email?: string;
  role: UserRole;
}

export interface AuthResult {
  user: Omit<User, "passwordHash">;
  accessToken: string;
  refreshToken: string;
}

class AuthService {
  async login(email: string, password: string): Promise<AuthResult> {
    const user = await userRepository.findByEmailWithPassword(email);
    // Constant-time-ish: always compare a hash to avoid timing leak on
    // unknown-email.
    const hash = user?.passwordHash ?? "$2a$10$CwTycUXWue0Thq9StjUM0uJ8WS0N2.3YdJfKmxwj8aA4b2dQ5.CXO";
    const passOk = await bcrypt.compare(password, hash);

    if (!user || !passOk || !user.isActive) {
      throw new UnauthorizedError("Invalid credentials");
    }

    // Update lastLoginAt without reloading the record.
    await userRepository.raw.update(user.id, { lastLoginAt: new Date() });

    const { passwordHash: _hash, ...safe } = user;
    void _hash;
    return {
      user: safe,
      accessToken: this.signAccess(user),
      refreshToken: this.signRefresh(user),
    };
  }

  async register(data: {
    email: string;
    password: string;
    name: string;
    role?: UserRole;
  }): Promise<AuthResult> {
    const existing = await userRepository.findByEmail(data.email);
    if (existing) throw new ConflictError("Email already registered");
    if (data.password.length < 6) throw new BadRequestError("Password too short");

    const passwordHash = await bcrypt.hash(data.password, env.BCRYPT_ROUNDS);
    const created = await userRepository.save({
      email: data.email.toLowerCase(),
      passwordHash,
      name: data.name,
      role: data.role ?? UserRole.CSKH,
    });
    logger.info({ userId: created.id, role: created.role }, "user registered");

    const { passwordHash: _h, ...safe } = created as User & { passwordHash: string };
    void _h;
    return {
      user: safe,
      accessToken: this.signAccess(created),
      refreshToken: this.signRefresh(created),
    };
  }

  refresh(refreshToken: string): { accessToken: string } {
    try {
      const payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as TokenPayload;
      const fakeUser = { id: payload.sub, email: payload.email, role: payload.role } as User;
      return { accessToken: this.signAccess(fakeUser) };
    } catch {
      throw new UnauthorizedError("Invalid refresh token");
    }
  }

  async getMe(userId: string): Promise<User> {
    const user = await userRepository.findById(userId);
    if (!user) throw new UnauthorizedError();
    return user;
  }

  private signAccess(user: User): string {
    const payload: TokenPayload = { sub: user.id, email: user.email, role: user.role };
    return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
      expiresIn: env.JWT_ACCESS_TTL as SignOptions["expiresIn"],
    });
  }

  private signRefresh(user: User): string {
    const payload: TokenPayload = { sub: user.id, email: user.email, role: user.role };
    return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
      expiresIn: env.JWT_REFRESH_TTL as SignOptions["expiresIn"],
    });
  }
}

export const authService = new AuthService();
