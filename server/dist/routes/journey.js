import { Router } from 'express';
export const journeyRoutes = Router();
const journeys = new Map();
const gpsPoints = new Map();
journeyRoutes.post('/', async (req, res) => {
    const { originLat, originLng, destLat, destLng, destName, estDurationMin, escalationLevel } = req.body;
    const journey = {
        id: crypto.randomUUID(),
        userId: req.headers['x-user-id'] || 'anonymous',
        originLat,
        originLng,
        destLat,
        destLng,
        destName,
        estDurationMin,
        escalationLevel: escalationLevel || 'low',
        status: 'active',
        startedAt: new Date().toISOString(),
        deadlineAt: new Date(Date.now() + estDurationMin * 60000).toISOString(),
    };
    journeys.set(journey.id, journey);
    gpsPoints.set(journey.id, []);
    res.status(201).json(journey);
});
journeyRoutes.post('/:id/gps', (req, res) => {
    const { lat, lng, accuracy, speed } = req.body;
    const points = gpsPoints.get(req.params.id) || [];
    points.push({
        lat,
        lng,
        accuracy,
        speed,
        timestamp: new Date().toISOString(),
    });
    gpsPoints.set(req.params.id, points);
    if (!journeys.has(req.params.id)) {
        journeys.set(req.params.id, {
            id: req.params.id,
            userId: 'anonymous',
            originLat: lat,
            originLng: lng,
            destLat: lat,
            destLng: lng,
            destName: 'Unknown',
            estDurationMin: 30,
            escalationLevel: 'low',
            status: 'active',
            startedAt: new Date().toISOString(),
            deadlineAt: new Date(Date.now() + 30 * 60000).toISOString(),
        });
    }
    res.json({ status: 'ok', recorded: new Date().toISOString() });
});
journeyRoutes.get('/:id/track', (req, res) => {
    const journey = journeys.get(req.params.id);
    if (!journey) {
        res.status(404).json({ error: 'Journey not found' });
        return;
    }
    const points = gpsPoints.get(req.params.id) || [];
    const lastGps = points.length > 0 ? points[points.length - 1] : undefined;
    res.json({
        ...journey,
        lastGps,
    });
});
journeyRoutes.post('/:id/arrive', (req, res) => {
    const journey = journeys.get(req.params.id);
    if (journey) {
        journey.status = 'completed';
        journey.completedAt = new Date().toISOString();
    }
    res.json({ status: 'ok', completedAt: new Date().toISOString() });
});
journeyRoutes.post('/:id/extend', (req, res) => {
    const { additionalMinutes } = req.body;
    const journey = journeys.get(req.params.id);
    if (journey) {
        journey.deadlineAt = new Date(Date.now() + (additionalMinutes || 10) * 60000).toISOString();
    }
    res.json({
        status: 'ok',
        newDeadline: new Date(Date.now() + (additionalMinutes || 10) * 60000).toISOString(),
    });
});
journeyRoutes.post('/:id/cancel', (req, res) => {
    const journey = journeys.get(req.params.id);
    if (journey) {
        journey.status = 'cancelled';
        journey.cancelledAt = new Date().toISOString();
    }
    res.json({ status: 'ok', cancelledAt: new Date().toISOString() });
});
//# sourceMappingURL=journey.js.map