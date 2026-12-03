import { handleKnitStatus } from '../../server/http.js';

export default (request) => handleKnitStatus(request, process.env);

export const config = { path: '/api/knit-status' };
