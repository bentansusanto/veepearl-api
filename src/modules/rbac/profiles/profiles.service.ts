import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import { WINSTON_MODULE_NEST_PROVIDER } from 'nest-winston';
import { errProfileMessage } from 'src/libs/errors/profile_error';
import { successProfileMessage } from 'src/libs/success/profile_success';
import { ProfileResponse } from 'src/types/response/profile.type';
import { Repository } from 'typeorm';
import { Logger } from 'winston';
import { UsersService } from '../users/users.service';
import { CreateProfileDto, UpdateProfileDto } from './dto/create-profile.dto';
import { Profile } from './entities/profile.entity';
import { errUserMessage } from 'src/libs/errors/user_error';

@Injectable()
export class ProfilesService {
  constructor(
    @Inject(WINSTON_MODULE_NEST_PROVIDER) private readonly logger: Logger,
    @Inject(Profile) private readonly profileRepository: Repository<Profile>,
    private readonly userService: UsersService,
  ) {}

  // create profile
  async create(
    userId: string,
    createProfileDto: CreateProfileDto,
  ): Promise<ProfileResponse> {
    try {
      // check if user exist
      const user = await this.userService.findOne(userId);
      if (!user) {
        throw new HttpException(
          errProfileMessage.ERR_PROFILE_NOT_FOUND,
          HttpStatus.NOT_FOUND,
        );
      }

      // create profile
      const profile = this.profileRepository.create({
        user: {
          id: userId,
        },
        phone: createProfileDto.phone,
        address: createProfileDto.address,
        city: createProfileDto.city,
        country: createProfileDto.country,
        zip: createProfileDto.zip,
      });
      await this.profileRepository.save(profile);

      this.logger.debug(
        successProfileMessage.PROFILE_CREATE_SUCCESS,
        `Profile with id ${profile.id} created`,
      );

      return {
        message: successProfileMessage.PROFILE_CREATE_SUCCESS,
        data: {
          id: profile.id,
          user_id: profile.user.id,
          phone: profile.phone,
          address: profile.address,
          city: profile.city,
          country: profile.country,
          zip: profile.zip,
          createdAt: profile.createdAt,
          updatedAt: profile.updatedAt,
        },
      };
    } catch (error) {
      this.logger.error(errProfileMessage.ERR_PROFILE_CREATE_FAILED, error);
      if (error instanceof Error) {
        throw new Error(error.message);
      }
      throw new HttpException(
        errProfileMessage.ERR_PROFILE_CREATE_FAILED,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  // findAll() {
  //   return `This action returns all profiles`;
  // }

  async findOne(userId: string, id: string): Promise<ProfileResponse> {
    try {
      // check if profile exist
      const profile = await this.profileRepository.findOne({
        where: { id },
        relations: ['user'],
      });
      if (!profile) {
        throw new HttpException(
          errProfileMessage.ERR_PROFILE_NOT_FOUND,
          HttpStatus.NOT_FOUND,
        );
      }
      this.logger.debug(
        successProfileMessage.PROFILE_FIND_SUCCESS,
        `Profile with id ${profile.id} found`,
      );
      return {
        message: successProfileMessage.PROFILE_FIND_SUCCESS,
        data: {
          id: profile.id,
          user_id: profile.user.id,
          phone: profile.phone,
          address: profile.address,
          city: profile.city,
          country: profile.country,
          zip: profile.zip,
          createdAt: profile.createdAt,
          updatedAt: profile.updatedAt,
        },
      };
    } catch (error) {
      this.logger.error(errProfileMessage.ERR_PROFILE_NOT_FOUND, error);
      if (error instanceof Error) {
        throw new Error(error.message);
      }
      throw new HttpException(
        errProfileMessage.ERR_PROFILE_NOT_FOUND,
        HttpStatus.NOT_FOUND,
      );
    }
  }

  async update(
    userId: string,
    id: string,
    updateProfileDto: UpdateProfileDto,
  ): Promise<ProfileResponse> {
    try {
      // check if profile exist
      const profile = await this.profileRepository.findOne({
        where: { id },
        relations: ['user'],
      });
      if (!profile) {
        throw new HttpException(
          errProfileMessage.ERR_PROFILE_NOT_FOUND,
          HttpStatus.NOT_FOUND,
        );
      }
      // update profile
      await this.profileRepository.update(id, {
        phone: updateProfileDto.phone,
        address: updateProfileDto.address,
        city: updateProfileDto.city,
        country: updateProfileDto.country,
        zip: updateProfileDto.zip,
        updatedAt: new Date(),
      });

      this.logger.debug(
        successProfileMessage.PROFILE_UPDATE_SUCCESS,
        `Profile with id ${profile.id} updated`,
      );
      return {
        message: successProfileMessage.PROFILE_UPDATE_SUCCESS,
        data: {
          id: profile.id,
          user_id: profile.user.id,
          phone: profile.phone,
          address: profile.address,
          city: profile.city,
          country: profile.country,
          zip: profile.zip,
          createdAt: profile.createdAt,
          updatedAt: profile.updatedAt,
        },
      };
    } catch (error) {
      this.logger.error(errProfileMessage.ERR_PROFILE_UPDATE_FAILED, error);
      if (error instanceof Error) {
        throw new Error(error.message);
      }
      throw new HttpException(
        errProfileMessage.ERR_PROFILE_UPDATE_FAILED,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async remove(userId: string, id: string): Promise<ProfileResponse> {
    try {
      // check if profile and user exist
      const [findUser, findProfile] = await Promise.all([
        this.userService.findOne(userId),
        this.profileRepository.findOne({
          where: { id },
          relations: ['user'],
        }),
      ]);
      if(!findUser) {
        throw new HttpException(
          errUserMessage.ERR_USER_NOT_FOUND,
          HttpStatus.NOT_FOUND,
        );
      }
      
      if (!findProfile) {
        throw new HttpException(
          errProfileMessage.ERR_PROFILE_NOT_FOUND,
          HttpStatus.NOT_FOUND,
        );
      }
      // delete profile
      await this.profileRepository.softDelete(id);
      this.logger.debug(
        successProfileMessage.PROFILE_DELETE_SUCCESS,
        `Profile with id ${findProfile.id} deleted`,
      );
      return {
        message: successProfileMessage.PROFILE_DELETE_SUCCESS,
      };
    } catch (error) {
      this.logger.error(errProfileMessage.ERR_PROFILE_DELETE_FAILED, error);
      if (error instanceof Error) {
        throw new Error(error.message);
      }
      throw new HttpException(
        errProfileMessage.ERR_PROFILE_DELETE_FAILED,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
