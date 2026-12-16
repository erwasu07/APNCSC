// Lightweight internal proxy so aiCaption avoids circular imports if expanded later
import { listSocialTemplates } from './store';

export async function getSocialTemplates() {
  return listSocialTemplates();
}
