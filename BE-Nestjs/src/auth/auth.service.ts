import { Injectable, UnauthorizedException, ConflictException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserService } from '../user/user.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { SignupCompanyDto } from './dto/signup-company.dto';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcryptjs';
import { PermissionsService } from '../permissions/permissions.service';
import { PERMISSIONS } from '../permissions/permissions.types';
import { randomUUID } from 'crypto';

@Injectable()
export class AuthService {
  constructor(
    private userService: UserService,
    private jwtService: JwtService,
    private prisma: PrismaService,
    private permissionsService: PermissionsService,
  ) {}

  async validateUser(email: string, password: string): Promise<any> {
    const user = await this.userService.findByEmail(email);
    
    if (!user || !user.passwordHash) {
      return null;
    }

    const anyUser = user as any;
    if (!anyUser.isActive) {
      return null;
    }

    const isPasswordValid = await this.userService.validatePassword(password, user.passwordHash);
    
    if (!isPasswordValid) {
      return null;
    }

    const { passwordHash, ...result } = user;
    return result;
  }

  async login(loginDto: LoginDto) {
    const user = await this.validateUser(loginDto.email, loginDto.password);
    
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const anyUser = user as any;
    const payload = { email: user.email, sub: user.id, globalRole: anyUser.globalRole };
    
    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        provider: user.provider,
        globalRole: anyUser.globalRole,
      },
    };
  }

  async register(registerDto: RegisterDto) {
    try {
      const user = await this.userService.create(registerDto);

      const anyUser = user as any;
      const payload = { email: user.email, sub: user.id, globalRole: anyUser.globalRole };

      return {
        access_token: this.jwtService.sign(payload),
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          provider: user.provider,
          globalRole: anyUser.globalRole,
        },
      };
    } catch (error) {
      if (error instanceof ConflictException) {
        throw error;
      }
      throw new ConflictException('Registration failed');
    }
  }

  async signupWithCompany(dto: SignupCompanyDto) {
    if (!dto.agreeToTerms) {
      throw new BadRequestException('You must agree to the terms');
    }

    const email = dto.workEmail.trim().toLowerCase();
    const name = dto.fullName.trim();
    const companyName = dto.companyName.trim();

    if (!email || !name || !companyName) {
      throw new BadRequestException('Missing required fields');
    }

    const domain = this.assertWorkEmail(email);

    const existingCompany = await (this.prisma as any).company.findFirst({
      where: { domain },
      select: { id: true, name: true },
    });
    if (existingCompany) {
      throw new ConflictException(
        'Your company is already registered. Please contact your company admin or try logging in with the credentials provided by your company admin.',
      );
    }

    const existing = await this.userService.findByEmail(email);
    if (existing) {
      throw new ConflictException('User with this email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const { user, company, workspace } = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          name,
          provider: 'LOCAL' as any,
          passwordHash,
          termsAcceptedAt: new Date(),
        } as any,
      });

      const company = await (tx as any).company.create({
        data: {
          name: companyName,
          domain,
          createdBy: user.id,
          members: {
            create: {
              userId: user.id,
              role: 'owner',
            },
          },
        },
      });

      const workspace = await (tx as any).workspace.create({
        data: {
          name: companyName,
          companyId: company.id,
          users: {
            create: {
              userId: user.id,
              role: 'owner',
            },
          },
        },
      });

      return { user, company, workspace };
    });

    const anyUser = user as any;
    const payload = { email: user.email, sub: user.id, globalRole: anyUser.globalRole };

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        provider: user.provider,
        globalRole: anyUser.globalRole,
      },
      company: {
        id: company.id,
        name: company.name,
        status: company.status,
        createdAt: company.createdAt,
      },
      workspace: {
        id: workspace.id,
        name: workspace.name,
        companyId: workspace.companyId,
        createdAt: workspace.createdAt,
      },
    };
  }

  private assertWorkEmail(email: string) {
    const at = email.lastIndexOf('@');
    if (at <= 0 || at === email.length - 1) {
      throw new BadRequestException('Invalid work email');
    }
    const domain = email.slice(at + 1).toLowerCase();

    const blocked = new Set([
      'gmail.com',
      'yahoo.com',
      'outlook.com',
      'hotmail.com',
      'live.com',
      'icloud.com',
      'aol.com',
      'proton.me',
      'protonmail.com',
      'gmx.com',
      'zoho.com',
      'mail.com',
    ]);

    if (blocked.has(domain)) {
      throw new BadRequestException('Please use a work email address');
    }

    return domain;
  }

  async validateToken(payload: any) {
    const user = await this.userService.findOne(payload.sub);
    const anyUser = user as any;
    if (!anyUser?.isActive) {
      return null;
    }
    return user;
  }

  async getCurrentUserAccessProfile(userId: string) {
    const user = await this.userService.findOne(userId);

    const companyMembership = await (this.prisma as any).userCompany.findFirst({
      where: {
        userId,
        company: { status: 'ACTIVE' },
      },
      orderBy: { joinedAt: 'desc' },
      select: { companyId: true, role: true },
    });

    let workspaceRole: 'owner' | 'admin' | 'member' | 'viewer' | null = null;
    let workspaceId: string | null = null;
    let permissions: string[] = [];

    if (companyMembership?.companyId) {
      const defaultWorkspace = await (this.prisma as any).workspace.findFirst({
        where: { companyId: companyMembership.companyId },
        orderBy: { createdAt: 'asc' },
        select: { id: true },
      });

      if (defaultWorkspace?.id) {
        workspaceId = defaultWorkspace.id;
        const workspaceMembership = await (this.prisma as any).userWorkspace.findFirst({
          where: {
            userId,
            workspaceId: defaultWorkspace.id,
          },
          select: { role: true },
        });
        workspaceRole = (workspaceMembership?.role as any) ?? null;

        const decisions = await Promise.all(
          PERMISSIONS.map((permission) =>
            this.permissionsService.check({
              userId,
              permission: permission as any,
              scope: { type: 'workspace', workspaceId: defaultWorkspace.id },
            }),
          ),
        );

        permissions = PERMISSIONS.filter((_, idx) => decisions[idx]?.allowed) as string[];
      }
    }

    return {
      ...user,
      companyId: companyMembership?.companyId ?? null,
      companyRole: companyMembership?.role ?? null,
      workspaceId,
      workspaceRole,
      permissions,
    };
  }

  generateJwtToken(payload: any): string {
    return this.jwtService.sign(payload);
  }

  async generateInvitePasswordSetupToken(params: {
    userId: string;
    email: string;
    invitedByUserId?: string;
    companyId?: string;
    role?: 'owner' | 'admin' | 'member';
  }): Promise<string> {
    const tokenId = randomUUID();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await (this.prisma as any).invite.create({
      data: {
        userId: params.userId,
        email: params.email.toLowerCase(),
        purpose: 'invite_password_setup',
        tokenId,
        expiresAt,
        invitedByUserId: params.invitedByUserId,
        companyId: params.companyId,
        role: params.role,
      },
    });

    return this.jwtService.sign(
      {
        sub: params.userId,
        email: params.email.toLowerCase(),
        purpose: 'invite_password_setup',
        tokenId,
      },
      { expiresIn: '7d' },
    );
  }

  async validateInvitePasswordSetupToken(token: string) {
    let payload: any;
    try {
      payload = this.jwtService.verify(token);
    } catch {
      throw new BadRequestException('Invalid or expired invite link');
    }

    if (!payload?.sub || !payload?.email || !payload?.tokenId || payload?.purpose !== 'invite_password_setup') {
      throw new BadRequestException('Invalid invite link');
    }

    const invite = await (this.prisma as any).invite.findUnique({
      where: { tokenId: payload.tokenId },
    });

    if (!invite) {
      throw new BadRequestException('Invite not found');
    }

    const now = new Date();
    if (invite.status !== 'PENDING' || invite.usedAt || invite.revokedAt) {
      throw new BadRequestException('Invite link has already been used or revoked');
    }
    if (invite.expiresAt <= now) {
      await (this.prisma as any).invite.update({
        where: { id: invite.id },
        data: { status: 'EXPIRED' },
      });
      throw new BadRequestException('Invite link has expired');
    }

    if (invite.userId !== payload.sub || invite.email !== payload.email.toLowerCase() || invite.purpose !== payload.purpose) {
      throw new BadRequestException('Invalid invite link');
    }

    const user = await this.userService.findByEmail(payload.email.toLowerCase());
    if (!user || user.id !== payload.sub) {
      throw new BadRequestException('Invalid invite link');
    }

    return {
      inviteId: invite.id,
      email: invite.email,
      userId: invite.userId,
      companyId: invite.companyId,
      role: invite.role,
      expiresAt: invite.expiresAt,
      status: invite.status,
    };
  }

  async setPasswordFromInviteToken(token: string, newPassword: string) {
    const validated = await this.validateInvitePasswordSetupToken(token);
    const passwordHash = await bcrypt.hash(newPassword, 12);

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: validated.userId },
        data: { passwordHash, isActive: true },
      });

      await (tx as any).invite.update({
        where: { id: validated.inviteId },
        data: {
          status: 'USED',
          usedAt: new Date(),
        },
      });
    });

    return { message: 'Password set successfully' };
  }

  async findOrCreateAzureUser(profile: any) {
    try {
      // First, try to find user by provider ID
      let user: any = await this.userService.findByProviderId(profile.id, 'MICROSOFT');
      
      // Ensure user has all required properties
      if (user) {
        user.passwordHash = user.passwordHash || null;
        user.providerId = user.providerId || profile.id;
      }
      
      if (!user) {
        // If not found, try to find by email
        const existingUser = await this.userService.findByEmail(profile.email);
        
        if (existingUser) {
          // Update existing user with Azure AD provider info
          user = await this.userService.updateProviderInfo(existingUser.id, {
            provider: 'MICROSOFT',
            providerId: profile.id,
          });
          
          // Ensure user has all required properties
          if (user) {
            user.passwordHash = user.passwordHash || null;
            user.providerId = user.providerId || profile.id;
          }
        } else {
          // Create new user
          const newUser = await this.userService.create({
            email: profile.email,
            name: profile.name,
            provider: 'MICROSOFT',
            providerId: profile.id,
          });
          
          // Fetch the created user with workspaces
          user = await this.userService.findOne(newUser.id);
          
          // Ensure user has all required properties
          if (user) {
            user.passwordHash = user.passwordHash || null;
            user.providerId = user.providerId || profile.id;
          }
        }
      }

      return user;
    } catch (error) {
      console.error('Error in findOrCreateAzureUser:', error);
      return null;
    }
  }
}

