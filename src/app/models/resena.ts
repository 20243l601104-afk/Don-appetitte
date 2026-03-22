export interface Resena {
  id?: number;
  usuario_id: string;
  platillo_id: number;
  estrellas: 1 | 2 | 3 | 4 | 5;
  comentario?: string;
  creado_en?: Date;
}