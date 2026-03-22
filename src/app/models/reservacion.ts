export interface Reservacion {
  id?: string;
  usuario_id: string;
  nombre: string;
  telefono: string;
  personas: string;
  fecha: string;
  hora: string;
  mensaje?: string;
  estado: 'pendiente' | 'confirmada' | 'cancelada';
  nota_admin?: string;
  creado_en?: Date;
  actualizado_en?: Date;
  cancelado_en?: Date;
}