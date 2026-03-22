import { Routes } from '@angular/router';
import { Login } from './pages/login/login';
import { Registro } from './pages/registro/registro';
import { Reservaciones } from './pages/reservaciones/reservaciones';
import { Menu } from './pages/menu/menu';
import { Admin } from './pages/admin/admin';
import { Inicio } from './pages/inicio/inicio';

export const routes: Routes = [
  { path: '', redirectTo: 'inicio', pathMatch: 'full' },
  { path: 'inicio', component: Inicio },
  { path: 'login', component: Login },
  { path: 'registro', component: Registro },
  { path: 'reservaciones', component: Reservaciones },
  { path: 'menu', component: Menu },
  { path: 'admin', component: Admin },
  { path: '**', redirectTo: 'inicio' }
];