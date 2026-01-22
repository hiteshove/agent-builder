import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UserService } from '../user/user.service';
import { WorkspaceService } from '../workspace/workspace.service';
import axios from 'axios';

@Injectable()
export class OAuthService {
  constructor(
    private configService: ConfigService,
    private jwtService: JwtService,
    private userService: UserService,
    private workspaceService: WorkspaceService,
  ) {}

  async verifyAuthorizationCode(code: string): Promise<any> {
    try {
      const tenantId = this.configService.get<string>('AZURE_AD_TENANT_ID');
      const clientId = this.configService.get<string>('AZURE_AD_CLIENT_ID');
      const clientSecret = this.configService.get<string>('AZURE_AD_CLIENT_SECRET');
      const redirectUri = this.configService.get<string>('AZURE_AD_REDIRECT_URI');

      if (!tenantId || !clientId || !clientSecret || !redirectUri) {
        throw new BadRequestException('Azure AD configuration is missing');
      }

      // Exchange authorization code for tokens
      const tokenResponse = await axios.post(
        `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`,
        new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          code: code,
          grant_type: 'authorization_code',
          redirect_uri: redirectUri,
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        }
      );

      const { access_token, refresh_token, id_token } = tokenResponse.data;

      // Get user info from Microsoft Graph
      const userInfo = await this.getUserInfo(access_token);
      
      // Find or create user
      const user = await this.findOrCreateAzureUser(userInfo);

      if (!user) {
        throw new UnauthorizedException('Failed to create or find user');
      }

      // Generate JWT tokens
      const payload = { email: user.email, sub: user.id };
      const jwtAccessToken = this.jwtService.sign(payload, { expiresIn: '15m' });
      const jwtRefreshToken = this.jwtService.sign(payload, { expiresIn: '7d' });

      return {
        access_token: jwtAccessToken,
        refresh_token: jwtRefreshToken,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          provider: user.provider,
        },
        azure_tokens: {
          access_token,
          refresh_token,
        },
      };
    } catch (error) {
      console.error('OAuth verification error:', error);
      if (error.response) {
        console.error('Error response:', error.response.data);
        console.error('Error status:', error.response.status);
      }
      throw new UnauthorizedException('Failed to verify authorization code');
    }
  }

  async refreshAccessToken(refreshToken: string): Promise<any> {
    try {
      // Verify the refresh token
      const payload = this.jwtService.verify(refreshToken);
      const user = await this.userService.findOne(payload.sub);

      if (!user) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      // Generate new access token
      const newPayload = { email: user.email, sub: user.id };
      const newAccessToken = this.jwtService.sign(newPayload, { expiresIn: '15m' });

      return {
        access_token: newAccessToken,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          provider: user.provider,
        },
      };
    } catch (error) {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  private async getUserInfo(accessToken: string): Promise<any> {
    try {
      const response = await axios.get('https://graph.microsoft.com/v1.0/me', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      return {
        id: response.data.id,
        email: response.data.mail || response.data.userPrincipalName,
        name: response.data.displayName,
        provider: 'azure-ad',
      };
    } catch (error) {
      console.error('Error getting user info:', error);
      throw new UnauthorizedException('Failed to get user information');
    }
  }

  private async findOrCreateAzureUser(profile: any) {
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
