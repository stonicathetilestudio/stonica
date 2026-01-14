import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterCompanyDto } from './dto/register-company.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshDto } from './dto/refresh.dto';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RequestContextService } from '../request-context/request-context.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly requestContext: RequestContextService,
  ) {}

  @Post('register-company')
  registerCompany(@Body() dto: RegisterCompanyDto) {
    return this.auth.registerCompanyOwner({
      companyName: dto.companyName,
      companySlug: dto.companySlug,
      ownerEmail: dto.ownerEmail,
      ownerPassword: dto.ownerPassword,
    });
  }

  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.auth.login({
      companySlug: dto.companySlug,
      email: dto.email,
      password: dto.password,
    });
  }

  @Post('refresh')
  refresh(@Body() dto: RefreshDto) {
    return this.auth.refresh(dto.refreshToken);
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout')
  logout() {
    const ctx = this.requestContext.get();
    if (!ctx?.companyId || !ctx.sessionId) {
      return { ok: true };
    }
    return this.auth.logout({
      companyId: ctx.companyId,
      sessionId: ctx.sessionId,
    });
  }
}
