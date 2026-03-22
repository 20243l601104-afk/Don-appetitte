export interface Usuario {
  id?: string;
  nombre: string;
  email: string;
  password?: string;
  rol: 'admin' | 'cliente';
  suspendido: boolean;
  nota_interna?: string;
  creado_en?: Date;
  actualizado_en?: Date;
}