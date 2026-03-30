import { IsString, MinLength, IsOptional, IsUrl, IsEmail } from "class-validator";

/**
 * DTO for creating a company
 */
export class CreateCompanyDto {
    @IsString()
    @MinLength(1)
    name: string;

    @IsOptional()
    @IsUrl()
    profilePictureUrl?: string;

    @IsOptional()
    @IsEmail()
    ownerEmail?: string;
}