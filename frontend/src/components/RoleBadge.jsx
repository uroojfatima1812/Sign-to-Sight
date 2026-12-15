import Icon from './Icon';
import { ROLE_ICON } from '../constants/roles.js';
import { useLang } from '../context/LangContext';

// Coloured pill with an icon and the translated role name (never colour alone: the text is always there)
export default function RoleBadge({ role, size = 'md' }) {
  const { t } = useLang();
  if (!role) return null;
  return (
    <span className={`badge role-${role} role-pill ${size}`}>
      <Icon name={ROLE_ICON[role]} size={size === 'lg' ? 18 : 13} /> {t(`role.${role}`)}
    </span>
  );
}
