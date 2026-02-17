import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { WINSTON_MODULE_NEST_PROVIDER } from 'nest-winston';
import { EmailsService } from 'src/common/emails/emails.service';
import { errUserMessage } from 'src/libs/errors/user_error';
import { successUserMessage } from 'src/libs/success/user_success';
import { EmailType } from 'src/types/email.type';
import { AuthResponse } from 'src/types/response/user.type';
import { Logger } from 'winston';
import { SessionService } from '../sessions/sessions.service';
import {
  CreateUserDto,
  EmailRequest,
  LoginUserDto,
  ResetPasswordDto,
} from '../users/dto/create-user.dto';
import { UsersService } from '../users/users.service';

@Injectable()
export class AuthService {
  constructor(
    @Inject(WINSTON_MODULE_NEST_PROVIDER) private logger: Logger,
    private readonly userService: UsersService,
    private readonly emailsService: EmailsService,
    private readonly sessionService: SessionService,
  ) {}

  // register user
  async registerUser(reqDto: CreateUserDto): Promise<AuthResponse> {
    try {
      const { role_id } = reqDto as any;
      let role;

      if (role_id) {
        role = await this.userService.findByRoleId(role_id);
      } else {
        // Always default to patient role since role_id is not in DTO or not provided
        role = await this.userService.findRoleByCode('customer');
      }

      if (!role) {
        this.logger.error('Role not found');
        throw new HttpException(
          'Role not configured',
          HttpStatus.INTERNAL_SERVER_ERROR,
        );
      }

      // check if role allows self register
      if (role.self_register === false) {
        this.logger.error(
          'User cannot register',
          'role.self_register',
          role.self_register,
        );
        throw new HttpException('User cannot register', HttpStatus.BAD_REQUEST);
      }

      // if user as owner register more than 1 user
      if (role.code === 'owner') {
        const countUser = await this.userService.findRoleByCode(role.code);
        if (countUser >= 2) {
          this.logger.error(
            'User as owner cannot register',
            'countUser',
            countUser,
          );
          throw new HttpException(
            'User as owner cannot register',
            HttpStatus.BAD_REQUEST,
          );
        }
      }

      // check if user already exists
      const userExist = await this.userService.findEmail(reqDto.email);
      if (userExist) {
        throw new HttpException(
          errUserMessage.ERR_USER_ALREADY_EXISTS,
          HttpStatus.BAD_REQUEST,
        );
      }

      // create user
      const user = await this.userService.create({
        ...reqDto,
        role: role,
      } as any);

      // Send verification email
      const links =
        role.code === 'customer'
          ? process.env.CLIENT_SITE
          : process.env.ADMIN_SITE;
      const baseSite = (links || '').replace(/\/+$/, '');
      await this.emailsService.sendMail(EmailType.VERIFY_ACCOUNT, {
        links: `${baseSite}/verify-account?verify_token=${user.verify_token}`,
        email: user.email,
        subjectMessage: 'Verify your account',
      });

      this.logger.debug(`User with name ${user.name} successfully created`);
      return {
        message: successUserMessage.SUCCESS_CREATE_USER,
      };
    } catch (error) {
      this.logger.error(errUserMessage.ERR_CREATE_USER, error);
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        errUserMessage.ERR_CREATE_USER,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  // verify account
  async verifyAccount(verify_token: string): Promise<AuthResponse> {
    try {
      const user = await this.userService.findByVerifyToken(verify_token);
      if (!user) {
        throw new HttpException(
          errUserMessage.ERR_USER_NOT_VERIFIED,
          HttpStatus.BAD_REQUEST,
        );
      }
      // check if user is already verified
      if (user.is_verified) {
        throw new HttpException(
          errUserMessage.ERR_USER_ALREADY_VERIFIED,
          HttpStatus.BAD_REQUEST,
        );
      }
      // update user
      await this.userService.update(user.id, {
        ...user,
        is_verified: true,
        verify_token: null,
        exp_verify_at: null,
      });
      return {
        message: successUserMessage.SUCCESS_VERIFY_ACCOUNT,
        data: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role.name,
          is_verified: user.is_verified,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
      };
    } catch (error) {
      this.logger.error(errUserMessage.ERR_USER_NOT_VERIFIED, error);
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        errUserMessage.ERR_USER_NOT_VERIFIED,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  // resend verify account
  async resendVerifyAccount(reqDto: EmailRequest): Promise<AuthResponse> {
    try {
      // check if user exist
      const user = await this.userService.findEmail(reqDto.email);
      if (!user) {
        this.logger.error(errUserMessage.ERR_USER_NOT_FOUND, reqDto.email);
        throw new HttpException(
          errUserMessage.ERR_USER_NOT_VERIFIED,
          HttpStatus.NOT_FOUND,
        );
      }
      // check if user is already verified
      if (user.is_verified) {
        throw new HttpException(
          errUserMessage.ERR_USER_ALREADY_VERIFIED,
          HttpStatus.BAD_REQUEST,
        );
      }
      // update token verify
      const tokens = crypto.randomBytes(40).toString('hex');
      const tokenVerify = `${tokens}-${Date.now()}`.toUpperCase();
      await this.userService.update(user.id, {
        ...user,
        verify_token: tokenVerify,
        exp_verify_at: new Date(Date.now() + 1000 * 60 * 5),
        updatedAt: new Date(),
      });
      // Send verification email
      const links =
        user.role.code === 'customer'
          ? process.env.CLIENT_SITE
          : process.env.ADMIN_SITE;
      const baseSite = (links || '').replace(/\/+$/, '');
      await this.emailsService.sendMail(EmailType.VERIFY_ACCOUNT, {
        links: `${baseSite}/verify-account?verify_token=${user.verify_token}`,
        email: user.email,
        subjectMessage: 'Verify your account',
      });
      return {
        message: successUserMessage.SUCCESS_RESEND_VERIFY_ACCOUNT,
      };
    } catch (error) {
      this.logger.error(errUserMessage.ERR_USER_NOT_VERIFIED, error);
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        errUserMessage.ERR_USER_NOT_VERIFIED,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  // login user
  async loginUser(reqDto: LoginUserDto, ip: string): Promise<AuthResponse> {
    try {
      //  check user exist
      const user = await this.userService.findEmail(reqDto.email);
      if (!user) {
        throw new HttpException(
          errUserMessage.ERR_USER_NOT_FOUND,
          HttpStatus.NOT_FOUND,
        );
      }
      // check password
      const isPasswordValid = await bcrypt.compare(
        reqDto.password,
        user.password,
      );
      if (!isPasswordValid) {
        throw new HttpException(
          errUserMessage.ERR_USER_NOT_FOUND,
          HttpStatus.BAD_REQUEST,
        );
      }
      // check if user is verified
      if (!user.is_verified) {
        throw new HttpException(
          errUserMessage.ERR_USER_NOT_VERIFIED,
          HttpStatus.BAD_REQUEST,
        );
      }

      // generate token
      const token = crypto.randomBytes(100).toString('hex').toUpperCase();
      const accessTokenExpiresAt = new Date();
      accessTokenExpiresAt.setHours(accessTokenExpiresAt.getHours() + 1);
      const refreshTokenExpiresAt = new Date();
      // set per day
      refreshTokenExpiresAt.setHours(refreshTokenExpiresAt.getHours() + 24);

      // save token
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

      await this.sessionService.createSession(
        user,
        tokenHash,
        refreshTokenExpiresAt,
        ip,
      );

      return {
        message: successUserMessage.SUCCESS_LOGIN_USER,
        data: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role.name,
          is_verified: user.is_verified,
          token: token,
          session_token: tokenHash,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
      };
    } catch (error) {
      this.logger.error(errUserMessage.ERR_USER_NOT_FOUND, error);
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        errUserMessage.ERR_USER_NOT_FOUND,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  // logout user
  async logoutUser(token: string): Promise<AuthResponse> {
    try {
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
      const session = await this.sessionService.findByRefreshToken(tokenHash);

      if (!session) {
        throw new HttpException('Session not found', HttpStatus.NOT_FOUND);
      }

      await this.sessionService.removeSession(tokenHash);
      return {
        message: successUserMessage.SUCCESS_LOGOUT_USER,
      };
    } catch (error) {
      this.logger.error(errUserMessage.ERR_USER_NOT_FOUND, error);
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        errUserMessage.ERR_USER_NOT_FOUND,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  // refresh token
  async refreshToken(token: string): Promise<AuthResponse> {
    try {
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
      const session = await this.sessionService.findByRefreshToken(tokenHash);

      if (!session) {
        throw new HttpException('Session not found', HttpStatus.NOT_FOUND);
      }

      const refreshTokenExpiresAt = new Date();
      // set per day
      refreshTokenExpiresAt.setHours(refreshTokenExpiresAt.getHours() + 24);

      // We use the same token but extend the session OR we could rotate it.
      // The current implementation seems to want to keep the pulse.
      // Let's remove old session and create new one to extend it.
      await this.sessionService.removeSession(tokenHash);

      await this.sessionService.createSession(
        session.user,
        tokenHash,
        refreshTokenExpiresAt,
        session.ip,
      );

      return {
        message: successUserMessage.SUCCESS_REFRESH_TOKEN,
        data: {
          id: session.user.id,
          name: session.user.name,
          email: session.user.email,
          role: session.user.role.code,
          is_verified: session.user.is_verified,
          token: token,
          session_token: tokenHash,
        },
      };
    } catch (error) {
      this.logger.error(errUserMessage.ERR_REFRESH_TOKEN, error);
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        errUserMessage.ERR_REFRESH_TOKEN,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  // forgot password
  async forgotPassword(reqDto: EmailRequest): Promise<AuthResponse> {
    try {
      const user = await this.userService.findEmail(reqDto.email);
      if (!user) {
        throw new HttpException(
          errUserMessage.ERR_USER_NOT_FOUND,
          HttpStatus.NOT_FOUND,
        );
      }

      // update token verify
      const tokens = crypto.randomBytes(40).toString('hex');
      const tokenVerify = `${tokens}-${Date.now()}`;
      await this.userService.update(user.id, {
        ...user,
        token_verify: tokenVerify,
        exp_verify_at: new Date(Date.now() + 1000 * 60 * 5),
        updatedAt: new Date(),
      });

      const links =
        user.role.code === 'traveller'
          ? process.env.CLIENT_SITE
          : process.env.ADMIN_SITE;
      const baseSite = (links || '').replace(/\/+$/, '');
      this.emailsService.sendMail(EmailType.RESET_PASSWORD, {
        links: `${baseSite}/reset-password?verify_token=${tokenVerify}`,
        email: user.email,
        subjectMessage: 'Reset password',
      });

      return {
        message: successUserMessage.SUCCESS_FORGOT_PASSWORD,
      };
    } catch (error) {
      this.logger.error(errUserMessage.ERR_FORGOT_PASSWORD, error);
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        errUserMessage.ERR_FORGOT_PASSWORD,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  // reset password
  async resetPassword(
    verify_token: string,
    reqDto: ResetPasswordDto,
  ): Promise<AuthResponse> {
    try {
      if (verify_token === '') {
        this.logger.error('Token not found');
        throw new HttpException('Token not found', HttpStatus.BAD_REQUEST);
      }
      // check token verify
      const user = await this.userService.findByVerifyToken(verify_token);
      if (!user) {
        throw new HttpException(
          errUserMessage.ERR_USER_NOT_FOUND,
          HttpStatus.NOT_FOUND,
        );
      }
      if (user.exp_verify_at < new Date()) {
        throw new HttpException(
          errUserMessage.ERR_RESET_PASSWORD,
          HttpStatus.BAD_REQUEST,
        );
      }

      // check password
      if (reqDto.password !== reqDto.retryPassword) {
        throw new HttpException(
          errUserMessage.ERR_RESET_PASSWORD,
          HttpStatus.BAD_REQUEST,
        );
      }

      // hash password
      const passwordHash = await bcrypt.hash(reqDto.password, 10);

      await this.userService.update(user.id, {
        ...user,
        password: passwordHash,
        token_verify: null,
        exp_verify_at: null,
        updatedAt: new Date(),
      });

      // send email for verification account
      this.emailsService.sendMail(EmailType.RESET_PASSWORD, {
        links: null,
        email: user.email,
        subjectMessage: 'Success reset password',
      });
      this.logger.info(successUserMessage.SUCCESS_RESET_PASSWORD, user.name);
      return {
        message: successUserMessage.SUCCESS_RESET_PASSWORD,
      };
    } catch (error) {
      this.logger.error(errUserMessage.ERR_RESET_PASSWORD, error);
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        errUserMessage.ERR_RESET_PASSWORD,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
