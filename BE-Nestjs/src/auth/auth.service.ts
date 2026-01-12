import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserService } from '../user/user.service';
import { WorkspaceService } from '../workspace/workspace.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService {
  constructor(
    private userService: UserService,
    private jwtService: JwtService,
    private workspaceService: WorkspaceService,
  ) {}

  async validateUser(email: string, password: string): Promise<any> {
    const user = await this.userService.findByEmail(email);
    
    if (!user || !user.passwordHash) {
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

    const payload = { email: user.email, sub: user.id };
    
    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        provider: user.provider,
      },
    };
  }

  async register(registerDto: RegisterDto) {
    try {
      const user = await this.userService.create(registerDto);
      
      // Create default workspace for the new user
      const defaultWorkspace = await this.workspaceService.create(
        {
          name: `${user.name}'s Workspace`,
          description: 'Your personal workspace',
        },
        user.id,
      );
      
      const payload = { email: user.email, sub: user.id };
      
      return {
        access_token: this.jwtService.sign(payload),
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          provider: user.provider,
        },
        defaultWorkspace: {
          id: defaultWorkspace.id,
          name: defaultWorkspace.name,
          description: defaultWorkspace.description,
        },
      };
    } catch (error) {
      if (error instanceof ConflictException) {
        throw error;
      }
      throw new ConflictException('Registration failed');
    }
  }

  async validateToken(payload: any) {
    const user = await this.userService.findOne(payload.sub);
    return user;
  }

  generateJwtToken(payload: any): string {
    return this.jwtService.sign(payload);
  }

  async findOrCreateAzureUser(profile: any) {
    try {
      // First, try to find user by provider ID
      let user = await this.userService.findByProviderId(profile.id, 'MICROSOFT');
      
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

      // Create default workspace for new Azure AD users
      if (user && !user.workspaces?.length) {
        await this.workspaceService.create(
          {
            name: `${user.name}'s Workspace`,
            description: 'Your personal workspace',
          },
          user.id,
        );
      }

      return user;
    } catch (error) {
      console.error('Error in findOrCreateAzureUser:', error);
      return null;
    }
  }
}

