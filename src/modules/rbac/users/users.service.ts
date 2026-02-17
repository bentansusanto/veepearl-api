import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { WINSTON_MODULE_NEST_PROVIDER } from 'nest-winston';
import { errUserMessage } from 'src/libs/errors/user_error';
import { successUserMessage } from 'src/libs/success/user_success';
import { AuthResponse } from 'src/types/response/user.type';
import { Repository } from 'typeorm';
import { Logger } from 'winston';
import { CreateUserDto } from './dto/create-user.dto';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @Inject(WINSTON_MODULE_NEST_PROVIDER) private readonly logger: Logger,
    @InjectRepository(User) private readonly userRepository: Repository<User>,
  ) {}
  // create user
  async create(createUserDto: CreateUserDto): Promise<any> {
    try {
      // generate verify code
      const tokens = crypto.randomBytes(40).toString('hex');
      const tokenVerify = `${tokens}-${Date.now()}`;
      // hash password
      const hashedPassword = await bcrypt.hash(createUserDto.password, 10);
      const user = this.userRepository.create({
        ...createUserDto,
        password: hashedPassword,
        is_verified: false,
        verify_token: tokenVerify,
        exp_verify_at: new Date(Date.now() + 1000 * 60 * 5),
      });
      const saveUser = await this.userRepository.save(user);
      this.logger.debug(successUserMessage.SUCCESS_CREATE_USER);
      const { password, ...result } = saveUser;
      return result;
    } catch (error) {
      this.logger.error(errUserMessage.ERR_CREATE_USER, error);
      throw error;
    }
  }

  // create user by admin
  async createUser(createUserDto: CreateUserDto): Promise<AuthResponse> {
    try {
      // check if user exist
      const findUser = await this.findEmail(createUserDto.email);
      if (findUser) {
        this.logger.error(
          errUserMessage.ERR_CREATE_USER,
          `User with email ${createUserDto.email} already exist`,
        );
        throw new HttpException(
          errUserMessage.ERR_CREATE_USER,
          HttpStatus.BAD_REQUEST,
        );
      }
      // hash password
      const hashedPassword = await bcrypt.hash(createUserDto.password, 10);
      const userData: any = {
        name: createUserDto.name,
        email: createUserDto.email,
        password: hashedPassword,
        verify_code: null,
        is_verified: true,
        verify_code_expires_at: null,
      };

      // Only set role if role_id is provided
      if (createUserDto.role_id) {
        userData.role = { id: createUserDto.role_id };
      }
      const user = this.userRepository.create(userData);
      const savedUser = (await this.userRepository.save(
        user,
      )) as unknown as User;
      const { password, ...result } = savedUser;
      this.logger.debug(
        successUserMessage.SUCCESS_CREATE_USER,
        `User with name ${createUserDto.name} and email ${createUserDto.email} created`,
      );

      return {
        message: successUserMessage.SUCCESS_CREATE_USER,
        data: {
          id: result.id,
          name: result.name,
          email: result.email,
          role: result.role.name,
          is_verified: result.is_verified,
          createdAt: result.createdAt,
          updatedAt: result.updatedAt,
        },
      };
    } catch (error) {
      this.logger.error(errUserMessage.ERR_CREATE_USER, error);
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        errUserMessage.ERR_CREATE_USER,
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  // find role by id
  async findByRoleId(role_id: string): Promise<any> {
    try {
      const role = await this.userRepository.manager
        .getRepository('Role')
        .createQueryBuilder('role')
        .where('role.id = :id', { id: role_id })
        .getOne();

      if (!role) {
        throw new Error('Role not found');
      }
      return role;
    } catch (error) {
      this.logger.error('Failed to find role by id', error);
      throw error;
    }
  }

  // find by role code
  async findRoleByCode(code: string): Promise<any> {
    try {
      const role = await this.userRepository.manager
        .getRepository('Role')
        .createQueryBuilder('role')
        .where('role.code = :code', { code })
        .getOne();

      if (!role) {
        throw new Error('Role not found');
      }
      return role;
    } catch (error) {
      this.logger.error('Failed to find role by code', error);
      throw error;
    }
  }

  // find email
  async findEmail(email: string): Promise<any> {
    try {
      // check if user exist
      const user = await this.userRepository.findOne({
        where: { email },
      });
      this.logger.debug(
        successUserMessage.SUCCESS_FIND_USER,
        `User with email ${email} found`,
      );
      return user;
    } catch (error) {
      this.logger.error(errUserMessage.ERR_FIND_USER, error);
      throw error;
    }
  }

  // find user by verify token
  async findByVerifyToken(token: string): Promise<any> {
    try {
      // check if user exist
      const user = await this.userRepository.findOne({
        where: { verify_token: token },
      });
      this.logger.debug(
        successUserMessage.SUCCESS_FIND_USER,
        `User with verify token ${token} found`,
      );
      return user;
    } catch (error) {
      this.logger.error(errUserMessage.ERR_FIND_USER, error);
      throw error;
    }
  }

  // find all users
  async findAll(): Promise<AuthResponse> {
    try {
      // check if user exist
      const users = await this.userRepository.find({
        relations: ['role'],
      });

      if (users.length === 0) {
        this.logger.error(errUserMessage.ERR_FIND_USER);
        throw new HttpException(
          errUserMessage.ERR_FIND_USER,
          HttpStatus.NOT_FOUND,
        );
      }
      this.logger.debug(successUserMessage.SUCCESS_FIND_USER);
      return {
        message: successUserMessage.SUCCESS_FIND_USER,
        datas: users.map((user) => ({
          ...user,
          role: user.role.name,
        })),
      };
    } catch (error) {
      this.logger.error(errUserMessage.ERR_FIND_USER, error);
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        errUserMessage.ERR_FIND_USER,
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  // find one user
  async findOne(id: string): Promise<AuthResponse> {
    try {
      // check if user exist
      const user = await this.userRepository.findOne({
        where: { id },
        relations: ['role'],
      });
      if (!user) {
        this.logger.error(
          errUserMessage.ERR_FIND_USER,
          `User with name ${user.name} not found`,
        );
        throw new HttpException(
          errUserMessage.ERR_FIND_USER,
          HttpStatus.NOT_FOUND,
        );
      }
      this.logger.debug(
        successUserMessage.SUCCESS_FIND_USER,
        `User with name ${user.name} found`,
      );
      return {
        message: successUserMessage.SUCCESS_FIND_USER,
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
      this.logger.error(errUserMessage.ERR_FIND_USER, error);
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        errUserMessage.ERR_FIND_USER,
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  // update user
  async update(id: string, updateUserDto: User): Promise<any> {
    try {
      // check if user exist
      const user = await this.userRepository.findOne({
        where: { id },
        relations: ['role'],
      });
      if (!user) {
        this.logger.error(
          errUserMessage.ERR_FIND_USER,
          `User with id ${id} not found`,
        );
        throw new HttpException(
          errUserMessage.ERR_FIND_USER,
          HttpStatus.NOT_FOUND,
        );
      }
      // update user
      await this.userRepository.update(id, {
        ...updateUserDto,
        is_verified: updateUserDto.is_verified,
        verify_token: updateUserDto.verify_token,
        exp_verify_at: updateUserDto.exp_verify_at,
      });
      return user;
    } catch (error) {
      this.logger.error(errUserMessage.ERR_UPDATE_USER, error);
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        errUserMessage.ERR_UPDATE_USER,
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  // delete user
  async remove(id: string): Promise<AuthResponse> {
    try {
      // check if user exist
      const user = await this.userRepository.findOne({
        where: { id },
        relations: ['role'],
      });
      if (!user) {
        this.logger.error(
          errUserMessage.ERR_FIND_USER,
          `User with id ${id} not found`,
        );
        throw new HttpException(
          errUserMessage.ERR_FIND_USER,
          HttpStatus.NOT_FOUND,
        );
      }
      // delete user
      await this.userRepository.delete(id);
      return {
        message: successUserMessage.SUCCESS_DELETE_USER,
      };
    } catch (error) {
      this.logger.error(errUserMessage.ERR_DELETE_USER, error);
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        errUserMessage.ERR_DELETE_USER,
        HttpStatus.BAD_REQUEST,
      );
    }
  }
}
