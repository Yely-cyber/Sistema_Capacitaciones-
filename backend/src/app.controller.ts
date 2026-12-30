import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { Public } from './auth/decorators/public.decorator';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  // Ruta de prueba para comprobar que el servidor está encendido
  @Public()
  @Get()
  getHello(): string {
    return this.appService.getHello();
  }
}
