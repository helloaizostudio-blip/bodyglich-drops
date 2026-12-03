import { handleStatus } from '../../server/http.js';

export default (request) => handleStatus(request, process.env);

export const config = { path: '/api/status' };
