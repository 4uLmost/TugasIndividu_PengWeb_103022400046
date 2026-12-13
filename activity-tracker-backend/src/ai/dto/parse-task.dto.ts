import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class ParseTaskDto {
  @IsString()
  @IsNotEmpty({ message: 'Teks tidak boleh kosong.' })
  @MinLength(5, { message: 'Teks minimal 5 karakter.' })
  @MaxLength(1000, { message: 'Teks maksimal 1000 karakter.' })
  text: string;
}
