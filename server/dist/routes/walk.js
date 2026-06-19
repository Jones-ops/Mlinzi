import { Router } from 'express';
export const walkRoutes = Router();
walkRoutes.post('/request', (req, res) => {
    const { lat, lng, direction } = req.body;
    const request = {
        id: crypto.randomUUID(),
        requesterId: req.headers['x-user-id'] || 'anonymous',
        lat,
        lng,
        direction,
        status: 'pending',
        createdAt: new Date().toISOString(),
    };
    res.status(201).json(request);
});
walkRoutes.post('/:id/accept', (req, res) => {
    res.json({
        status: 'ok',
        walkerId: req.headers['x-user-id'],
        acceptedAt: new Date().toISOString(),
    });
});
walkRoutes.post('/:id/complete', (req, res) => {
    const { rating } = req.body;
    res.json({
        status: 'ok',
        completedAt: new Date().toISOString(),
        rating,
    });
});
//# sourceMappingURL=walk.js.map