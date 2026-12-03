import dotenv from 'dotenv';
import { createBackendApp } from './app.js';

dotenv.config();

const PORT = Number(process.env.PORT || 5000);
const app = createBackendApp();

app.listen(PORT, '0.0.0.0', () => {
  console.log(`SELBOC Backend API berjalan di http://localhost:${PORT}`);
});
