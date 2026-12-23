import handler from '../../api/archive.js';
import {adapt} from '../../lib/netlify-adapter.js';
export default adapt(handler);
export const config = {path: ["/api/archive", "/api"]};
