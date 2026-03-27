import { Controller, Post, Body, UseGuards, Get } from '@nestjs/common';
import { AuthService } from './auth.service';
import { OAuthService } from './oauth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { SignupCompanyDto } from './dto/signup-company.dto';
import { OAuthVerifyDto, RefreshTokenDto } from './dto/oauth.dto';
import { SetPasswordFromInviteDto } from './dto/set-password-from-invite.dto';
import { ValidateInviteTokenDto } from './dto/validate-invite-token.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser } from './decorators/current-user.decorator';
import { SuperAdminGuard } from './guards/super-admin.guard';

@Controller('auth')
export class AuthController {
    constructor(
        private authService: AuthService,
        private oauthService: OAuthService,
    ) { }

    /**
     * Registers a new user.
     * 
     * @param registerDto - The registration data containing email and password.
     * @returns The registered user's information.
     */
    @Post('register')
    @UseGuards(JwtAuthGuard, SuperAdminGuard)
    async register(@Body() registerDto: RegisterDto, @CurrentUser() _user: any) {
        return this.authService.register(registerDto);
    }

    /**
     * Logs in a user.
     * 
     * @param loginDto - The login data containing email and password.
     * @returns The logged in user's information.
     */
    @Post('login')
    async login(@Body() loginDto: LoginDto) {
        return this.authService.login(loginDto);
    }

    /**
     * Public signup: creates user + company + owner membership.
     * Intended for self-serve signups from a form.
     */
    @Post('signup')
    async signup(@Body() dto: SignupCompanyDto) {
        return this.authService.signupWithCompany(dto);
    }

    /**
     * Returns the profile information of the currently authenticated user.
     * The user object is injected by the @CurrentUser() decorator, which extracts
     * the user from the validated JWT payload.
     * 
     * @param user - The currently authenticated user object.
     * @returns An object containing selected user profile fields.
     */
    @UseGuards(JwtAuthGuard)
    @Get('profile')
    async getProfile(@CurrentUser() user: any) {
        return {
            id: user.id,
            email: user.email,
            provider: user.provider,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
        };
    }

    /**
     * Returns the currently authenticated user's information.
     * The user object is injected by the @CurrentUser() decorator, which extracts
     * the user from the validated JWT payload.
     * 
     * @param user - The currently authenticated user object.
     * @returns The user object.
     */
    @UseGuards(JwtAuthGuard)
    @Get('me')
    async getMe(@CurrentUser() user: any) {
        return this.authService.getCurrentUserAccessProfile(user.id);
    }

    /**
     * Verifies OAuth authorization code from frontend
     * This endpoint receives the authorization code from the frontend
     * and exchanges it for access tokens and user information
     */
    @Post('oauth/verify')
    async verifyOAuthCode(@Body() oauthVerifyDto: OAuthVerifyDto) {
        return this.oauthService.verifyAuthorizationCode(oauthVerifyDto.code);
    }

    /**
     * Refreshes access token using refresh token
     * This endpoint allows the frontend to get a new access token
     * using the refresh token without re-authentication
     */
    @Post('oauth/refresh')
    async refreshToken(@Body() refreshTokenDto: RefreshTokenDto) {
        return this.oauthService.refreshAccessToken(refreshTokenDto.refresh_token);
    }

    @Post('invite/set-password')
    async setPasswordFromInvite(@Body() dto: SetPasswordFromInviteDto) {
        return this.authService.setPasswordFromInviteToken(dto.token, dto.password);
    }

    @Post('invite/validate')
    async validateInvite(@Body() dto: ValidateInviteTokenDto) {
        return this.authService.validateInvitePasswordSetupToken(dto.token);
    }

    /**
     * Gets Azure AD login URL for frontend
     * This endpoint provides the Azure AD login URL that the frontend
     * should redirect users to for authentication
     */
    @Get('oauth/azure-ad-url')
    async getAzureAdLoginUrl() {
        const tenantId = process.env.AZURE_AD_TENANT_ID;
        const clientId = process.env.AZURE_AD_CLIENT_ID;
        const redirectUri = process.env.AZURE_AD_REDIRECT_URI || 'http://localhost:3000/api/auth/azure-ad/custom-callback';
        
        
        if (!tenantId || !clientId) {
            throw new Error('Azure AD configuration is missing');
        }

        const loginUrl = `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/authorize?` +
            `client_id=${clientId}&` +
            `response_type=code&` +
            `redirect_uri=${encodeURIComponent(redirectUri)}&` +
            `scope=openid profile email User.Read offline_access&` +
            `response_mode=query&` +
            `state=optional-state-value`;

        return { loginUrl };
    }
}




