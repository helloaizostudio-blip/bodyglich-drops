import { handleKnit } from '../../server/http.js';

export default (request) => handleKnit(request, process.env);

export const config = { path: '/api/knit' };
