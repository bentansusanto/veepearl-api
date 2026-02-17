import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Ip,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import { Public } from 'src/common/decorators/public.decorator';
import { WebResponse } from 'src/types/response/index.type';
import { CreateUserDto, EmailRequest, LoginUserDto, ResetPasswordDto } from '../users/dto/create-user.dto';
import { AuthService } from './auth.service';
import { Response } from 'express';
import { CurrentToken } from 'src/common/decorators/user.decorator';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(@Body() reqDto: CreateUserDto): Promise<WebResponse> {
    const result = await this.authService.registerUser(reqDto);
    return {
      message: result.message,
      data: result.data,
    };
  }

  @Public()
  @Post('verify-account')
  @HttpCode(HttpStatus.OK)
  async verifyAccount(
    @Query('verify_token') verify_token: string,
  ): Promise<WebResponse> {
    const result = await this.authService.verifyAccount(verify_token);
    return {
      message: result.message,
      data: result.data,
    };
  }

  @Public()
  @Post('resend-verify-token')
  @HttpCode(HttpStatus.OK)
  async resendVerifyToken(@Body() reqDto: EmailRequest): Promise<WebResponse> {
    const result = await this.authService.resendVerifyAccount(reqDto);
    return {
      message: result.message,
    };
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() reqDto: LoginUserDto, @Ip() ip: string, @Res() res: Response): Promise<any> {
    const result = await this.authService.loginUser(reqDto, ip);
    res.setHeader('Authorization', `Bearer ${result.data.token}`);
    res.cookie('session_veepearl', result.data.session_token, {
      httpOnly: true,
      secure: true,
      maxAge: 7 * 24 * 60 * 60 * 1000,
      sameSite: 'none',
    });
    res.status(200).json({
      message: result.message,
      data: result.data,
    });
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@Res() res: Response, @CurrentToken() token: string,): Promise<any> {
    const result = await this.authService.logoutUser(token);
    res.clearCookie('session_veepearl');
    res.status(200).json({
      message: result.message,
    });
  }

  @Post('refresh-token')
  @HttpCode(HttpStatus.OK)
  async refreshToken(@CurrentToken() token: string, @Res() res: Response): Promise<any> {
    const result = await this.authService.refreshToken(token);
    res.setHeader('Authorization', `Bearer ${result.data.token}`);
    res.cookie('session_veepearl', result.data.session_token, {
      httpOnly: true,
      secure: true,
      maxAge: 7 * 24 * 60 * 60 * 1000,
      sameSite: 'none',
    });
    res.status(200).json({
      message: result.message,
    });
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  async forgotPassword(@Body() reqDto: EmailRequest): Promise<WebResponse> {
    const result = await this.authService.forgotPassword(reqDto);
    return {
      message: result.message,
    };
  }

  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  async resetPassword(@Query('verify_code') verify_token: string, @Body() reqDto: ResetPasswordDto): Promise<WebResponse> {
    const result = await this.authService.resetPassword(verify_token, reqDto); 
    return {
      message: result.message,
    };
  }
}
