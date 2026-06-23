const app = require('./app');
const sequelize = require('./config/database');
const bootstrap = require('./seed/bootstrap');
require('dotenv').config();

const PORT = process.env.PORT || 3001;

const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log('Conexión a la base de datos establecida');
    console.log(`Host: ${process.env.DB_HOST}:${process.env.DB_PORT}`);

    await sequelize.sync({ alter: true });
    console.log('Modelos sincronizados');

    await bootstrap();

    app.listen(PORT, () => {
      console.log(`Servidor corriendo en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Error al iniciar el servidor:', error.message);
    if (error.message.includes('ETIMEDOUT')) {
      console.error('\n⚠️  No se pudo conectar a la base de datos.');
      console.error('   Opción 1 (local): pnpm db:up && pnpm dev');
      console.error('   Opción 2 (Railway): activa Public Networking en tu servicio MySQL');
      console.error('   y usa los valores de .env.railway en tu .env\n');
    }
    process.exit(1);
  }
};

startServer();
