export interface Platillo {
  id?: number;
  nombre: string;
  descripcion?: string;
  precio: number;
  categoria: 'ensaladas' | 'pizzas' | 'baguettes' | 'pastas' |
             'hamburguesas' | 'postres' | 'bebidas_frias' |
             'bebidas_calientes' | 'desayunos';
  disponible: boolean;
  creado_en?: Date;
}