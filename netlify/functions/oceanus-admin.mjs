import handler from '../../api/oceanus-admin.js';
import {adapt} from '../../lib/netlify-adapter.js';
export default adapt(handler);
export const config = {path: ["/api/oceanus-admin"]};
