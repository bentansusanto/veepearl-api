import { PartialType } from "@nestjs/mapped-types";
import { IsBoolean, IsJSON, IsNegative, IsNotEmpty, IsNumber, IsOptional, IsString } from "class-validator";

export class CreateProductDto {
  @IsNotEmpty({ message: 'Name is required' })
  @IsString({ message: 'Name must be a string' })
  name_product: string;

  @IsNotEmpty({ message: 'Category is required' })
  @IsString({ message: 'Category must be a string' })
  category_id: string;

  @IsNotEmpty({message: 'Description is required'})
  @IsString({ message: 'Description must be a string' })
  description: string;

  @IsNotEmpty({message: 'Description is required'})
  @IsString({ message: 'Description must be a string' })
  sku: string;

  @IsNotEmpty({message: 'Grade is required'})
  @IsString({ message: 'Grade must be a string' })
  grade: string;

  @IsNotEmpty({message: 'Size is required'})
  @IsString({ message: 'Size must be a string' })
  size: string;

  @IsNotEmpty({message: 'Size is required'})
  @IsString({ message: 'Size must be a string' })
  thumbnail: string;

  @IsNotEmpty({message: 'Stock ready is required'})
  @IsBoolean({ message: 'Stock ready must be a boolean' })
  stock_ready: boolean;

  @IsNotEmpty({message: 'Images is required'})
  @IsJSON({ message: 'Images must be a JSON string' })
  images: string[];

  @IsOptional()
  @IsJSON({ message: 'Video must be a JSON string' })
  video: string[];

  @IsNotEmpty({ message: 'Price is required' })
  @IsNegative({ message: 'Price must be negative' })
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'Price must be a number with up to 2 decimal places' })
  price: number;
}

export class UpdateProductDto extends PartialType(CreateProductDto) {}
