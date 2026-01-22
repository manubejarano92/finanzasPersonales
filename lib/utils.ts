// Formatear fecha a dia mes(letra) año
export const formatearFecha = (fechaString: string) => {
  if (!fechaString) return "";
  const fecha = new Date(fechaString);
  
  return new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(fecha);
};

// Aquí podrías poner más funciones en el futuro, como formatearMoneda...