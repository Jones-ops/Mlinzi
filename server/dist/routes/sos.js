import { Router } from 'express';
export const sosRoutes = Router();
sosRoutes.post('/trigger', (req, res) => {
    const { lat, lng, accuracy } = req.body;
    const alert = {
        id: crypto.randomUUID(),
        userId: req.headers['x-user-id'] || 'anonymous',
        triggeredAt: new Date().toISOString(),
        lat,
        lng,
        accuracy: accuracy || 0,
        status: 'active',
    };
    res.status(201).json(alert);
});
sosRoutes.post('/:id/cancel', (req, res) => {
    res.json({
        status: 'ok',
        cancelledAt: new Date().toISOString(),
    });
});
sosRoutes.post('/:id/audio-chunk', (req, res) => {
    res.json({ status: 'ok', chunkReceived: true });
});
//# sourceMappingURL=sos.js.map