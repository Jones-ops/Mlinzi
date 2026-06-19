import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { journeyRoutes } from './routes/journey.js';
import { sosRoutes } from './routes/sos.js';
import { walkRoutes } from './routes/walk.js';
import { safetyRoutes } from './routes/safety.js';
dotenv.config();
const app = express();
const PORT = process.env.PORT || 3001;
app.use(cors());
app.use(express.json());
app.get('/health', (_req, res) => {
    res.json({ status: 'ok', app: 'mlinzi-wangu', version: '0.0.1' });
});
app.use('/api/journeys', journeyRoutes);
app.use('/api/sos', sosRoutes);
app.use('/api/walks', walkRoutes);
app.use('/api/safety', safetyRoutes);
app.listen(PORT, () => {
    console.log(`[Mlinzi] Server running on port ${PORT}`);
});
//# sourceMappingURL=index.js.map