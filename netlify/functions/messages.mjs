import handler from '../../api/messages.js';
import {adapt} from '../../lib/netlify-adapter.js';
export default adapt(handler);
export const config = {path: ["/api/messages"]};
