export const errorHandler = (error, req, res, next) => {
  console.error(error);

  const status = error.status || 500;

  // En producción no exponer detalles internos ni stack traces
  const mensaje =
    process.env.NODE_ENV === 'production' && status === 500
      ? 'Error interno del servidor'
      : error.message;

  res.status(status).json({ error: mensaje });
};
